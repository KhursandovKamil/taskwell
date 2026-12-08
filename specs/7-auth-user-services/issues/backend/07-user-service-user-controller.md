# 07: User-service user management controller

**What to build:** CRUD for users within an account, role management, hide, and account deactivation.

**Blocked by:** 06-user-service-schema, 09-security-enforcement

**Status:** Implemented

- [x] `GET /users` — OWNER/ADMIN only, list users in caller's account
- [x] `POST /users` — OWNER/ADMIN only, create user (default role USER)
- [x] `PATCH /users/{userId}/role` — OWNER/ADMIN only, change ADMIN↔USER (cannot change account OWNER)
- [x] `DELETE /users/{userId}` — OWNER/ADMIN only, soft-delete user
- [x] `PATCH /users/{userId}/hide` — OWNER/ADMIN only, set is_hidden
- [x] `DELETE /account` — OWNER only, soft-deactivate account + all users
- [x] All endpoints enforce `account_id` isolation from JWT context
