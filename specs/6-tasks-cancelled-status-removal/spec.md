# Remove CANCELLED status from frontend

## Problem Statement

The frontend defines `TaskStatus.CANCELLED = 'CANCELLED'` and uses it in multiple places: the `TaskStatus` enum, the `statusMap` for rendering, the dashboard slice initial state (a fourth `CANCELLED` column), the dashboard saga's `cancelTask` flow, the `TaskCard` delete button, and the `TasksTable` status filter dropdown. However, `GLOSSARY.md` declares that the only canonical task statuses are `TODO`, `IN PROGRESS`, and `DONE` — `CANCELLED` is explicitly invalid. Tasks are removed by soft delete, not by changing status to `CANCELLED`. This is a contradiction between the domain model and the frontend code.

## Solution

Remove `CANCELLED` entirely from the frontend so that only `TODO`, `IN PROGRESS`, and `DONE` remain as valid statuses. This affects:

- `TaskStatus` enum: remove `CANCELLED` member
- `statusMap`: remove the `CANCELLED` entry
- Dashboard slice: remove the `CANCELLED` column from initial state
- Dashboard saga: remove `handleCancelTask` and the `cancelTask` reducer flow; replace the dashboard "Delete" action with a hard delete via the existing `DELETE /api/tasks/{id}` endpoint
- `TaskCard`: replace the cancel/delete flow that sets `CANCELLED` with a delete confirmation that calls the delete endpoint
- `TasksTable`: remove `CANCELLED` from `VALID_STATUSES`, from the header status dropdown, and from the filter modal status dropdown
- Tests: update all tests referencing `CANCELLED`

## User Stories

1. As a user, I want the status filter to offer only TODO, IN PROGRESS, and DONE (plus All), so that I cannot filter by an invalid status.
2. As a user, I want the dashboard to show exactly three columns — TODO, IN PROGRESS, DONE — with no CANCELLED column, so that the board matches the domain model.
3. As a user, I want deleting a task to remove it (via delete endpoint) rather than marking it CANCELLED, so that deleted tasks do not linger with an invalid status.
4. As a developer, I want `CANCELLED` removed from the `TaskStatus` enum and all derived code, so that the frontend cannot produce or display an invalid status.
5. As a developer, I want all tests updated to remove `CANCELLED` references, so that the test suite passes without referencing an invalid status.

## Implementation Decisions

- Remove `TaskStatus.CANCELLED` from `frontend/packages/app/src/modules/tasks/_types/taskStatus.ts`
- Remove the `[TaskStatus.CANCELLED]` entry from `frontend/packages/app/src/modules/tasks/_ui/StatusBadge/_consts/statusMap.ts`
- Remove `[TaskStatus.CANCELLED]: { ...initialColumnState }` from `frontend/packages/app/src/modules/tasks/board/_slices/dashboard.ts` initial state
- Remove `cancelTask`, `cancelTaskSuccess`, `cancelTaskFailure` reducers and `CancelState` interface from the dashboard slice
- Remove `handleCancelTask` from `frontend/packages/app/src/modules/tasks/board/_sagas/dashboard.ts`
- In `TaskCard`, replace the cancel/delete flow (which dispatches `cancelTask`) with a delete confirmation that dispatches a delete action calling `DELETE /api/tasks/{id}`
- Remove `TaskStatus.CANCELLED` from `VALID_STATUSES` in `frontend/packages/app/src/modules/tasks/table/TasksTable/TasksTable.tsx`
- Remove the `CANCELLED` dropdown item from the header status dropdown and the filter modal status dropdown in `TasksTable`
- Update `dashboard.test.ts` to remove `CANCELLED` test cases
- No backend changes: the backend already hard-deletes tasks and does not recognize `CANCELLED`

## Testing Decisions

- Test only external behavior, not implementation details.
- Dashboard slice tests: verify only three columns exist in initial state (TODO, IN PROGRESS, DONE).
- Dashboard saga tests: remove CANCELLED test case; verify delete calls `DELETE /api/tasks/{id}`.
- TaskCard tests: verify delete confirmation triggers delete action, not cancel.
- TasksTable tests: verify status filter options exclude CANCELLED.

## Out of Scope

- Backend changes: task deletion remains hard delete (`taskRepository.delete`) as currently implemented; soft-delete alignment is tracked in ADR 0010 and deferred.
- Adding a soft-delete `is_deleted` column to the `tasks` table.
- Replacing the dashboard delete flow with soft delete — that is a separate decision captured in ADR 0010.

## Further Notes

- This spec removes `CANCELLED` from the frontend only. The domain-modeling decision (CANCELLED is invalid; tasks are removed by deletion) is recorded in GLOSSARY.md and ADR 0010.
- After this spec is implemented, `GLOSSARY.md` Status term and frontend `TaskStatus` enum will be in agreement: only TODO, IN PROGRESS, DONE.
