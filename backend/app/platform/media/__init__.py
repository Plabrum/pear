"""Media storage platform (Phase 6 — Supabase Storage → S3).

Owns object storage for user media (profile photos + avatars):

  * `BaseMediaClient` — the contract every caller depends on: mint presigned PUT
    URLs (uploads), issue short-lived presigned GET URLs (private/approval-gated
    reads), and resolve public-read URLs (avatars). Plus an object delete.
  * `S3Client` — the prod implementation (aioboto3, private bucket).
  * `LocalMediaClient` — selected by ENV in {local, development, testing}; returns
    deterministic fake URLs so the suite needs no AWS.
  * `build_media_client(config)` — the ENV switch, mirroring `build_otp_client`.

The Storage-RLS intent (own-folder write; approved-public read; winger may upload
into their dater's folder) is reimplemented at the *endpoint* layer — the routes
authorize the caller before asking this client for a presigned URL. This module is
transport only: it never reads the DB.
"""

from app.platform.media.client import (
    BaseMediaClient,
    LocalMediaClient,
    MediaError,
    S3Client,
    build_media_client,
)

__all__ = [
    "BaseMediaClient",
    "LocalMediaClient",
    "MediaError",
    "S3Client",
    "build_media_client",
]
