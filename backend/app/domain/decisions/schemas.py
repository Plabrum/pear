from __future__ import annotations

from typing import Literal
from uuid import UUID

from app.platform.base.schemas import BaseSchema

# ── Output shapes ────────────────────────────────────────────────────────────


class Match(BaseSchema):
    id: UUID
    userAId: UUID
    userBId: UUID
    createdAt: str


class PendingSuggestion(BaseSchema):
    id: UUID
    recipientId: UUID
    note: str | None
    createdAt: str
    wingerId: UUID | None
    wingerName: str | None


# GET /decisions/pending-suggestions returns an array of PendingSuggestion.
PendingSuggestionsResponse = list[PendingSuggestion]


# ── My-suggestions read (suggestions I made as a winger) ───────────────────────

MySuggestionStatus = Literal["matched", "pending", "not_accepted"]


class MySuggestion(BaseSchema):
    """One card I suggested as a winger, with its computed status.

    The decision id is prefixed with `suggestion:` (see transformers), so `id` is a
    plain string, not a UUID.
    """

    id: str
    daterId: UUID
    daterName: str
    suggestedName: str
    status: MySuggestionStatus
    createdAt: str


MySuggestionsResponse = list[MySuggestion]
