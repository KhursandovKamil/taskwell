# 07: User-service user management controller

**What to build:** CRUD for users within an account, role management, hide, and account deactivation.

**Blocked by:** 06-user-service-schema, 09-security-enforcement

**Status:** ready-for-agent

- [ ] `GET /users` — OWNER/ADMIN only, list users in caller's account
- [ ] `POST /users` — OWNER/ADMIN only, create user (default role USER)
- [ ] `PATCH /users/{userId}/role` — OWNER/ADMIN only, change ADMIN↔USER (cannot change account OWNER)
- [ ] `DELETE /users/{userId}` — OWNER/ADMIN only, soft-delete user
- [ ] `PATCH /users/{userId}/hide` — OWNER/ADMIN only, set is_hidden
- [ ] `DELETE /account` — OWNER only, soft-deactivate account + all users
- [ ] All endpoints enforce `account_id` isolation from JWT context
