"""Push async tasks — dead-token reaping and fan-out delivery.

Two SAQ tasks, both **SYSTEM-mode** (no user scope):

  * ``reap_push_token`` — nulls a `profiles.push_token` APNs reported as 410
    Unregistered. Nulling a *recipient's* token is a cross-user write the request's
    RLS session cannot do, so it runs here under the honored system-mode escape.
    Enqueued by ``PushService.send`` after a 410.
  * ``send_push`` — fan-out / broadcast delivery (one job → many tokens). The doc's
    rule: 1:1 transactional pushes stay inline in the action (request not blocked
    by a single fast send), but fan-out / "notify all users" goes through the
    worker so the request isn't blocked and one bad token can't stall the batch.
    On a 410 it reaps the token in the same system-mode transaction.

NOTE: the function names MUST match their TaskName values
(``reap_push_token`` / ``send_push``). SAQ identifies tasks by ``__qualname__``,
which doubles as the pickle re-import path under ``spawn`` (macOS / Python 3.13);
a mismatch makes the task un-picklable and crashes the worker on startup.
"""

import logging

from sqlalchemy.ext.asyncio import AsyncSession

from app.platform.push.queries import null_push_token
from app.platform.queue.enums import TaskName, TaskRoleType
from app.platform.queue.registry import task
from app.platform.queue.transactions import with_transaction
from app.platform.queue.types import AppContext

logger = logging.getLogger(__name__)


@task(TaskName.REAP_PUSH_TOKEN)
@with_transaction(role_type=TaskRoleType.SYSTEM)
async def reap_push_token(
    ctx: AppContext,
    *,
    transaction: AsyncSession,
    token: str,
) -> None:
    """Null a dead push token (APNs 410 Unregistered) across all profiles."""
    cleared = await null_push_token(transaction, token)
    logger.info("Reaped dead push token (%d profile(s) cleared)", cleared)


@task(TaskName.SEND_PUSH)
@with_transaction(role_type=TaskRoleType.SYSTEM)
async def send_push(
    ctx: AppContext,
    *,
    transaction: AsyncSession,
    tokens: list[str],
    title: str,
    body: str,
) -> None:
    """Fan-out an alert push to many device tokens; reap any 410s inline.

    Log-and-swallow per token: one bad token never stalls the batch (the client's
    ``send`` already swallows transport errors and returns a result).
    """
    push_client = ctx["push_client"]
    for token in tokens:
        result = await push_client.send(token, title, body)
        if result.unregistered:
            await null_push_token(transaction, token)
