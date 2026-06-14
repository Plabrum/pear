"""Realtime over Litestar Channels (Phase 6b).

Replaces the three Supabase Realtime uses the mobile app had:

  * live messages    — `lib/messages-realtime.ts` (postgres_changes INSERT on a
    `messages:match:<matchId>` channel) -> the messages send action publishes the
    new message to the match channel AFTER COMMIT.
  * presence         — `use-presence.ts` (`presence:<sorted pair>`) +
    `use-messages-list-presence.ts` (`presence:messages-list`) -> a process-level
    presence registry tracks connected user ids and the server re-derives the same
    green-dot booleans the client already consumes.
  * typing           — `use-typing.ts` (`typing:<sorted pair>` transient
    broadcast) -> a transient typing event over the pair channel.

A single websocket route (`/ws`) authenticates our own ES256 access token (Phase 4)
and only lets a socket subscribe to channels it is allowed to join (RLS-equivalent
at subscribe time). See `routes.py` for the wire contract.

BACKEND CAVEAT: the factory wires `MemoryChannelsBackend`, which is PER-PROCESS — a
publish only reaches subscribers on the SAME process. That is fine on a single `api`
container. The presence registry here is likewise in-process. If we ever run
multiple api replicas, switch BOTH to Redis (the Redis channels backend for fan-out,
a Redis presence set for cross-process green dots). The boundaries are isolated to
`presence.py` (the registry) and the factory's `ChannelsPlugin` backend so the swap
is localized.
"""
