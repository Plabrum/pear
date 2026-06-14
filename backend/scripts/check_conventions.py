#!/usr/bin/env python3
# Living-code convention guard for the Python backend.
#
# Three checks, all fail the process with a non-zero exit code:
#
#   1. No module-level docstrings. A module that opens with a triple-quoted
#      string reads like ported documentation rather than code that was always
#      here. ast.get_docstring(module) is the reliable signal — it ignores
#      comments and string literals that are not in docstring position.
#
#   2. No internal/provenance references (belt-and-suspenders with the semgrep
#      rules in semgrep/no-internal-references.yml). Catches the same banned
#      words so a local run flags them even when semgrep is not installed.
#
#   3. No request-path system mode (belt-and-suspenders with the semgrep rules in
#      semgrep/no-request-path-system-mode.yml). The trusted RLS-bypass — SET
#      LOCAL app.is_system_mode = true, _enter_system_mode, .system_transition(,
#      resolve_urls_system — is tasks-only: allowed in the worker/task layer
#      (app/platform/queue/**, any tasks.py) and tests, never in a request
#      handler / action / domain query. User actions run under the caller's scope.
#
# Run from the backend directory:
#
#     cd backend && uv run python scripts/check_conventions.py
#
# Optional positional args narrow the walk to specific files (used by the
# pre-commit hook to check only staged backend .py files); with no args it walks
# the whole app/ and tests/ trees.

from __future__ import annotations

import ast
import re
import sys
from pathlib import Path

# Roots walked when no explicit file arguments are given.
DEFAULT_ROOTS = (Path("app"), Path("tests"))

# Alembic revisions are generated/templated and legitimately carry docstrings and
# revision-history prose, so they are exempt from both checks.
EXEMPT_PREFIXES = (Path("alembic") / "versions",)

# Same banned references as semgrep/no-internal-references.yml. Word boundaries
# keep "ported from" from firing inside "exported from" / "imported from", etc.
REFERENCE_PATTERNS = (
    re.compile(r"\bsloopquest\b", re.IGNORECASE),
    re.compile(r"docs/migration", re.IGNORECASE),
    re.compile(r"\bmigration plan\b", re.IGNORECASE),
    re.compile(r"\bPhase\s+[0-9]", re.IGNORECASE),
    re.compile(r"\b(?:ported|cloned|adapted)\s+from\b", re.IGNORECASE),
)

# Request-path system-mode guard (belt-and-suspenders with
# semgrep/no-request-path-system-mode.yml).
#
# GOVERNING RULE: a user request/action may only create/read/update what the
# caller can reach UNDER THEIR OWN RLS SCOPE. System mode — the trusted RLS
# escape — is ONLY allowed in the worker/task layer and tests, NEVER in a request
# handler / action / domain query.
#
# The patterns target the four system-mode entry points: the SET LOCAL that opens
# the GUC escape (the `= true` literal only — `= false` defensively pins it OFF on
# the request path and is allowed), the `_enter_system_mode` helper, a
# `.system_transition(` call site, and `resolve_urls_system`.
SYSTEM_MODE_PATTERNS = (
    re.compile(r"(?i)set\s+local\s+app\.is_system_mode\s*=\s*true"),
    re.compile(r"\b_enter_system_mode\s*\("),
    re.compile(r"\.system_transition\s*\("),
    re.compile(r"\bresolve_urls_system\b"),
)

# Files/dirs where system mode is legitimate (matched as a contiguous run of path
# parts, so they match whether the walk starts at backend/ or the repo root):
#   * app/platform/queue/**  — the queue/worker transaction layer.
#   * any tasks.py           — the worker task layer.
#   * tests/**               — assert the escape's behavior directly.
SYSTEM_MODE_ALLOWED_DIRS = (
    Path("app") / "platform" / "queue",
    Path("tests"),
)

# Definition sites that only DEFINE the primitives (not request-path uses):
#   * machine.py        — defines the `system_transition` method itself.
#   * rls_functions.py  — defines the SQL `is_system_mode()` function body.
SYSTEM_MODE_EXEMPT_FILES = ("machine.py", "rls_functions.py")


def _path_contains(path: Path, prefix: Path) -> bool:
    """True when `prefix` appears as a contiguous run of parts anywhere in `path`.

    So `app/platform/queue` matches both "app/platform/queue/x.py" and
    "backend/app/platform/queue/x.py" regardless of where the walk started.
    """
    parts = path.parts
    pre = prefix.parts
    for i in range(len(parts) - len(pre) + 1):
        if parts[i : i + len(pre)] == pre:
            return True
    return False


def is_exempt(path: Path) -> bool:
    return any(_path_contains(path, prefix) for prefix in EXEMPT_PREFIXES)


def system_mode_allowed(path: Path) -> bool:
    """True when this file is an allowed home for system mode.

    The worker/task layer (app/platform/queue/**, any tasks.py) and tests, plus
    the definition sites that only DEFINE the primitives rather than reaching them
    from a request.
    """
    if path.name == "tasks.py":
        return True
    if path.name in SYSTEM_MODE_EXEMPT_FILES:
        return True
    return any(_path_contains(path, allowed) for allowed in SYSTEM_MODE_ALLOWED_DIRS)


def check_system_mode(path: Path, source: str) -> list[str]:
    if system_mode_allowed(path):
        return []
    failures: list[str] = []
    for lineno, line in enumerate(source.splitlines(), start=1):
        for pattern in SYSTEM_MODE_PATTERNS:
            match = pattern.search(line)
            if match:
                failures.append(
                    f"{path}:{lineno}: request-path system mode {match.group(0)!r} "
                    f"(tasks-only — operate under the caller's RLS scope): {line.strip()}"
                )
    return failures


def iter_py_files(args: list[str]) -> list[Path]:
    if args:
        return [Path(a) for a in args if a.endswith(".py")]
    files: list[Path] = []
    for root in DEFAULT_ROOTS:
        if root.exists():
            files.extend(sorted(root.rglob("*.py")))
    return files


def check_module_docstring(path: Path, source: str) -> str | None:
    try:
        tree = ast.parse(source, filename=str(path))
    except SyntaxError as exc:
        return f"{path}: could not parse ({exc})"
    if ast.get_docstring(tree) is not None:
        return f"{path}: module has a top-level docstring (not allowed)"
    return None


def check_references(path: Path, source: str) -> list[str]:
    failures: list[str] = []
    for lineno, line in enumerate(source.splitlines(), start=1):
        for pattern in REFERENCE_PATTERNS:
            match = pattern.search(line)
            if match:
                failures.append(f"{path}:{lineno}: banned reference {match.group(0)!r}: {line.strip()}")
    return failures


def main(argv: list[str]) -> int:
    files = iter_py_files(argv)
    failures: list[str] = []

    for path in files:
        if is_exempt(path):
            continue
        try:
            source = path.read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError) as exc:
            failures.append(f"{path}: could not read ({exc})")
            continue

        docstring_failure = check_module_docstring(path, source)
        if docstring_failure:
            failures.append(docstring_failure)

        failures.extend(check_references(path, source))
        failures.extend(check_system_mode(path, source))

    if failures:
        print("Convention check FAILED:", file=sys.stderr)
        for failure in failures:
            print(f"  - {failure}", file=sys.stderr)
        print(f"\n{len(failures)} violation(s) across {len(files)} file(s).", file=sys.stderr)
        return 1

    print(f"Convention check passed ({len(files)} file(s) scanned).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
