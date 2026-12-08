## Problem Statement

JWT signing keys are committed to git. `jwt-private.pem` and `jwt-public.pem` are tracked in version control in both `auth-service` and `user-service`. Anyone with read access to the repository can obtain the RSA private key and forge arbitrary tokens, including OWNER-level tokens, completely bypassing authentication. A compromise of the repo is a compromise of every issued token.

In addition, only `user-service` verifies incoming JWTs today. `task-service`, `notification-service`, and `websocket-service` have no security configuration at all, so they cannot enforce account-scoped access or reject unauthenticated requests. Per ADR 0015, each service must verify JWTs independently rather than trusting identity forwarded by the API gateway or another service.

## Solution

Remove JWT signing keys from version control and gitignore them, provide a generator tool so each environment creates its own key pair, and extend per-service independent JWT verification to `task-service`, `notification-service`, and `websocket-service` so every service enforces its own authentication using the RS256 public key.

## User Stories

1. As a developer, I want JWT signing keys removed from git and gitignored, so that no secret material exists in version control or commit history.
2. As a developer, I want to run `backend/tools/generate-keys.sh` to create an RSA key pair and copy the private key into `auth-service` and the public key into every JWT-verifying service (`auth-service`, `user-service`, `task-service`, `notification-service`, `websocket-service`), so each environment has its own keys without checking secrets into git.
3. As a developer, I want `auth-service` to load its RSA private key at runtime from a configurable location (environment variable or mounted file) rather than a committed classpath resource, so the private key never enters the repo.
4. As a developer, I want `user-service` to load its RSA public key at runtime from a configurable location rather than a committed classpath resource, so the public key is deployed out of band.
5. As an account owner, I want every service to reject requests that do not carry a valid RS256-signed JWT, so no service accepts unauthenticated or spoofed calls.
6. As a user, I want `task-service` to verify the JWT on every task request and enforce that the `account_id` in the token matches the task's `account_id`, so I cannot read or modify tasks belonging to another account.
7. As a user, I want `notification-service` to verify the JWT on every notification request and scope notifications to the caller's account, so I cannot see another account's notifications.
8. As a user, I want `websocket-service` to verify the JWT on every WebSocket connection and push notifications only to the authenticated caller's account, so cross-account push is impossible.
9. As a security reviewer, I want `user-service` to continue verifying JWTs with the public key and being unable to forge tokens, so compromise of `user-service` does not compromise token issuance.
10. As an operator, I want no key rotation procedure required for the initial release, so I can ship without a rotation runbook, understanding that a future compromise requires regenerating the key pair and redistributing the public key out of band.
11. As a developer, I want `auth-service` and `user-service` to keep using RS256 (per ADR 0003), so `user-service` can verify without possessing a key capable of forging tokens.
12. As a developer, I want JWT verification to happen per-service (not at the API gateway only), so a service called directly — bypassing the gateway — still enforces authentication.

## Implementation Decisions

- **Modules modified**: `auth-service`, `user-service`, `task-service`, `notification-service`, `websocket-service`. Plus `backend/tools/generate-keys.sh` holding the key-pair generator.
- **Key storage**: neither `jwt-private.pem` nor `jwt-public.pem` is committed to git. Both are added to `.gitignore`. Any already-committed copies are removed from git history (these commits are not yet pushed).
- **Key generation**: `backend/tools/generate-keys.sh` creates an RSA key pair (matching the existing RS256 keys) and copies `jwt-private.pem` into `auth-service` and `jwt-public.pem` into every JWT-verifying service (`auth-service`, `user-service`, `task-service`, `notification-service`, `websocket-service`) at the classpath location each service expects. New developers and CI run this script before services can sign or verify JWTs.
- **Runtime key loading**: `auth-service` reads the private key from `auth.jwt.private-key-location` (env-overridable, defaulting to a non-committed location); `user-service` reads the public key from `auth.jwt.public-key-location` (env-overridable). Neither hardcodes keys.
- **Per-service verification**: `task-service`, `notification-service`, and `websocket-service` each add Spring Security resource-server configuration with a `NimbusJwtDecoder` bean loaded from the RS256 public key, a `JwtAuthenticationFilter` validating the `Authorization: Bearer` JWT, and an `AccountContext` populated from claims (`sub`, `account_id`, `role`, `type`). Mirrors the existing `user-service` implementation (ADR 0015, Option 2).
- **No gateway trust**: the API gateway does not terminate or forward JWT identity; each service verifies independently. No central introspection call to `auth-service` per request (stateless JWT preserved).
- **No key rotation**: no rotation procedure or grace window is implemented for the initial release. Compromise is handled by regenerating the pair and redistributing the public key out of band.
- **Algorithm**: RS256 retained (ADR 0003). Claims remain `sub`, `account_id`, `role`, `type`, `iat`, `exp`, `jti`; access TTL 15 minutes.
- **No new database or schema changes**: this spec touches only authentication configuration and key handling, not the users/auth schema.

## Testing Decisions

- A good test exercises external behavior only: an unauthenticated request is rejected with 401; a valid JWT is accepted and the caller's `account_id`/`role` are enforced; a tampered or expired JWT is rejected. Tests do not assert on specific bean class names or filter ordering.
- Modules tested: `auth-service` (key loading from non-classpath location, signing still works), `user-service` (verification still works, cannot forge), `task-service`, `notification-service`, `websocket-service` (each rejects invalid/missing JWT and enforces account scoping).
- Prior art: existing JUnit 5 tests in `auth-service` and `user-service` — `JwtConfigTest`, `JwtAuthenticationFilterTest`, `SecurityConfigTest`, `JwtServiceTest`, `AuthControllerTest`, `UserControllerTest`, repository tests using Testcontainers/PostgreSQL via `MigrationUtil`. New tests follow the same style: Spring Boot test slice + MockMvc at the controller layer for the HTTP seam, plus config tests for key loading.
- Seam: test at the HTTP layer (controller → `JwtAuthenticationFilter` → `NimbusJwtDecoder`) as the single highest seam; config-level tests for key-loading as a secondary seam.

## Out of Scope

- Key rotation procedure, grace windows, or key-versioning (deferred; handled by regenerating the pair out of band if compromised).
- Runtime secret injection via a secrets manager (env var / mounted file is sufficient for now; `generate.sh` covers local and CI setup).
- Third-party IdP migration / JWKS consumption (noted as future work in ADR 0003; not part of this spec).
- Database/schema changes, cross-service REST propagation, or the `backend/tools/generate-keys.sh` script being run in production (production key delivery remains an ops concern outside this spec).
- Frontend changes (token storage, refresh interceptor, route protection) — covered by existing `specs/7-auth-user-services/issues/frontend/*`.

## Further Notes

- ADR 0014 records the decision to keep keys out of git with `backend/tools/generate-keys.sh`; ADR 0015 records per-service independent verification; ADR 0003 records RS256 algorithm selection. This spec implements those three ADRs.
- The existing `specs/7-auth-user-services/spec.md` covers the broader auth/user service buildout (controllers, schemas, email, argon2id, ports, docker-compose). This spec is scoped to key management and per-service verification only.
- Publishing to an issue tracker with the `ready-for-agent` triage label requires an issue tracker to be configured (run `/setup-matt-pocock-skills`). Until then, this spec lives here as the source of truth.
- Implementation status: COMPLETE — all 7 backend tickets implemented, committed, and marked Implemented (see issues/INDEX.md). JWT signing keys removed from git/gitignored, key-pair generator at backend/tools/generate-keys.sh distributes the private key to auth-service and the public key to every JWT-verifying service, auth-service and user-service load keys at runtime from configurable non-committed locations, and task-service/notification-service/websocket-service each enforce independent per-service RS256 JWT verification with account scoping.
