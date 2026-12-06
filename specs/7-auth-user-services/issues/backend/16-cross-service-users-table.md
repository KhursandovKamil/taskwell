# 16: user-service cross-service users table access

**What to build:** Resolve how user-service reads/writes the `users` table owned by auth-service (open question #1: shared schema vs separate databases vs foreign-data wrapper). Configure user-service to query accounts and users by account_id for enforcement and user management.

**Blocked by:** 02-auth-service-schema, 05-user-service-scaffold

**Status:** ready-for-agent

- [ ] Decision recorded: shared schema / separate DB / FDW for users table access
- [ ] user-service can query `users` table by `parent_id IS NULL` (accounts) and `parent_id = ?` (users in account)
- [ ] user-service can find users by email for registration duplicate checks
- [ ] Cross-service queries respect `is_deleted = FALSE` and `is_hidden` filters
