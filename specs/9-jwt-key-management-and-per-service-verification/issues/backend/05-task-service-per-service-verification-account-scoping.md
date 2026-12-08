# 05: task-service verifies JWT per request and enforces account scoping

**What to build:** `task-service` adds Spring Security resource-server configuration mirroring `user-service` (ADR 0015, Option 2): a `NimbusJwtDecoder` bean loaded from the RS256 public key, a `JwtAuthenticationFilter` validating the `Authorization: Bearer` JWT, and an `AccountContext` populated from claims (`sub`, `account_id`, `role`, `type`). Every task request requires a valid JWT; missing, tampered, or expired JWTs are rejected with 401. `TaskService` enforces that the `account_id` in the token matches the task's `account_id`, so callers cannot read or modify tasks belonging to another account.

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] `task-service` adds per-service JWT verification mirroring `user-service`
- [ ] Requests without a valid JWT are rejected with 401
- [ ] Tampered or expired JWTs are rejected with 401
- [ ] Task access is enforced: token `account_id` must match the task's `account_id`
- [ ] Controller + config tests cover unauthenticated rejection, valid JWT acceptance with account enforcement, and tampered/expired rejection
