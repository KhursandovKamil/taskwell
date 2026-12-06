# 09: Security enforcement (B + C + D)

**What to build:** JWT verification filter, account context, service-layer checks, and repository-layer account filtering.

**Blocked by:** 03-auth-service-jwt-rs256, 05-user-service-scaffold

**Status:** ready-for-agent

- [ ] `AccountContext` — request-scoped holder for accountId, role, type, sub (cleared in finally)
- [ ] `JwtAuthenticationFilter` (or Spring Security config) — validates `Authorization: Bearer` JWT with RS256 public key, populates AccountContext
- [ ] `NimbusJwtDecoder` bean in user-service (public key)
- [ ] Service layer: every service method reads AccountContext.getAccountId() and passes to repositories
- [ ] Repository layer: all multi-tenant queries auto-append `WHERE account_id = ?` via Spring Data Specifications
- [ ] `@PreAuthorize` or method security for role-based endpoints (OWNER/ADMIN/USER)
- [ ] No cross-account data leakage possible even if service-layer check is missed
