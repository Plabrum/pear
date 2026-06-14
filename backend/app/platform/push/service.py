"""PushService — the seam every action calls as ``deps.push.send(token, title, body)``.

This is the contract the actions layer has depended on since Phase 2; Phase 6 fills
in the body. It wraps a request-scoped push client (direct APNs in prod, a logging
no-op in dev/test — see ``client.py``) and keeps the call sites unchanged.

Two invariants from the migration doc:

  * **Log-and-swallow.** A push failure must NEVER roll back the user-facing
    transaction. The client already swallows transport/HTTP errors; this service
    never re-raises.
  * **Dead-token reaping.** On APNs ``410 Unregistered`` the recipient's
    ``profiles.push_token`` is nulled. That is a cross-user write the request's
    RLS session cannot perform, so the service enqueues the SYSTEM-mode
    ``reap_push_token`` task (fired after the request commits, via
    ``dispatch_task``'s after-commit hook) rather than writing inline.

Fan-out / broadcast (one message → many recipients) does NOT go through this
per-send path — actions enqueue the ``send_push`` task directly so the request is
not blocked (see ``tasks.py``).
"""

from __future__ import annotations

import logging

from litestar import Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.platform.push.client import BasePushClient
from app.platform.queue.enums import TaskName
from app.platform.queue.transactions import dispatch_task

logger = logging.getLogger(__name__)


class PushService:
    """Per-request push client with log-and-swallow + 410 dead-token reaping."""

    def __init__(self, client: BasePushClient, transaction: AsyncSession, request: Request) -> None:
        self.client = client
        self.transaction = transaction
        self.request = request

    async def send(self, token: str, title: str, body: str) -> None:
        """Deliver one alert push. Never raises; reaps the token on a 410."""
        result = await self.client.send(token, title, body)
        if result.unregistered:
            # Cross-user write — enqueue the SYSTEM-mode reap (runs after commit).
            await dispatch_task(self.transaction, self.request, TaskName.REAP_PUSH_TOKEN, token=token)
