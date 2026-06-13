"""Authenticator / authenticated role GRANTs (Phase 4 — B1).

Ported from `supabase/migrations/20260426020000_authenticator_grants.sql`.

The request/task transaction connects as the `authenticator` role and runs each
unit of work as `authenticated` via `SET LOCAL role = authenticated` (see
`app/utils/deps.py` and `app/platform/queue/transactions.py`). That makes RLS the
real authorization floor instead of being bypassed by an owner/superuser
connection — but only if `authenticated` actually has table privileges. These
GRANTs are that ceiling; the policies in `rls_policies.py` are the floor.

The initial schema migration already emits a *minimal* guarded grant block (USAGE
+ CRUD + sequence usage on existing objects, only if the role exists). This module
**centralizes and extends** that into the full Supabase-equivalent set so the
Migration agent can replace the ad-hoc block with one canonical `op.execute(...)`:

  1. `authenticator` may switch into `authenticated`.
  2. schema usage for the request role.
  3. CRUD on all existing tables + USAGE/SELECT on sequences.
  4. `ALTER DEFAULT PRIVILEGES` so future migrations' tables/sequences/functions
     inherit the same grants without revisiting this block.

Everything is wrapped in a `pg_roles` existence guard so the migration still runs
on a bare Postgres where the roles haven't been provisioned (e.g. a throwaway test
DB). Repeated GRANTs are no-ops in Postgres, so this stays idempotent/rerunnable.

`{owner_role}` is the role that owns objects created by migrations (the role the
Alembic runner connects as). Supabase used `postgres`; this backend's migration
role is whatever `ADMIN_DB_URL` authenticates as — `DEFAULT_OWNER_ROLE` below is
`postgres`, override via `authenticated_grants_sql(owner_role=...)` if different.
"""

from __future__ import annotations

# Role the migration runner connects as (owns newly-created objects). Supabase
# used `postgres`; keep that default and let the Migration agent override it.
DEFAULT_OWNER_ROLE = "postgres"

# Request role that RLS policies are granted `TO` and that the connection
# downgrades into per transaction.
REQUEST_ROLE = "authenticated"

# Pooled login role the app connects as before switching into REQUEST_ROLE.
LOGIN_ROLE = "authenticator"


def authenticated_grants_sql(owner_role: str = DEFAULT_OWNER_ROLE) -> str:
    """Return the full GRANT block, guarded on role existence.

    The Migration agent should `op.execute(authenticated_grants_sql())` once,
    after `create_table` runs in the initial schema migration (replacing the
    minimal inline block currently in the initial revision).
    """
    return f"""
DO $$
BEGIN
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = '{REQUEST_ROLE}') THEN
        -- 1. authenticator may assume authenticated for the request.
        IF EXISTS (SELECT FROM pg_roles WHERE rolname = '{LOGIN_ROLE}') THEN
            GRANT {REQUEST_ROLE} TO {LOGIN_ROLE};
        END IF;

        -- 2. Schema usage for the request role.
        GRANT USAGE ON SCHEMA public TO {REQUEST_ROLE};

        -- 3. CRUD on existing tables; RLS is the floor, these grants the ceiling.
        GRANT SELECT, INSERT, UPDATE, DELETE
            ON ALL TABLES IN SCHEMA public TO {REQUEST_ROLE};

        -- 4. Sequences for identity columns / gen_random_uuid()-fed defaults.
        GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO {REQUEST_ROLE};

        -- 5. Execute on existing functions (e.g. current_user_id,
        --    is_active_wingperson) so policies can call them.
        GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO {REQUEST_ROLE};

        -- 6. Make the same grants apply to objects created by future
        --    migrations. `FOR ROLE {owner_role}` because that role owns the
        --    objects a migration creates.
        ALTER DEFAULT PRIVILEGES IN SCHEMA public FOR ROLE {owner_role}
            GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO {REQUEST_ROLE};
        ALTER DEFAULT PRIVILEGES IN SCHEMA public FOR ROLE {owner_role}
            GRANT USAGE, SELECT ON SEQUENCES TO {REQUEST_ROLE};
        ALTER DEFAULT PRIVILEGES IN SCHEMA public FOR ROLE {owner_role}
            GRANT EXECUTE ON FUNCTIONS TO {REQUEST_ROLE};
    END IF;
END
$$;
""".strip()


__all__ = [
    "DEFAULT_OWNER_ROLE",
    "LOGIN_ROLE",
    "REQUEST_ROLE",
    "authenticated_grants_sql",
]
