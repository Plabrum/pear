"""Read + presigned-upload endpoints for the photos domain.

Ported from the GET / upload-url handlers in
`supabase/functions/api/domains/photos/route.ts`. All *mutations* (create, approve,
reject, delete, reorder) live in `actions.py`; this module holds only:

  * GET  /photos/me        — the caller's own photos (a self-collection join, so an
                             explicit `@get` handler rather than the declarative
                             `make_crud_controller`, which assumes list-by-row-id).
                             Each photo's `storageUrl` is a short-lived presigned
                             GET URL minted at read time (these are the caller's OWN
                             photos, so visibility is satisfied by ownership).
  * POST /photos/upload-url — mint a presigned S3 PUT URL. This is a POST but NOT a
                             database mutation — it authorizes the caller (own
                             folder / active-wingperson) then returns
                             `{ uploadUrl, key }`. The client `PUT`s bytes directly
                             to S3 (image bytes never transit the API box).

Storage-RLS intent (reimplemented here, since S3 has no row policies):
  * own-folder write — the key is always `<ownerId>/<uuid>.<ext>`, and upload-url
    only succeeds for the dater-owner or an active wingperson of that dater.
  * approved-public read — enforced where photos are SERVED: own photos here, and
    the approved-only public set in the profiles domain.

RLS (on the DB rows) enforces metadata access; this layer enforces object access.
"""

from __future__ import annotations

from litestar import Controller, Router, get, post
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.photos.queries import fetch_own_photos
from app.domain.photos.schemas import (
    OwnPhotosResponse,
    PhotoUploadUrlData,
    PhotoUploadUrlResponse,
)
from app.domain.photos.storage import presign_photo_upload
from app.domain.photos.transformers import photo_to_dto
from app.platform.auth.guards import requires_session
from app.platform.auth.principal import User
from app.platform.media.client import BaseMediaClient


class PhotosController(Controller):
    """GET /photos/me and POST /photos/upload-url."""

    path = "/photos"

    @get("/me", operation_id="getApiPhotosMe")
    async def list_own_photos(
        self, user: User, transaction: AsyncSession, media: BaseMediaClient
    ) -> OwnPhotosResponse:
        rows = await fetch_own_photos(transaction, user.id)
        # These are the caller's OWN photos — ownership satisfies the read gate, so
        # we presign every one (pending/approved alike, as the editor shows both).
        return [await photo_to_dto(photo, name, media) for photo, name in rows]

    @post("/upload-url", operation_id="postApiPhotosUploadUrl")
    async def photo_upload_url(
        self,
        data: PhotoUploadUrlData,
        user: User,
        transaction: AsyncSession,
        media: BaseMediaClient,
    ) -> PhotoUploadUrlResponse:
        # Authorize the own-folder write + mint the presigned PUT (see storage.py).
        return await presign_photo_upload(
            transaction,
            caller_id=user.id,
            dating_profile_id=data.datingProfileId,
            filename=data.filename,
            content_type=data.contentType,
            media=media,
        )


photos_router = Router(
    path="",
    route_handlers=[PhotosController],
    tags=["photos"],
    guards=[requires_session],
)
