"""Media storage clients — S3 (prod) and a local fake (dev/test).

Replaces Supabase Storage with S3. The old Hono flow minted a Supabase signed
*upload token* the client fed to `supabase-js uploadToSignedUrl(path, token, body)`,
and served reads as public/signed Supabase URLs. Here:

  * **Uploads** are **presigned PUT URLs**: the client does a raw
    `fetch(uploadUrl, { method: 'PUT', body, headers: { 'Content-Type': … } })`.
    Image bytes never transit the API box (important on a small instance).
  * **Private reads** (profile photos — approval/visibility-gated) are **short-lived
    presigned GET URLs**, issued by the route *only when* the caller is allowed to
    see the photo. The stored `storage_url` column holds the S3 **key**
    (`<ownerId>/<uuid>.<ext>`), not a URL; the read path resolves it to a URL.
  * **Avatars** are **public-read**: `avatar_url` stores the key, resolved to a
    stable public URL (CloudFront / public bucket endpoint). No presign needed.

`BaseMediaClient` is the contract every caller depends on. `S3Client` is aioboto3
backed; `LocalMediaClient` returns deterministic fake URLs so tests need no AWS.
Select with `build_media_client(config)` (ENV switch, like `build_otp_client`).
"""

from __future__ import annotations

import logging
from abc import ABC, abstractmethod
from dataclasses import dataclass

import aioboto3

from app.config import Config

logger = logging.getLogger(__name__)


class MediaError(Exception):
    """Raised when the media backend cannot produce a presigned URL."""


@dataclass(frozen=True)
class PresignedUpload:
    """A presigned PUT target the client uploads bytes to directly.

    `upload_url` — PUT here with the raw image bytes and matching `Content-Type`.
    `key`        — the S3 object key; persist this in `storage_url` / `avatar_url`.
    """

    upload_url: str
    key: str


# Reads default to image/jpeg (the client resizes to JPEG before upload — see the
# migration doc: expo-image-manipulator, max 1200px / q0.8 / JPEG).
DEFAULT_CONTENT_TYPE = "image/jpeg"


class BaseMediaClient(ABC):
    """Object-storage contract for user media (photos + avatars)."""

    @abstractmethod
    async def presign_upload(self, key: str, *, content_type: str = DEFAULT_CONTENT_TYPE) -> PresignedUpload:
        """Mint a presigned PUT URL for `key`. The caller authorizes first."""

    @abstractmethod
    async def presign_download(self, key: str) -> str:
        """Issue a short-lived presigned GET URL for a private object (`key`).

        The caller must have already RLS-checked the requester's right to read it.
        """

    @abstractmethod
    def public_url(self, key: str) -> str:
        """Resolve a public-read object (avatar) to a stable URL. No presign."""

    @abstractmethod
    async def delete(self, key: str) -> None:
        """Delete an object. Log-and-swallow: a failed delete leaks one object,
        never a broken DB reference (mirrors Hono's `removeProfilePhoto`)."""


class S3Client(BaseMediaClient):
    """Production S3-backed media client (aioboto3, private bucket)."""

    def __init__(self, config: Config) -> None:
        self.bucket = config.S3_MEDIA_BUCKET
        self.region = config.AWS_REGION
        self.ttl = config.S3_PRESIGN_TTL_SECONDS
        # Public read base (CloudFront / bucket public endpoint). Falls back to the
        # regional virtual-hosted URL when unset (works for a public-read object).
        self._public_base = config.S3_PUBLIC_BASE_URL.rstrip("/") or (
            f"https://{self.bucket}.s3.{self.region}.amazonaws.com"
        )
        self._session = aioboto3.Session()

    async def presign_upload(self, key: str, *, content_type: str = DEFAULT_CONTENT_TYPE) -> PresignedUpload:
        async with self._session.client("s3", region_name=self.region) as s3:  # type: ignore[attr-defined]
            try:
                url = await s3.generate_presigned_url(
                    "put_object",
                    Params={"Bucket": self.bucket, "Key": key, "ContentType": content_type},
                    ExpiresIn=self.ttl,
                )
            except Exception as exc:  # noqa: BLE001 — surface as our typed error
                logger.error("[media] presign_upload failed: key=%s err=%s", key, exc)
                raise MediaError("Could not create upload URL") from exc
        return PresignedUpload(upload_url=url, key=key)

    async def presign_download(self, key: str) -> str:
        async with self._session.client("s3", region_name=self.region) as s3:  # type: ignore[attr-defined]
            try:
                return await s3.generate_presigned_url(
                    "get_object",
                    Params={"Bucket": self.bucket, "Key": key},
                    ExpiresIn=self.ttl,
                )
            except Exception as exc:  # noqa: BLE001
                logger.error("[media] presign_download failed: key=%s err=%s", key, exc)
                raise MediaError("Could not create download URL") from exc

    def public_url(self, key: str) -> str:
        return f"{self._public_base}/{key}"

    async def delete(self, key: str) -> None:
        try:
            async with self._session.client("s3", region_name=self.region) as s3:  # type: ignore[attr-defined]
                await s3.delete_object(Bucket=self.bucket, Key=key)
        except Exception as exc:  # noqa: BLE001 — log-and-swallow
            logger.error("[media] delete failed: key=%s err=%s", key, exc)


class LocalMediaClient(BaseMediaClient):
    """Local/test fake: deterministic fake URLs, no AWS.

    Returns predictable, well-formed URLs so presign-endpoint tests can assert the
    shape (a PUT target + the key) and read-gating tests can assert which keys get
    a URL — all without touching S3. Deletes are recorded in `deleted` for tests
    that want to assert the side effect.
    """

    def __init__(self, config: Config) -> None:
        self.bucket = config.S3_MEDIA_BUCKET
        self.ttl = config.S3_PRESIGN_TTL_SECONDS
        self._base = config.LOCAL_MEDIA_BASE_URL.rstrip("/")
        self._public_base = config.S3_PUBLIC_BASE_URL.rstrip("/") or f"{self._base}/public"
        self.deleted: list[str] = []

    async def presign_upload(self, key: str, *, content_type: str = DEFAULT_CONTENT_TYPE) -> PresignedUpload:
        # A deterministic PUT target a fake/dev client can no-op against.
        url = f"{self._base}/upload/{self.bucket}/{key}?expires={self.ttl}&content-type={content_type}"
        return PresignedUpload(upload_url=url, key=key)

    async def presign_download(self, key: str) -> str:
        return f"{self._base}/download/{self.bucket}/{key}?expires={self.ttl}"

    def public_url(self, key: str) -> str:
        return f"{self._public_base}/{key}"

    async def delete(self, key: str) -> None:
        self.deleted.append(key)
        logger.info("[media] LOCAL delete (not real): key=%s", key)


def build_media_client(config: Config) -> BaseMediaClient:
    """Local fake in local/dev/testing; real S3 otherwise (mirrors build_otp_client)."""
    if config.ENV in {"development", "local", "testing"}:
        return LocalMediaClient(config)
    return S3Client(config)
