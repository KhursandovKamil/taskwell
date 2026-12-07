# 16: user-service cross-service users table access

**What to build:** Resolve how user-service reads/writes the `users` table owned by auth-service (open question #1: shared schema vs separate databases vs foreign-data wrapper). Configure user-service to query accounts and users by account_id for enforcement and user management.

**Blocked by:** 02-auth-service-schema, 05-user-service-scaffold

**Status:** implemented

## Decision

Shared schema. `user-service` queries the same `users` table that `auth-service` owns in the `auth_db` database. `auth-service` retains schema ownership (`ddl-auto: update`); `user-service` uses `ddl-auto: validate` so it never mutates the shared `users`/`refresh_tokens` tables. Both services connect to `jdbc:postgresql://localhost:5432/auth_db` locally and to the `auth_db` database on the shared Postgres container in Docker.

- [x] Decision recorded: shared schema for users table access
- [x] user-service can query `users` table by `parent_id IS NULL` (accounts) and `parent_id = ?` (users in account)
- [x] user-service can find users by email for registration duplicate checks
- [x] Cross-service queries respect `is_deleted = FALSE` and `is_hidden` filters
