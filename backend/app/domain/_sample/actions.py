"""Throwaway sample action — proves the actions framework end-to-end.

`ActivateWidget` is a `BaseObjectAction` registered via `action_group_factory`.
It is `is_available` only while the widget is in DRAFT (state gating), and its
`execute` drives the sample state machine DRAFT -> ACTIVE through
`deps.state_machine_service`. This exercises:

  * action registration into the singleton `ActionRegistry`
  * `is_available` state gating (UI visibility + execution authorization)
  * inclusion in the discriminated `Action` union -> OpenAPI exposure

The group is discovered by `discover_and_import(["actions.py", ...])` in
`app.platform.actions.routes`. Remove with the rest of `_sample` (Phase 5).
"""

from sqlalchemy.ext.asyncio import AsyncSession

from app.domain._sample.models import SampleStatus, SampleWidget
from app.domain._sample.state_machine import sample_machine
from app.platform.actions.base import (
    BaseObjectAction,
    EmptyActionData,
    action_group_factory,
)
from app.platform.actions.deps import ActionDeps
from app.platform.actions.enums import ActionGroupType, ActionIcon
from app.platform.actions.schemas import ActionExecutionResponse

sample_widget_actions = action_group_factory(
    ActionGroupType.SAMPLE_WIDGET_ACTIONS,
    default_invalidation="sample_widgets",
    model_type=SampleWidget,
)


@sample_widget_actions
class ActivateWidget(BaseObjectAction[SampleWidget, EmptyActionData]):
    action_key = "activate"  # type: ignore[assignment]
    label = "Activate"
    icon = ActionIcon.CHECK
    target_state = SampleStatus.ACTIVE

    @classmethod
    def is_available(cls, obj: SampleWidget, deps: ActionDeps) -> bool:
        # Only a draft widget can be activated — proves state gating.
        return obj.state == SampleStatus.DRAFT

    @classmethod
    async def execute(
        cls,
        obj: SampleWidget,
        data: EmptyActionData,
        transaction: AsyncSession,
        deps: ActionDeps,
    ) -> ActionExecutionResponse:
        await deps.state_machine_service.transition(
            sample_machine,
            obj,
            SampleStatus.ACTIVE,
            actor=deps.user,
        )
        return ActionExecutionResponse(
            message="Widget activated",
            invalidate_queries=["sample_widgets"],
        )
