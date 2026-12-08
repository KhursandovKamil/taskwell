# 06: notification-service verifies JWT per request and scopes notifications to caller's account

**What to build:** `notification-service` adds the same per-service JWT verification stack as `task-service`. Every notification request requires a valid JWT; missing, tampered, or expired JWTs are rejected with 401. Notifications are scoped to the caller's `account_id`, so no account can see another account's notifications.

**Blocked by:** 05

**Status:** Implemented

- [x] `notification-service` adds per-service JWT verification mirroring `user-service`
- [x] Requests without a valid JWT are rejected with 401
- [x] Tampered or expired JWTs are rejected with 401
- [x] Notifications are scoped to the caller's `account_id`
- [x] Controller + config tests cover unauthenticated rejection, valid JWT acceptance with account scoping, and tampered/expired rejection
