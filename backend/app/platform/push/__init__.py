"""Push-notification platform — direct APNs (Phase 6).

Pear delivers push **straight to Apple** (no Expo Push relay, no SNS/OneSignal):
iOS-only, so APNs is the only target. The pieces:

  * ``client.py`` — ``APNsPushClient`` (cached ES256 JWT + HTTP/2 POST) and
    ``LocalPushClient`` (logs in dev/test). ``build_push_client(config)`` selects.
  * ``service.py`` — ``PushService.send(token, title, body)``: the seam every
    action calls. Log-and-swallow; enqueues a SYSTEM-mode reap on a 410.
  * ``tasks.py`` — ``reap_push_token`` (410 dead-token cleanup) + ``send_push``
    (fan-out / broadcast, off the request thread).
  * ``queries.py`` — ``null_push_token`` (the cross-user reap write).
  * ``deps.py`` — ``@dep("push")`` wiring (client memoized per config so the JWT
    cache survives across requests).

Secrets (``config.APNS_KEY`` / ``APNS_KEY_ID`` / ``APNS_TEAM_ID``) + the host
selector (``APNS_USE_SANDBOX`` → ``APNS_HOST``) live in ``app.config``.
"""
