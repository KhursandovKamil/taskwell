# 06: `task-service` soft-deletes tasks and validates assignees via `user-service`

**What to build:** `tasks` gains `is_deleted` and the `Task` entity uses `@WhereNotDeleted` so soft-deleted tasks are excluded from all queries automatically. Creating or updating a task with an assignee validates synchronously via `user-service` that the target user exists, is not soft-deleted, and belongs to the same account — no call to `auth-service`. Deleted or unknown users cannot receive tasks; tasks belonging to a deleted user are not assignable.

**Blocked by:** 01, 03

**Status:** ready-for-agent

- [ ] `tasks` has `is_deleted`; all task queries exclude soft-deleted tasks automatically
- [ ] Task creation/update with an assignee validates via `user-service` (exists, not deleted, same account)
- [ ] Assignment to a deleted or unknown user is rejected
- [ ] `user-service` client is mocked in tests; controller-layer tests against an embedded database verify assignment validation
