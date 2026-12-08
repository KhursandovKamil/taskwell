# 04: user-service loads RSA public key at runtime and cannot forge tokens

**What to build:** `user-service` reads its RSA public key at runtime from `auth.jwt.public-key-location` (env-overridable) instead of a committed classpath resource, so the public key is deployed out of band. `user-service` holds only the public key and cannot forge tokens; compromise of `user-service` does not compromise token issuance. Verification still works with the public key.

**Blocked by:** 01, 02

**Status:** ready-for-agent

- [ ] `user-service` loads the public key from `auth.jwt.public-key-location`, env-overridable
- [ ] No committed private key exists in `user-service`; it cannot forge tokens
- [ ] JWT verification still succeeds with the runtime-loaded public key
- [ ] Config-level test verifies key loading from a non-classpath location
- [ ] Security filter-chain test verifies `JwtDecoder` and `SecurityFilterChain` beans are registered
