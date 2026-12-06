# 08: User-service task controller

**What to build:** Task CRUD scoped to the caller's account with assignment validation.

**Blocked by:** 06-user-service-schema, 09-security-enforcement

**Status:** ready-for-agent

- [ ] `GET /tasks` — list tasks for caller's account (filtered by account_id)
- [ ] `POST /tasks` — create task with account_id from JWT, assigneeId optional (must be same account or null)
- [ ] `PATCH /tasks/{taskId}/assign` — reassign task; assigneeId must be null (account) or a non-deleted, non-hidden user in same account, else 403
- [ ] `GET /tasks/{taskId}` — return task if in caller's account, else 404
- [ ] Reassignment validation: caller can only assign to users in their own account
