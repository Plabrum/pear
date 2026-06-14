"""Media-client test fixtures (Phase 6 storage).

Photo/avatar transformers now resolve S3 keys through a `media` client: profile
photos to short-lived presigned GET URLs, avatars to public-read URLs. Tests need a
client that produces deterministic, well-formed URLs without touching AWS — that is
`LocalMediaClient` (selected in real life by ENV in {local, dev, testing}).

Exposes:
  * `local_media()` — a plain constructor for unit tests that call a transformer
    directly (e.g. `await row_to_match(row, local_media())`).
  * `media` — a pytest fixture returning the same, for handler-style tests.
"""

from __future__ import annotations

import pytest

from app.config import TestConfig
from app.platform.media.client import LocalMediaClient

__all__ = ["local_media", "media"]


def local_media() -> LocalMediaClient:
    """A LocalMediaClient on the test config — deterministic fake URLs, no AWS."""
    return LocalMediaClient(TestConfig())


@pytest.fixture
def media() -> LocalMediaClient:
    return local_media()
