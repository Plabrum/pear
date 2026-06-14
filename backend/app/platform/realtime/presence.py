"""Process-level presence registry + green-dot derivation.

Tracks which user ids currently hold at least one live websocket. A user may have
multiple sockets (multiple devices / a reconnect mid-flight), so we REFERENCE-COUNT:
`connect` bumps the count, `disconnect` decrements, and a user is "online" only while
the count is > 0. This makes a transient reconnect (disconnect then re-connect) not
flap the green dot if both sockets briefly overlap, and a duplicate disconnect
harmless.

The two booleans the client consumes are RE-DERIVED here so the client changes
transport, not interface:

  * per-pair online (`use-presence.ts`)        -> `is_online(other_id)`.
  * messages-list online set (`use-messages-list-presence.ts`)
                                               -> `online_ids(excluding=me)`.

PER-PROCESS CAVEAT: this dict lives in one process. With `MemoryChannelsBackend`
(see the factory) broadcasts are also per-process, so presence and message fan-out
share the same single-container assumption. For multiple api replicas, back this
with a Redis presence set (e.g. a sorted set keyed by user id with a heartbeat TTL)
and publish join/leave over the Redis channels backend — the call sites
(`connect`/`disconnect`/`is_online`/`online_ids`) stay identical; only this module's
storage changes.
"""

from __future__ import annotations

import logging
from collections import defaultdict
from uuid import UUID

logger = logging.getLogger(__name__)


class PresenceRegistry:
    """In-process, reference-counted set of online user ids."""

    def __init__(self) -> None:
        self._counts: dict[UUID, int] = defaultdict(int)

    def connect(self, user_id: UUID) -> bool:
        """Register a socket for `user_id`. Returns True if this is a NEW arrival
        (the user transitioned offline -> online), so the caller can broadcast a
        single join event rather than one per socket."""
        was_offline = self._counts[user_id] == 0
        self._counts[user_id] += 1
        return was_offline

    def disconnect(self, user_id: UUID) -> bool:
        """Drop a socket for `user_id`. Returns True if the user is now FULLY offline
        (no remaining sockets), so the caller can broadcast a single leave event."""
        current = self._counts.get(user_id, 0)
        if current <= 1:
            self._counts.pop(user_id, None)
            return current == 1  # 1 -> 0 is a real departure; 0 -> 0 is a no-op
        self._counts[user_id] = current - 1
        return False

    def is_online(self, user_id: UUID) -> bool:
        return self._counts.get(user_id, 0) > 0

    def online_ids(self, *, excluding: UUID | None = None) -> set[UUID]:
        ids = {uid for uid, n in self._counts.items() if n > 0}
        if excluding is not None:
            ids.discard(excluding)
        return ids


# Single process-wide registry. Imported by the realtime deps + ws route.
presence_registry = PresenceRegistry()
