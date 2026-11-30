## Problem Statement

Taskwell's root route `/` currently renders a tasks table. Users need `/` to become a kanban-style dashboard that organizes tasks into three status columns — TODO, IN PROGRESS, and DONE — so they can see work at a glance by lifecycle stage and move tasks between columns by dragging. The existing tasks table must move to `/tasks` with all of its current features preserved (filter modal, sorting, page-size selector, context menu, theming). Cancelled tasks must disappear from the board entirely rather than occupying a fourth column. Each column loads its own page of tasks independently, and drag-and-drop must work smoothly without adding new frontend dependencies.

## Solution

Convert `/` into a dashboard with three fixed columns — TODO, IN PROGRESS, DONE — each fetching up to 20 tasks of that status in parallel on mount, and loading more per column on vertical scroll via an Intersection Observer. Tasks within a column sort by `updated_on` descending, so a recently moved task surfaces first. Dragging a task card between columns persists the new status through the existing `PUT /api/tasks/{id}` endpoint, with an optimistic move and rollback on error. Cancelling a task sets its status to CANCELLED and removes it from the board after a confirmation dialog. Task cards display only the task name, truncated with CSS ellipsis; hovering the title opens a popover with the full title, description, checklist items, and a status badge in the top-right corner. The tasks table relocates to `/tasks` unchanged. Drag-and-drop is built from scratch at the dashboard module's UI layer with smooth animations and no new dependencies. Styles follow the currently selected theme.

## User Stories

1. As a user, I want the root route `/` to show a dashboard split into three columns — TODO, IN PROGRESS, DONE — so that I can see all my tasks grouped by lifecycle stage at a glance.
2. As a user, I want each dashboard column to show up to 20 tasks by default so that the board remains performant and readable.
3. As a user, I want the dashboard to fetch tasks for all three columns in parallel on mount so that the board loads quickly without waiting for each column sequentially.
4. As a user, I want each column to load the next page of 20 tasks when I scroll to the bottom of that column so that I can see more tasks without leaving the board.
5. As a user, I want each column to use an Intersection Observer to detect when more tasks should be loaded so that pagination happens automatically as I scroll.
6. As a user, I want tasks within each column sorted by their last-updated timestamp in descending order so that the most recently changed tasks appear at the top.
7. As a user, I want to drag a task card from one column to another so that I can change its status visually.
8. As a user, I want dropping a task card on a column to persist the new status to the server so that the change survives a page reload.
9. As a user, I want a dropped task card to appear as the first item in its new column immediately so that the board feels responsive.
10. As a user, I want the dashboard to roll back an optimistic move if the server fails to persist the status change so that the board reflects the true server state.
11. As a user, I want the dashboard to refetch the target column in the background after a drop so that the column reconciles with the server.
12. As a user, I want to drag tasks only between columns and not reorder within a single column so that the interaction model stays simple.
13. As a user, I want cancelled tasks to disappear from the dashboard entirely so that the board only shows active work.
14. As a user, I want cancelling a task to require confirmation so that I do not accidentally remove a task from the board.
15. As a user, I want a task card to show only the task name, truncated with ellipsis when it is too long, so that cards stay compact and scannable.
16. As a user, I want hovering over a task card title to open a popover showing the full title, description, checklist items, and a status badge so that I can see details without opening a separate view.
17. As a user, I want the status badge to appear in the top-right corner of the popover so that the task's current status is immediately visible.
18. As a user, I want to view a task's details through the existing side popup so that I do not need a separate details route.
19. As a user, I want to edit a task through the existing side popup so that I can update its name, description, or checklist items from the board.
20. As a user, I want an empty column to show a "No tasks" placeholder so that I know the column is intentionally empty.
21. As a user, I want the dashboard columns to always appear in the fixed order TODO, IN PROGRESS, DONE so that the board is predictable.
22. As a user, I want the dashboard column order and visibility to not be configurable in this iteration so that scope stays focused.
23. As a user, I want to create a new task from the global `+Create task` header button so that new work defaults to TODO and appears in the TODO column.
24. As a user, I want no "+ Add task" button inside individual column headers so that the board UI stays minimal.
25. As a user, I want the dashboard styles to follow the currently selected theme so that the board matches the rest of the application.
26. As a user, I want the tasks table to move from `/` to `/tasks` so that the root route can be the dashboard.
27. As a user, I want the `/tasks` page to keep all existing table features — pagination, sorting, filtering, page-size selector, context menu, and theming — so that nothing is lost in the move.
28. As a user, I want drag-and-drop animations to be smooth and user-friendly so that moving tasks between columns feels polished.
29. As a user, I want no new drag-and-drop library dependency so that the frontend stays lightweight.
30. As a user, I want drag-and-drop logic to live only in the dashboard module so that it does not affect other parts of the application.

## Implementation Decisions

- **Routing**: Add a client-side router with two routes — `/` renders the dashboard, `/tasks` renders the existing tasks table. The app previously had no router and rendered `TasksTable` directly at the root.
- **Dashboard columns**: Three fixed columns — TODO, IN PROGRESS, DONE — in that static order. No CANCELLED column; cancelled tasks are filtered out of the dashboard query by status.
- **Column data loading**: On mount, fire three parallel requests — `GET /api/tasks?status=TODO`, `GET /api/tasks?status=IN_PROGRESS`, `GET /api/tasks?status=DONE` — each requesting page 1 with size 20. Each column paginates independently.
- **Per-column pagination on scroll**: Use an Intersection Observer at the bottom of each column's task list to trigger loading the next page for that column only.
- **Sort order within column**: Tasks sorted by `updated_on` descending. A task dropped onto a column becomes the first item in that column.
- **Drag-and-drop**: Implemented from scratch in the dashboard module's UI layer with no external library. Includes smooth animations for dragging, dropping, and card movement between columns. Logic is scoped to the dashboard module only.
- **Drag target**: Drag-and-drop works between columns only; same-column reordering is not supported in this iteration.
- **Card content**: Task card shows the task name only, truncated with CSS ellipsis. Hovering the title opens a popover containing the full title, description, checklist items, and a status badge positioned in the top-right corner of the popover.
- **Cancel action**: Setting a task's status to CANCELLED removes it from the board. Requires a confirmation dialog before the API call is made.
- **Optimistic update**: On drop, move the card optimistically to the target column as the first item, then call `PUT /api/tasks/{id}` to persist. Roll back the move on error and refetch the target column in the background to reconcile.
- **View details**: Opens the existing side popup (`TaskPopup`) in view mode, reusing the current component rather than adding a new route.
- **Edit task**: Opens the existing side popup in edit mode, reusing the current component.
- **Create task**: Only the global `+Create task` header button creates tasks. New tasks default to TODO status and appear in the TODO column. No per-column add button.
- **Empty state**: Each column shows a centered "No tasks" placeholder when it contains zero tasks.
- **Backend**: No changes required. The existing `TaskController` already supports `GET /api/tasks?status=&page=&size=` and `PUT /api/tasks/{id}`. Status remains a free-form string per the existing ADR; CANCELLED is just another string value filtered out of dashboard queries.
- **No new database schema changes**: The existing `tasks` table and `status` column are sufficient.
- **Theming**: Dashboard styles follow the currently selected theme; no new theme variants are introduced.
- **Drag-and-drop module boundary**: All drag-and-drop logic and components live in the dashboard module's UI layer only, with no shared drag-and-drop primitives exported to other modules.

## Testing Decisions

- **Test only external behavior, not implementation details.** Tests should verify what the user sees and what the API receives, not internal component state or drag-and-drop mechanics.
- **Frontend seam**: Test at the Redux saga + API client level (the highest existing seam). Mock the axios client and assert that sagas dispatch the correct actions and make the correct API calls for column loading, per-column pagination, drag-and-drop status updates, and cancel. This matches the existing pattern where `tasksSaga` is tested through `apiClient`.
- **Backend seam**: No backend changes are needed, so no new backend tests are required. Existing controller, service, and repository tests already cover the endpoints the dashboard uses.
- **Component tests**: Test dashboard rendering — three columns with correct status labels, task cards with truncated titles, hover popovers, empty column placeholders — through the existing frontend test setup. Do not test private drag-and-drop helpers; test the visible outcome of a drop (card appears in target column).
- **Prior art**: Follow the existing frontend test conventions — unit tests for logic and shared utilities, not for one-off presentational components. Backend tests already exist for `TaskController`, `TaskService`, `TaskRepository`, and the audit aspect, following JUnit 5 + MockMvc patterns.

## Out of Scope

- A CANCELLED column in the dashboard; cancelled tasks simply disappear.
- Same-column reordering of tasks; drag-and-drop is between columns only.
- A "+ Add task" button inside individual column headers; only the global header button creates tasks.
- User-configurable column order or visibility; columns are fixed as TODO, IN PROGRESS, DONE.
- Cancelling without confirmation.
- A new drag-and-drop library dependency; drag-and-drop is built from scratch.
- A separate `/tasks/:id` route for viewing details; view details uses the existing side popup.
- Authentication, users, or assignees; deferred to a later iteration per the existing spec.
- Reports, CSV export, notifications, or bulk actions; all deferred.
- Attachments on tasks; not supported.
- Backend changes; the existing API already supports everything the dashboard needs.

## Further Notes

- The spec is sourced from the dashboard requirements document (`todo/2-tasks-dashboard.txt`). Other requirements documents in the same directory are future iterations and are not in scope.
- The existing iteration-1 spec (`specs/1-tasks-app/spec.md`) remains in force; this spec adds the dashboard feature on top of it.
- Drag-and-drop is the most complex part of this feature. Because it is built from scratch without a library, special attention should be paid to touch/pointer event handling, animation smoothness, and graceful degradation if drag-and-drop cannot be initialized.
- The dashboard reuses existing backend endpoints and DTOs (`TaskDTO`, `TaskListDTO`), which live in the common module per the existing ADR on shared DTOs.
- Nothing has been created or edited beyond this spec file; awaiting review before implementation begins.
