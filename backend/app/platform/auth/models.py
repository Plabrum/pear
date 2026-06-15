from uuid import UUID

import sqlalchemy as sa
from sqlalchemy.orm import Mapped, mapped_column

from app.platform.auth.enums import AuthProvider
from app.platform.base.models import BaseDBModel
from app.utils.textenum import TextEnum


class AuthIdentity(BaseDBModel):
    """An external login method resolving to a profile."""

    __tablename__ = "auth_identities"
    __table_args__ = (sa.UniqueConstraint("provider", "provider_subject", name="uq_auth_identity_provider_subject"),)

    provider: Mapped[AuthProvider] = mapped_column(TextEnum(AuthProvider), nullable=False)
    # apple -> Apple stable `sub`; email -> normalized email.
    provider_subject: Mapped[str] = mapped_column(sa.Text, nullable=False)
    profile_id: Mapped[UUID] = mapped_column(
        sa.ForeignKey("profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
