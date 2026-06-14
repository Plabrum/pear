from __future__ import annotations

from enum import StrEnum
from typing import ClassVar
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.dating_profiles.exceptions import (
    CannotSuggestSelfError,
    NotActiveWingpersonError,
)
from app.domain.dating_profiles.models import DatingProfile
from app.domain.dating_profiles.schemas import ReportActionData, SuggestActionData
from app.domain.decisions.enums import DecisionType
from app.domain.decisions.queries import (
    both_sides_approved,
    create_match_system,
    dater_push_and_winger_name,
    find_mutual_match,
    insert_wing_suggestion,
    is_active_wingperson,
    push_tokens_for,
    upsert_direct_decision,
)
from app.domain.decisions.schemas import fields_set
from app.domain.matches.models import Match
from app.domain.reports.queries import insert_report, upsert_decline_decision
from app.platform.actions.base import (
    BaseObjectAction,
    EmptyActionData,
    action_group_factory,
)
from app.platform.actions.deps import ActionDeps
from app.platform.actions.enums import ActionGroupType, ActionIcon
from app.platform.actions.schemas import ActionExecutionResponse
from app.platform.state_machine.roles import Role

MATCH_PUSH_TITLE = "It's a Match! 🎉"
MATCH_PUSH_BODY = "You have a new match. Say hello!"

SUGGESTION_PUSH_TITLE = "New profile suggestion 👀"


async def _push_match_created(
    transaction: AsyncSession,
    deps: ActionDeps,
    user_a: UUID,
    user_b: UUID,
) -> None:
    tokens = await push_tokens_for(transaction, [user_a, user_b])
    for token in tokens:
        await deps.push.send(token, MATCH_PUSH_TITLE, MATCH_PUSH_BODY)


async def _finalize_match(
    transaction: AsyncSession,
    deps: ActionDeps,
    user_a: UUID,
    user_b: UUID,
) -> tuple[bool, Match | None]:
    """Create the match if both sides approved and it doesn't exist yet.

    Returns (created, match). `created` is True only when this call inserted a new
    matches row. Fires the match push to both users on creation.
    """
    existing = await find_mutual_match(transaction, user_a, user_b)
    if existing is not None:
        return False, existing
    if not await both_sides_approved(transaction, user_a, user_b):
        return False, None
    match = await create_match_system(transaction, user_a, user_b)
    await _push_match_created(transaction, deps, match.user_a_id, match.user_b_id)
    return True, match


# ── Action keys + group ────────────────────────────────────────────────────────


class DatingProfileActionKey(StrEnum):
    LIKE = "like"
    PASS = "pass"
    SUGGEST = "suggest"
    REPORT = "report"


dating_profile_swipe_actions = action_group_factory(
    ActionGroupType.DATING_PROFILE_SWIPE_ACTIONS,
    default_invalidation="dating_profiles",
    model_type=DatingProfile,
)


# ── POST /actions/dating_profile_swipe_actions/{datingProfileId} (like) ─────────


@dating_profile_swipe_actions
class Like(BaseObjectAction[DatingProfile, EmptyActionData]):
    """A dater likes the target dating profile (upsert approved + match-check).

    Absorbs the former act-on-suggestion path: the upsert lands on the winger's
    pending row when one exists (preserving `suggested_by`), else creates a fresh
    row. Either way the match-check runs.
    """

    action_key: ClassVar[DatingProfileActionKey] = DatingProfileActionKey.LIKE
    label = "Like"
    icon = ActionIcon.HEART

    @classmethod
    def is_available(cls, obj: DatingProfile, deps: ActionDeps) -> bool:
        # Only a dater swipes, and never on their own profile.
        return deps.user.role is Role.DATER and obj.user_id != deps.user.id

    @classmethod
    async def execute(
        cls,
        obj: DatingProfile,
        data: EmptyActionData,
        transaction: AsyncSession,
        deps: ActionDeps,
    ) -> ActionExecutionResponse:
        actor_id = deps.user.id
        recipient_id = obj.user_id
        await upsert_direct_decision(transaction, actor_id, recipient_id, DecisionType.APPROVED)
        created, match = await _finalize_match(transaction, deps, actor_id, recipient_id)
        return ActionExecutionResponse(
            message="It's a match!" if created else "Liked",
            invalidate_queries=["decisions", "matches", "dating_profiles"],
            created_id=match.id if (created and match is not None) else None,
        )


# ── POST /actions/dating_profile_swipe_actions/{datingProfileId} (pass) ─────────


@dating_profile_swipe_actions
class Pass(BaseObjectAction[DatingProfile, EmptyActionData]):
    """A dater passes on the target dating profile (upsert declined)."""

    action_key: ClassVar[DatingProfileActionKey] = DatingProfileActionKey.PASS
    label = "Pass"
    icon = ActionIcon.X

    @classmethod
    def is_available(cls, obj: DatingProfile, deps: ActionDeps) -> bool:
        return deps.user.role is Role.DATER and obj.user_id != deps.user.id

    @classmethod
    async def execute(
        cls,
        obj: DatingProfile,
        data: EmptyActionData,
        transaction: AsyncSession,
        deps: ActionDeps,
    ) -> ActionExecutionResponse:
        await upsert_direct_decision(transaction, deps.user.id, obj.user_id, DecisionType.DECLINED)
        return ActionExecutionResponse(
            message="Passed",
            invalidate_queries=["decisions", "dating_profiles"],
        )


# ── POST /actions/dating_profile_swipe_actions/{datingProfileId} (suggest) ──────


@dating_profile_swipe_actions
class Suggest(BaseObjectAction[DatingProfile, SuggestActionData]):
    """A winger suggests the target dating profile to one of their daters.

    `is_available` gates the synchronous part (the viewer is a winger). The
    active-wingperson relationship depends on `data.daterId`, which `is_available`
    cannot see and which needs an async lookup, so it is enforced in `execute`
    (raising 403) and additionally by the decisions INSERT RLS policy.
    """

    action_key: ClassVar[DatingProfileActionKey] = DatingProfileActionKey.SUGGEST
    label = "Suggest"
    icon = ActionIcon.SEND

    @classmethod
    def is_available(cls, obj: DatingProfile, deps: ActionDeps) -> bool:
        return deps.user.role is Role.WINGER and obj.user_id != deps.user.id

    @classmethod
    async def execute(
        cls,
        obj: DatingProfile,
        data: SuggestActionData,
        transaction: AsyncSession,
        deps: ActionDeps,
    ) -> ActionExecutionResponse:
        winger_id = deps.user.id
        recipient_id = obj.user_id
        if data.daterId == recipient_id:
            raise CannotSuggestSelfError()

        if not await is_active_wingperson(transaction, data.daterId, winger_id):
            raise NotActiveWingpersonError()

        provided = fields_set(data)
        note = provided.get("note") if "note" in provided else None
        inserted = await insert_wing_suggestion(
            transaction,
            data.daterId,
            recipient_id,
            winger_id,
            note,  # type: ignore[arg-type]
            data.decision,
        )

        # Only notify on a genuinely new suggestion the dater must act on — a no-op
        # conflict (already decided / already suggested) must not fire a push, and a
        # 'declined' suggestion bypasses the dater entirely.
        if inserted and data.decision is None:
            dater_token, winger_name = await dater_push_and_winger_name(transaction, data.daterId, winger_id)
            if dater_token is not None:
                await deps.push.send(
                    dater_token,
                    SUGGESTION_PUSH_TITLE,
                    f"{winger_name or 'Your wingperson'} suggested a profile for you to check out.",
                )

        return ActionExecutionResponse(
            message="Suggestion created",
            invalidate_queries=["decisions", "pending-suggestions"],
        )


# ── POST /actions/dating_profile_swipe_actions/{datingProfileId} (report) ───────


@dating_profile_swipe_actions
class Report(BaseObjectAction[DatingProfile, ReportActionData]):
    """File a report against the target dating profile's owner.

    Two effects, matching the former FileReport: insert the `profile_reports` row,
    and upsert a `declined` decision so the reported profile leaves the reporter's
    swipe queue.
    """

    action_key: ClassVar[DatingProfileActionKey] = DatingProfileActionKey.REPORT
    label = "Report"
    icon = ActionIcon.BLOCK

    @classmethod
    def is_available(cls, obj: DatingProfile, deps: ActionDeps) -> bool:
        # Any viewer may report; never your own profile.
        return obj.user_id != deps.user.id

    @classmethod
    async def execute(
        cls,
        obj: DatingProfile,
        data: ReportActionData,
        transaction: AsyncSession,
        deps: ActionDeps,
    ) -> ActionExecutionResponse:
        reporter_id = deps.user.id
        reported_id = obj.user_id
        await insert_report(transaction, reporter_id, reported_id, data.reason)
        await upsert_decline_decision(transaction, reporter_id, reported_id)
        return ActionExecutionResponse(
            message="Report filed",
            invalidate_queries=["reports", "decisions", "dating_profiles"],
        )
