# 03: auth-service loads RSA private key at runtime from configurable location

**What to build:** `auth-service` reads its RSA private key at runtime from `auth.jwt.private-key-location` (env-overridable, defaulting to a non-committed location) instead of a committed classpath resource, so the private key never enters the repo. `JwtService` still issues valid RS256 access tokens with claims (`sub`, `account_id`, `role`, `type`, `iat`, `exp`, `jti`) and a 15-minute TTL.

**Blocked by:** 01, 02

**Status:** Implemented

- [x] `auth-service` loads the private key from `auth.jwt.private-key-location`, env-overridable with a non-committed default
- [x] No hardcoded or committed private key remains in `auth-service`
- [x] `JwtService` still signs valid RS256 access tokens after the change
- [x] Config-level test verifies key loading from a non-classpath location
- [x] Controller-layer test verifies signing still produces a verifiable JWT
