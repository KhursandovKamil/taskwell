# Refresh token rotation with reuse detection

Access tokens are short-lived JWTs (15-minute TTL). Refresh tokens are opaque random strings, hashed and stored in a `refresh_tokens` table, with a 7-day TTL and single-use rotation: each successful refresh revokes the old refresh token and issues a new one. If a refresh token is presented twice (replay attack), the server detects that it is already revoked and revokes **all** refresh tokens for that subject, forcing full re-login.

We chose this over long-lived access tokens (like the legacy 90-day JWT) because a stolen access token is valid for only 15 minutes, limiting the blast radius. We chose rotation over static refresh tokens because rotation enables reuse detection: a stolen refresh token can be used only once before it is consumed.

The trade-off is added infrastructure: a `refresh_tokens` table, a `/auth/refresh` endpoint, client-side 401 handling with automatic retry, and a nightly cleanup job for expired rows. This is hard to reverse because clients depend on the refresh flow, and surprising because the legacy system used a single 90-day token with no refresh mechanism.

## Considered options

- **Long-lived JWT only (90 days, no refresh)**: simplest, no extra table or endpoint, but a stolen token lives for 90 days and no individual session can be revoked without rotating the signing key (logging everyone out).
- **Short-lived JWT + static refresh token**: limits access-token theft window but loses reuse detection; a stolen refresh token remains valid until expiry.
- **Short-lived JWT + stateless refresh JWT**: no database table, but no revocation path for refresh tokens either.

## Consequences

- Stolen access tokens expire in 15 minutes.
- Stolen refresh tokens are single-use; reuse triggers a full session revocation for the affected account or user.
- Frontend must handle 401 responses by calling `/auth/refresh` and retrying the original request.
- A nightly job deletes expired/revoked rows from `refresh_tokens` to prevent unbounded growth.
