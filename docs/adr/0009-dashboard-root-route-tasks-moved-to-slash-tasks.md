# Dashboard at root route, tasks table moved to /tasks

The root route `/` now renders a kanban-style dashboard with three fixed columns — TODO, IN PROGRESS, DONE — each loading its own page of tasks in parallel. The existing tasks table (filter modal, sorting, page-size selector, context menu, theming) relocates to `/tasks` with all features preserved. Tasks are dragged between columns, persisting the new status through the existing `PUT /api/tasks/{id}` endpoint with optimistic update and rollback on error. Cancelled tasks do not appear on the board (`CANCELLED` is not a valid status); tasks are removed by soft delete.

We chose a dashboard-first root route because users want to see work grouped by lifecycle stage at a glance. The trade-off is that the tasks table is no longer at `/`, so any existing links or bookmarks to the table break; users must navigate to `/tasks` instead. This is hard to reverse because `/` is a user-facing URL, and surprising because a reader would reasonably expect the task list to remain at the root.

## Considered options

- **Dashboard at /tasks, table stays at /**: keeps the existing root URL but makes the dashboard a secondary route.
- **Dashboard at /, table at /tasks (chosen)**: dashboard is the primary landing page; the table moves to `/tasks` unchanged.

## Consequences

- `/` shows the three-column dashboard; `/tasks` shows the full task table.
- Drag-and-drop between columns reuses existing backend endpoints (`GET /api/tasks?status=`, `PUT /api/tasks/{id}`); no backend changes required.
- Cancelled tasks are excluded from dashboard queries; only TODO, IN PROGRESS, and DONE columns exist.
