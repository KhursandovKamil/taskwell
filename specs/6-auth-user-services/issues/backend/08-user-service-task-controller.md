# 08: User-service task controller

**What to build:** Task CRUD scoped to the caller's account with assignment validation.

**Blocked by:** 06-user-service-schema, 09-security-enforcement

**Status:** Implemented

- [x] `GET /tasks` — list tasks for caller's account (filtered by account_id)
- [x] `POST /tasks` — create task with account_id from JWT, assigneeId optional (must be same account or null)
- [x] `PATCH /tasks/{taskId}/assign` — reassign task; assigneeId must be null (account) or a non-deleted, non-hidden user in same account, else 403
- [x] `GET /tasks/{taskId}` — return task if in caller's account, else 404
- [x] Reassignment validation: caller can only assign to users in their own account
