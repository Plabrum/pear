"""WebSocket wire envelopes (the `/ws` contract).

All frames are JSON objects with a discriminating `type`. camelCase fields match the
mobile app's existing realtime payloads so the client changes transport, not shape.

CLIENT -> SERVER (the socket sends these):
  * { "type": "subscribe",   "channel": "<name>" }
  * { "type": "unsubscribe", "channel": "<name>" }
  * { "type": "typing",      "channel": "typing:<a>:<b>" }
  * { "type": "ping" }                                  (keepalive; server -> pong)

SERVER -> CLIENT (the socket receives these):
  * { "type": "ready" }                                            on connect/auth ok
  * { "type": "subscribed",   "channel": "<name>" }                ack of an allowed join
  * { "type": "unsubscribed", "channel": "<name>" }                ack of a leave
  * { "type": "error", "channel": "<name?>", "message": "..." }    bad/denied frame
  * { "type": "pong" }                                             keepalive reply
  * { "type": "message", "channel": "messages:match:<id>",
      "payload": <Message> }                                       live message (after commit)
  * { "type": "presence", "channel": "<presence:...>",
      "online": <bool>,                                            for a PAIR channel
      "onlineIds": [<userId>, ...] }                               for messages-list
  * { "type": "typing", "channel": "typing:<a>:<b>",
      "payload": { "userId": "<id>", "ts": <int> } }               transient typing

These are msgspec structs only where the server CONSTRUCTS the frame; inbound frames
are parsed loosely (a dict) in the route since the union is small and the route must
tolerate malformed input without 500-ing the socket.
"""

from __future__ import annotations

from app.platform.base.schemas import BaseSchema

# ── Server -> client frames ────────────────────────────────────────────────────


class ReadyFrame(BaseSchema):
    type: str = "ready"


class SubscribedFrame(BaseSchema):
    channel: str
    type: str = "subscribed"


class UnsubscribedFrame(BaseSchema):
    channel: str
    type: str = "unsubscribed"


class PongFrame(BaseSchema):
    type: str = "pong"


class ErrorFrame(BaseSchema):
    message: str
    channel: str | None = None
    type: str = "error"


class TypingPayload(BaseSchema):
    userId: str
    ts: int


# NOTE: `message` and `presence` frames are emitted by the RealtimeService (see
# service.py) as plain dicts so the already-serialized `Message` struct / id lists
# pass straight through the channels backend. Keeping them as dicts avoids a second
# struct round-trip on a hot path. Their shape is documented in this module's
# docstring and reproduced in service.py's builders.
