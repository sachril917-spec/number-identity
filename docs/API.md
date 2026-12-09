# API outline (v1)

All endpoints use HTTPS in production. Authenticated endpoints require `Authorization: Bearer <JWT>`.

- `GET /health` — health check.
- `POST /v1/auth/otp/request` — disabled placeholder; configure a legitimate OTP provider.
- `POST /v1/auth/otp/verify` — disabled placeholder; must issue short-lived JWT only after OTP verification.
- `POST /v1/search` — `{ "phone": "08..." }`; returns only opted-in public profile name/category, approved community tags, and boolean verification status. Requires user JWT.
- `GET /v1/admin/overview` — admin-only aggregate metrics.

## Required before production
1. Implement OTP request/verification, resend limits, SIM-swap/abuse checks where available, and account recovery.
2. Implement profile ownership proof and explicit public-discovery consent, including consent withdrawal.
3. Integrate e-KYC provider callbacks using signed webhook verification. Store provider reference/status only; do not store raw KTP/NIK in this application database.
4. Implement moderation queue, appeal/takedown process, rate limits per account/device/IP, and anti-enumeration controls.
5. Add admin authentication with MFA, short-lived sessions, CSRF protection if cookie-based, and immutable audit trail.
6. Add retention/deletion workflows, privacy notice, consent records, incident response, backup encryption, and legal review under Indonesian PDP requirements.

Search currently records a hashed lookup and returns only a profile whose owner enabled discovery. Authentication is intentionally unavailable until an OTP provider is configured; this prevents pretending that a user is verified.


## Community tags (added v2.1)
- `POST /v1/search/tags` — authenticated, approved and phone-verified account only. Body: `{ "phone": "08...", "tag": "Nama Toko" }`. New tags enter `pending` moderation. Daily user submission limit: 20.
- `GET /v1/admin/community-tags` — admin-only pending moderation queue.
- `POST /v1/admin/community-tags/:tagId/decision` — admin-only; body `{ "decision": "approved" | "rejected" }`. Only approved tags are returned by phone search.

Search result `profile.nameSource` identifies the display name as an owner-published profile. Carrier SIM-registration KTP data and Getcontact datasets are not queried or imported. Those require lawful provider access/authorization; the app only shows owner-consented profile data and moderated community tags.
