"""magic_link_tokens table

Revision ID: 44f84d6bccb3
Revises: a1b2c3d4e5f6
Create Date: 2026-06-28 14:19:42.177630+00:00

Creates `public.magic_link_tokens` (the single-use, HMAC-hashed email login token),
enables + forces RLS, and applies its BEARER-SECRET policies. Both the mint and the
consume run unauthenticated (no `app.user_id`), and the consume looks the row up by an
unguessable `token_hash`, so the policies are permissive (`USING (true)` /
`WITH CHECK (true)`) — exactly like `prompt_templates`, but for every command. The real
floor is the secret: only the token's hash is stored, so a full read yields nothing
replayable. The policy text is kept in lockstep with `app/platform/base/rls_policies.py`'s
`_MAGIC_LINK_TOKENS`, so policies-as-code === migration SQL (zero autogenerate drift).
"""

from typing import Sequence

import sqlalchemy as sa
from alembic_utils.pg_policy import PGPolicy

from alembic import op
from app.platform.base.rls_grants import app_grants_sql

# revision identifiers, used by Alembic.
revision: str = "44f84d6bccb3"
down_revision: str | None = "a1b2c3d4e5f6"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


_MAGIC_LINK_TOKENS_SELECT = PGPolicy(
    schema="public",
    signature="magic_link_tokens_select",
    on_entity="public.magic_link_tokens",
    definition=("AS PERMISSIVE\n        FOR SELECT\n        TO pear_app\n        USING (true)"),
)

_MAGIC_LINK_TOKENS_INSERT = PGPolicy(
    schema="public",
    signature="magic_link_tokens_insert",
    on_entity="public.magic_link_tokens",
    definition=("AS PERMISSIVE\n        FOR INSERT\n        TO pear_app\n        WITH CHECK (true)"),
)

_MAGIC_LINK_TOKENS_UPDATE = PGPolicy(
    schema="public",
    signature="magic_link_tokens_update",
    on_entity="public.magic_link_tokens",
    definition=("AS PERMISSIVE\n        FOR UPDATE\n        TO pear_app\n        USING (true)"),
)

_MAGIC_LINK_TOKENS_POLICIES = [
    _MAGIC_LINK_TOKENS_SELECT,
    _MAGIC_LINK_TOKENS_INSERT,
    _MAGIC_LINK_TOKENS_UPDATE,
]


def upgrade() -> None:
    op.create_table(
        "magic_link_tokens",
        sa.Column("token_hash", sa.String(length=64), nullable=False),
        sa.Column("email", sa.Text(), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("used_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_magic_link_tokens_deleted_at"), "magic_link_tokens", ["deleted_at"], unique=False)
    op.create_index(op.f("ix_magic_link_tokens_token_hash"), "magic_link_tokens", ["token_hash"], unique=True)

    for policy in _MAGIC_LINK_TOKENS_POLICIES:
        op.create_entity(policy)
    op.enable_rls("public", "magic_link_tokens")

    # Re-assert the centralized grants so the new table inherits pear_app CRUD.
    op.execute(app_grants_sql())


def downgrade() -> None:
    op.disable_rls("public", "magic_link_tokens")
    for policy in _MAGIC_LINK_TOKENS_POLICIES:
        op.drop_entity(policy)
    op.drop_index(op.f("ix_magic_link_tokens_token_hash"), table_name="magic_link_tokens")
    op.drop_index(op.f("ix_magic_link_tokens_deleted_at"), table_name="magic_link_tokens")
    op.drop_table("magic_link_tokens")
