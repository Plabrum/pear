"""Realtime dependency provider.

Exposes `realtime` (a `RealtimeService` wrapping the request's `ChannelsPlugin`) to
handlers + actions. The `ChannelsPlugin` itself is registered as the `channels`
dependency by the plugin (see `ChannelsPlugin.on_app_init`), so we just wrap it.

Actions reach this via `ActionDeps.realtime` (assembled in
`app.platform.actions.deps.provide_action_deps`).
"""

from litestar.channels import ChannelsPlugin

from app.platform.realtime.service import RealtimeService
from app.utils.deps import dep


@dep("realtime", sync_to_thread=False)
def provide_realtime(channels: ChannelsPlugin) -> RealtimeService:
    return RealtimeService(channels)
