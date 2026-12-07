# 04: `auth-service` keeps auth-only `auth_db.users` with mandatory username; signup and register-user call `user-service` via REST

**What to build:** `auth_db.users` holds only authentication columns (email, password_hash, role, mandatory unique username, verification state, hidden/deleted flags, plus the account link for `account_id`). Name/account columns move to `users_db`. Signup accepts email, password, first name, last name, and mandatory username: `auth-service` creates the `Auth user` in `auth_db.users` with a generated id, then synchronously calls `user-service` via REST to create the matching `users_db.users` row with the same id; signup fails if `user-service` is unavailable or rejects the row. `register-user` (OWNER/ADMIN) does the same under the caller's account with a mandatory username. Email/username changes in `auth_db` propagate to `users_db` via the same REST channel, and `user-service` forwards email/username updates to `auth-service` before writing locally — each service stays source of truth for its own columns.

**Blocked by:** 03

**Status:** ready-for-agent

- [ ] `auth_db.users` is auth-only with mandatory unique username; name columns moved to `users_db`
- [ ] Signup creates `Auth user` in `auth_db` and matching `User` in `users_db` via synchronous REST call with the same id
- [ ] Signup fails when `user-service` is unavailable or rejects the row (verified with the REST client mocked)
- [ ] `register-user` creates the `Auth user` and matching `User` under the caller's account; only OWNER/ADMIN may do so; username mandatory
- [ ] Email/username changes in `auth_db` propagate to `users_db` via REST; `user-service` forwards email/username updates to `auth-service` before writing `users_db`
- [ ] Controller-layer tests against an embedded database cover signup → inter-service call → `users_db` creation, login, and propagation
