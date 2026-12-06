# 03: Auth-service JWT RS256 configuration

**What to build:** RS256 JWT signing and verification. `auth-service` holds the RSA private key and signs tokens; `user-service` will hold the public key and verify (see 09-security-enforcement).

**Blocked by:** 01-auth-service-scaffold

**Status:** ready-for-agent

- [ ] Generate RSA key pair (private key for auth-service, public key for user-service)
- [ ] `JwtConfig` Spring configuration: `NimbusJwtEncoder` bean (private key) in auth-service
- [ ] `JwtService`: generates access JWT with claims (`sub`, `account_id`, `role`, `type`, `iat`, `exp`, `jti`), 15-min TTL
- [ ] `RefreshTokenService`: issues, validates, rotates, revokes refresh tokens; reuse detection (revoke all on replay)
- [ ] Keys loaded from environment/config, never hardcoded
