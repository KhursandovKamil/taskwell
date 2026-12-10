## Problem Statement

Users have no way to be notified when tasks are created, updated, or deleted. When an event occurs there is no in-app feedback, no persistent record of the event, and no way to review missed notifications later. The user must actively poll or remember what changed. There is no bell indicator, no unread counter, and no `/notifications` page to review history.

## Solution

A notifications feature that surfaces in-app toast cards in the bottom-right corner when task events occur (created/updated/deleted), with theme-aware styling and auto-close behavior, plus a dedicated `/notifications` page with a paginated list of all notifications, read/unread state management, filtering, and bulk actions. Backend events flow from `task-service` through Kafka to `notification-service`, which persists them and pushes updates to the frontend via WebSocket through the API gateway.

## User Stories

1. As a user, I want to see a toast card in the bottom-right corner when a task is created, so that I am immediately aware of new tasks.
2. As a user, I want to see a toast card in the bottom-right corner when a task is updated, so that I am immediately aware of task changes.
3. As a user, I want to see a toast card in the bottom-right corner when a task is deleted, so that I am immediately aware of task removals.
4. As a user, I want new-task toast cards to be green, so that I can distinguish creations at a glance.
5. As a user, I want update toast cards to be orange, so that I can distinguish updates at a glance.
6. As a user, I want delete toast cards to be red, so that I can distinguish deletions at a glance.
7. As a user, I want info toast cards to be blue (for future info notifications such as CSV download), so that future notification types have their own visual identity.
8. As a user, I want toast cards to follow the selected application theme, so that they look consistent with the rest of the UI.
9. As a user, I want toast cards to be 400 × 80 pixels with rounded corners, so that they have a consistent, compact appearance.
10. As a user, I want a maximum of 5 toast cards stacked at once, ordered by insertion with newest on top, so that the stack does not overwhelm the screen.
11. As a user, I want a new toast card to be added to the top of the stack when fewer than 5 are displayed, so that the most recent event is most visible.
12. As a user, I want each toast card to auto-close after 2 seconds, so that transient notifications do not linger indefinitely.
13. As a user, I want each toast card's 2-second timer to start when the card is inserted, so that cards close independently.
14. As a user, I want hovering over any toast card to suspend auto-close for all cards in the stack, so that I can read notifications without them disappearing.
15. As a user, I want auto-close to resume on mouse leave, so that suspended timers continue after I move away.
16. As a user, I want an X button in the top-right corner of each toast card, so that I can dismiss a notification manually.
17. As a user, I want toast show/hide to be animated, so that appearance and dismissal feel polished rather than abrupt.
18. As a user, I want closing a toast card (by X or auto-close) to mark it as read, so that dismissed notifications are not treated as unread later.
19. As a user, I want a bell button in the top-right corner near the Create task button, so that I can see at a glance whether I have unread notifications.
20. As a user, I want the bell button to show a counter when there is at least one unread notification, so that I know how many I have missed.
21. As a user, I want the unread counter to cap at "10+", so that the counter does not grow unbounded with many notifications.
22. As a user, I want clicking the bell button to redirect me to the `/notifications` page, so that I can review missed notifications.
23. As a user, I want the unread counter to update in real time when a new notification arrives, so that it stays accurate without a page refresh.
24. As a user, I want a `/notifications` page listing all notifications ordered by insertion (newest first), so that I can review my notification history.
25. As a user, I want the notifications list to be paginated with a default page size of 20, so that long lists remain performant and readable.
26. As a user, I want to choose a page size of 10, 20, 50, 100, or 200, so that I can control how many notifications appear per page.
27. As a user, I want the pagination defaults and options to be shared constants reused by the tasks and notifications modules, so that page sizing is consistent across the application.
28. As a user, I want the notifications list to reuse the same notification card component used for toasts, so that the visual style is consistent between toasts and the list.
29. As a user, I want read and unread notifications to be visually distinguishable in the list, so that I can tell which ones I have already seen.
30. As a user, I want to toggle the read/unread state of an individual notification on the `/notifications` page, so that I can correct the state manually.
31. As a user, I want to toggle the read/unread state of multiple notifications in bulk on the `/notifications` page, so that I can update many at once.
32. As a user, I want to delete notifications individually or in bulk on the `/notifications` page, so that I can remove notifications I no longer need.
33. As a user, I want filter actions above the list to show only Read or only Unread notifications, so that I can focus on one group.
34. As a user, I want multiselection on the notifications list so that I can apply Read/Unread/Delete actions to the selected items in bulk, so that I can manage many notifications efficiently.
35. As a user, I want a displayed notification to never reappear as a toast after the page is reloaded, so that I am not shown the same notification repeatedly.
36. As a user, I want toggling a notification to unread on the `/notifications` page to be a status and style change only, not to make it reappear as a toast in the bottom-right corner, so that the list and toast stack are independent.
37. As a developer, I want `task-service` to publish `task.created`, `task.updated`, and `task.deleted` events to a Kafka notifications topic on task CUD, so that notification consumers can react to task changes.
38. As a developer, I want event publishing in `task-service` to happen via a controller-unaware AOP aspect (mirroring the existing audit-logging aspect), so that no per-endpoint code is needed and new endpoints are covered automatically.
39. As a developer, I want `notification-service` to consume Kafka notification messages, persist them to its own database, and expose them via REST, so that notifications are durably stored and queryable.
40. As a developer, I want `notification-service` to push new notifications to the frontend via WebSocket through the API gateway, so that toasts and the bell counter update in real time.
41. As a developer, I want the frontend to connect to WebSocket via a separate environment variable (e.g. `WS_BASE_URL` pointing at the gateway), so that WebSocket traffic is distinct from REST traffic.
42. As a developer, I want no push-notification or email services for this iteration, so that scope stays limited to in-app notifications.
43. As a developer, I want notifications to be global (no user scoping) for this iteration, so that the feature works without authentication, with a future path to migrate existing notifications to the first created account.
44. As a developer, I want pagination constants (default page size 20; options 10, 20, 50, 100, 200) to live in a shared location reused by tasks and notifications modules, so that they are defined once and consumed everywhere.

## Implementation Decisions

- **Backend modules**: A new `notification-service` Spring Boot application owns `notifications_db`, a REST API for notifications, WebSocket pushes to the frontend, and a Kafka consumer for the notifications topic. `task-service` publishes task CUD events to Kafka via a controller-unaware AOP aspect (modeled on the existing `AuditLoggingAspect`), intercepting `create`/`update`/`delete` controller methods and emitting `task.created`/`task.updated`/`task.deleted` to the `notifications` topic.
- **Kafka broker**: Added to Docker Compose (none exists today); `task-service` and `notification-service` depend on it.
- **Frontend transport**: WebSocket through the `apigateway` (a new route is added), configured via a separate environment variable (e.g. `WS_BASE_URL` pointing at the gateway on port 8080). No polling, no server-sent events.
- **Webhook / push / email**: Out of scope for this iteration. No `webhook-service`, no `notification-delivery-service`, no push, no email.
- **Notification DB schema**: `id`, `entity_type` (`task`, `user`, … for future entities), `entity_id`, `is_read`, `inserted_on`, `updated_on`, `title`, `message` (optional), `url` (optional). One PostgreSQL database owned by `notification-service`; Flyway versioned migration.
- **Read/unread semantics**: New notifications are created unread. Closing a toast (X button or auto-close) marks the notification as read. Read/unread state lives in the DB and is shared between the toast stack and the `/notifications` list. Toggling read/unread on the list is a status/style change only — it never causes a notification to reappear as a toast.
- **REST API contracts**: `GET /notifications` (paginated, optional read/unread filter), `PATCH /notifications/{id}/read` (mark single as read), `PATCH /notifications/bulk/read` (accepts list of IDs), `PATCH /notifications/bulk/unread` (accepts list of IDs), `PATCH /notifications/bulk/delete` (accepts list of IDs).
- **Pagination**: default page size 20; options 10, 20, 50, 100, 200. Shared constants defined once and reused by tasks and notifications modules (and any future module).
- **Displayed-once semantics**: A notification shown as a toast is marked delivered/read and never re-toasts, even after a page reload. It remains visible in the `/notifications` history list.
- **Toast component**: In-app cards in the bottom-right corner, max 5 stacked newest-on-top, 400 × 80 px rounded corners, colors green/orange/red/blue by event type, theme-aware styling, animated show/hide, X button top-right, per-card 2-second auto-close timer starting at insert, hover suspends all timers, resume on mouse leave.
- **Bell button**: Top-right near the Create task button; shows an unread counter (capped at "10+" via a frontend constant); click navigates to `/notifications`; counter updates in real time via WebSocket.
- **`/notifications` page**: Reuses the toast notification card component for list items, ordered `inserted_on desc`, paginated (default 20, options 10/20/50/100/200), filter Read/Unread above the list, multiselect checkboxes with bulk Read/Unread/Delete actions.
- **Frontend module structure**: `notifications` module under `src/modules/` with `_types`, `_api`, `_slices`, `_sagas`, `_ui`, `_consts` subdirectories, following the existing module convention (dashboard, tasks, themes).
- **Shared consts**: Pagination defaults and options live in a shared `consts` location consumed by both tasks and notifications modules.
- **User scoping**: Global notifications for this iteration (no users, no auth). Future migration path: existing notifications migrate to the first created account when accounts are introduced.
- **Scopes not touched**: `task-service` existing endpoints are unchanged except for the new AOP aspect emitting Kafka events; no existing DTOs or controllers are modified in a breaking way.

## Testing Decisions

- Test only external behavior, not implementation details (e.g. assert that a toast appears / counter increments / list filters correctly, not that a specific saga effect or Redux action was dispatched).
- **Testing seams (highest possible)**: 
  - Backend: REST controller layer via MockMvc / integration tests against `notification-service` and `task-service` endpoints. The existing `AuditLoggingAspect` pattern is the model; the new notification aspect is tested through controller behavior (events emitted to Kafka, DB rows persisted, HTTP responses correct). External collaborators (Kafka broker, WebSocket) are mocked at the controller seam.
  - Frontend: React component layer via React Testing Library for toasts, bell button, `/notifications` page, filters, and bulk actions; Redux store/saga tests for notification state logic. The API client (`apiClient`) and WebSocket connection are mocked at the component/store boundary.
  - Existing seams are preferred: reuse the task-service controller/service/repository test pattern and the frontend saga/component test conventions already established in the tasks and themes modules.
- Modules tested: `notification-service` (controllers + Kafka consumer + repository), `task-service` (controller aspect emits events), frontend `notifications` module (components, slices, sagas), plus integration that a task CUD in `task-service` results in a notification row and a WebSocket push.
- Prior art: backend `AuditLoggingAspect` + controller tests; frontend tasks module sagas/slices and existing Jest/React Testing Library conventions.

## Out of Scope

- Push notifications, email notifications, and any `notification-delivery-service` or `webhook-service` (deferred to a later iteration).
- Browser Desktop Notification API (the described card UI cannot be rendered by OS-level notifications; in-app toast cards are used instead).
- Authentication, users, assignees (global notifications only; migration to first account deferred).
- Attachments, CSV export, reports, kanban dashboard (unrelated features, deferred).
- Per-user notification preferences or notification settings page.
- Deep-linking `url` field consumption beyond storing it (clicking a notification URL is not specified for this iteration).

## Further Notes

- The spec is synthesized from `todo/6-tasks-notifications.txt` and the accompanying design review (grilling) that settled desktop vs in-app notifications, single vs multiple consumers, transport choice, schema, endpoints, toast lifecycle, read/unread semantics, and pagination constants.
- Nothing has been created or edited beyond this spec file; awaiting review before implementation begins.
- The `ready-for-agent` triage label applies once this spec is published to the issue tracker.