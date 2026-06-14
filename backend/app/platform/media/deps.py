"""Media storage dependency provider (Phase 6).

Registers `media` — the object-storage client the photos/avatar presign routes
resolve by name. `S3Client` in prod, `LocalMediaClient` in local/dev/testing
(ENV switch in `build_media_client`), keyed off the request's active config so
tests using an override `TestConfig` get a client built from THAT config.
"""

from litestar import Request

from app.config import config
from app.platform.media.client import BaseMediaClient, build_media_client
from app.utils.deps import dep


def _active_config(request: Request):
    """The app's active config (shared via state). Mirrors auth.deps._active_config."""
    return getattr(request.app.state, "config", None) or config


@dep("media", sync_to_thread=False)
def provide_media_client(request: Request) -> BaseMediaClient:
    """Object-storage client: LocalMediaClient in dev/test, S3Client in prod."""
    return build_media_client(_active_config(request))
