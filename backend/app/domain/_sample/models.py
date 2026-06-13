"""Throwaway sample model — proves the platform abstractions wire together.

`SampleWidget` exercises:
  * `BaseDBModel` (UUID PK + audit + soft-delete columns)
  * `StateMachineMixin` (indexed TextEnum `state` column)
  * `UserScopedMixin` (registers a generic user-scoped RLS PGPolicy + RLS enable)

It is discovered by `discover_and_import(["models.py", ...])` so its mapper,
state-machine, and RLS policy all register at import time. Remove once a real
domain replaces it (Phase 5).
"""

from enum import StrEnum, auto
from uuid import UUID

import sqlalchemy as sa
from sqlalchemy.orm import Mapped, mapped_column

from app.platform.base.rls_mixins import UserScopedMixin
from app.platform.state_machine.models import StateMachineMixin


class SampleStatus(StrEnum):
    """Two-state lifecycle for the sample widget."""

    DRAFT = auto()
    ACTIVE = auto()


class SampleWidget(
    StateMachineMixin(state_enum=SampleStatus, initial_state=SampleStatus.DRAFT),
    UserScopedMixin,
):
    __tablename__ = "sample_widgets"

    # Owning user — `UserScopedMixin` registers the RLS policy that reads this.
    # Soft reference only (no FK): the users table lands in a later phase.
    user_id: Mapped[UUID] = mapped_column(sa.Uuid, index=True, nullable=False)

    name: Mapped[str] = mapped_column(sa.Text, nullable=False, default="untitled")
