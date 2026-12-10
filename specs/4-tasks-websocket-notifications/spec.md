## Problem Statement

Users see the same notification toast messages reappear repeatedly in the bottom-right corner every time the page is reloaded. Notifications are correctly stored in the notifications table (no duplicate rows), but there is no WebSocket backend to push them, so the frontend's connection to `ws://localhost:8080/api/notifications/ws` fails. Instead, notifications appear to be surfaced through a non-WebSocket path on page load, causing duplicate toasts. Each notification should be pushed to connected WebSocket clients exactly once, at creation time, and never re-sent on page reload or reconnection. Missed notifications remain visible on the `/notifications` page via the REST API.

## Solution

A new `websocket-service` consumes `NotificationEvent` messages from the `notifications` Kafka topic under its own consumer group and pushes each notification to all connected WebSocket clients exactly once, at creation time. When a client connects or reconnects (including after a page reload), no historical notifications are replayed — only notifications produced after the connection is established are pushed. The `notification-service` continues to consume the same Kafka topic under its own group and persist rows to the database unchanged. The API gateway routes `/api/notifications/ws` to the `websocket-service`. The frontend is fixed so that toasts appear only from WebSocket messages, not from page-load API fetches, and the existing WebSocket reconnection mechanism handles client-side reconnects.

## User Stories

1. As a user, I want a notification toast to appear in the bottom-right corner when a task is created, so that I am immediately aware of new tasks.
2. As a user, I want a notification toast to appear in the bottom-right corner when a task is updated, so that I am immediately aware of task changes.
3. As a user, I want a notification toast to appear in the bottom-right corner when a task is deleted, so that I am immediately aware of task removals.
4. As a user, I want each notification toast to be pushed via WebSocket exactly once, so that I do not see the same toast repeatedly.
5. As a user, I want no notification toast to reappear after I reload the page, so that I am not shown the same notification multiple times.
6. As a user, I want no notification toast to reappear after my WebSocket connection drops and reconnects, so that the board reflects only new events since reconnection.
7. As a user, I want multiple notifications for the same task (for example, several "updated" events) to each appear as separate toasts, because they are distinct events with distinct notification IDs.
8. As a user, I want the `/notifications` page to list all notifications ordered by insertion newest first, so that I can review my notification history even if I missed a toast.
9. As a user, I want the `/notifications` page to be paginated with a default page size of 20, so that long lists remain performant and readable.
10. As a user, I want to choose a page size of 10, 20, 50, 100, or 200 on the `/notifications` page, so that I can control how many notifications appear per page.
11. As a user, I want read and unread notifications to be visually distinguishable in the `/notifications` list, so that I can tell which ones I have already seen.
12. As a user, I want to toggle the read/unread state of an individual notification on the `/notifications` page, so that I can correct the state manually.
13. As a user, I want to toggle the read/unread state of multiple notifications in bulk on the `/notifications` page, so that I can update many at once.
14. As a user, I want to delete notifications individually or in bulk on the `/notifications` page, so that I can remove notifications I no longer need.
15. As a user, I want filter actions above the `/notifications` list to show only Read or only Unread notifications, so that I can focus on one group.
16. As a user, I want multiselection on the `/notifications` list so that I can apply Read/Unread/Delete actions to selected items in bulk.
17. As a user, I want the unread counter on the bell button to update in real time when a new notification arrives via WebSocket, so that it stays accurate without a page refresh.
18. As a user, I want the bell button counter to cap at "10+", so that the counter does not grow unbounded with many notifications.
19. As a user, I want clicking the bell button to redirect me to the `/notifications` page, so that I can review missed notifications.
20. As a user, I want toast cards to be 400 × 80 pixels with rounded corners, so that they have a consistent, compact appearance.
21. As a user, I want a maximum of 5 toast cards stacked at once, ordered by insertion with newest on top, so that the stack does not overwhelm the screen.
22. As a user, I want each toast card to auto-close after 2 seconds, so that transient notifications do not linger indefinitely.
23. As a user, I want hovering over any toast card to suspend auto-close for all cards in the stack, so that I can read notifications without them disappearing.
24. As a user, I want an X button in the top-right corner of each toast card, so that I can dismiss a notification manually.
25. As a developer, I want `task-service` to publish `task.created`, `task.updated`, and `task.deleted` events to the `notifications` Kafka topic on task CUD via a controller-unaware AOP aspect, so that notification consumers can react to task changes.
26. As a developer, I want the Kafka event renamed from `TaskNotificationEvent` to `NotificationEvent`, so that the event is entity-agnostic and can support future entity types (such as users) beyond tasks.
27. As a developer, I want `notification-service` to consume `NotificationEvent` from the `notifications` topic under consumer group `notification-service` and persist each event as a `Notification` row, so that notifications are durably stored and queryable.
28. As a developer, I want `websocket-service` to consume `NotificationEvent` from the `notifications` topic under consumer group `websocket-service` with `auto-offset-reset: latest`, so that it only handles live events while running and does not replay historical notifications.
29. As a developer, I want `websocket-service` to maintain in-memory WebSocket client sessions and push each new notification to all connected clients exactly once at creation time, so that toasts appear in real time without duplicates.
30. As a developer, I want the API gateway to route `/api/notifications/ws` to `websocket-service` on port 8083, so that the frontend can connect through the gateway on port 8080.
31. As a developer, I want no schema changes to the `notifications` table (no `delivered` or `sent` column), so that notifications that are missed remain visible on the `/notifications` page without delivery-tracking complexity.
32. As a developer, I want no changes to the `notification-service` Kafka consumer configuration, so that existing consumption behavior and committed offsets are preserved.
33. As a developer, I want the frontend `NotificationsWebSocketListener` to dispatch `addNotification` only for WebSocket messages, so that toasts are created exclusively from the WebSocket path.
34. As a developer, I want the frontend to avoid showing toasts from page-load REST API fetches of unread notifications, so that repeated toasts on reload are eliminated.
35. As a developer, I want the frontend WebSocket reconnection mechanism (exponential backoff, max 10 attempts) to continue functioning, so that clients recover from connection drops automatically.
36. As a developer, I want `websocket-service` to have no database dependency, so that it remains a lightweight stateless push service holding sessions in memory.
37. As a developer, I want `websocket-service` to not perform historical backlog replay on connect or reconnect, so that missed notifications are not re-sent as toasts (they remain in the `/notifications` archive).

## Implementation Decisions

- **New service**: `websocket-service` — a lightweight Spring Boot application with no database dependency. It consumes `NotificationEvent` from Kafka and maintains WebSocket sessions in memory.
- **Consumer groups**: Two independent consumer groups on the `notifications` topic — `notification-service` (persists rows to DB) and `websocket-service` (pushes to WebSocket clients). Each tracks its own committed offset independently.
- **Kafka event rename**: `TaskNotificationEvent` renamed to `NotificationEvent` to reflect entity-agnostic semantics (task today, users later). Fields remain: entityType, entityId, title, message, url.
- **`websocket-service` Kafka config**: `auto-offset-reset: latest`, consumer group `websocket-service`. Only live events produced while the service is running are consumed; nothing is replayed from before the service started.
- **WebSocket push semantics**: Each `NotificationEvent` consumed by `websocket-service` is broadcast to all connected WebSocket sessions exactly once at creation time. On connect/reconnect, no historical messages are sent.
- **API gateway**: New route on `apigateway` — predicate `/api/notifications/ws` → `websocket-service` on port 8083. WebSocket traffic routed through the gateway on port 8080.
- **No schema changes**: The `notifications` table remains unchanged (id, entity_type, entity_id, is_read, inserted_on, updated_on, title, message, url). No `delivered` or `sent` column is added.
- **`notification-service` unchanged**: Its Kafka consumer (`group-id: notification-service`, `auto-offset-reset: earliest`) continues consuming and persisting rows. No configuration changes.
- **No changes to `task-service` publishing**: The existing AOP aspect continues publishing `task.created`/`task.updated`/`task.deleted` to the `notifications` topic, using the renamed `NotificationEvent`.
- **Frontend toast source**: Toasts are created only from WebSocket messages via `NotificationsWebSocketListener` dispatching `addNotification`. Page-load REST API fetches must not create toasts.
- **Frontend dedup safety net**: `addNotification` continues to dedupe by notification ID within a Redux session as a safety net, but the backend guarantee of exactly-once push makes duplicates unlikely.
- **Frontend reconnection**: Existing WebSocket saga reconnection (exponential backoff, base 1000ms, max 30000ms, 10 attempts) is unchanged and handles client-side reconnects.

## Testing Decisions

- **Good test**: Test only external behavior, not implementation details. Assert what the user sees (toast appears, counter increments, list filters correctly) and what the API receives, not internal component state or Kafka mechanics.
- **Backend seams**:
  - `notification-service`: REST controller via MockMvc — existing seam. Tests `GET /notifications`, `PATCH /notifications/{id}/read`, bulk read/unread/delete. Kafka consumer tested through controller behavior (event consumed → row persisted), with Kafka mocked at the controller seam.
  - `task-service`: Controller AOP aspect via MockMvc — existing seam. Tests that task CUD publishes to the `notifications` topic, with the Kafka producer mocked.
  - `websocket-service`: New service. Kafka consumer seam tested with in-memory mocked WebSocket sessions — verify that consuming a `NotificationEvent` pushes to all sessions exactly once, and that on connect nothing historical is sent. WebSocket handler seam tested independently.
- **Frontend seams**:
  - WebSocket saga via mocked `WebSocket` — existing seam (`websocketSaga.test.ts`). Tests connection URL, reconnection with backoff, error handling.
  - Notifications slice via reducer tests — existing seam (`notifications.test.ts`). Tests `addNotification` dedupes by ID, `unreadCount` increments/decrements, markAsRead/markAsUnread/bulk/delete.
  - `NotificationsWebSocketListener` via React Testing Library — existing seam. Tests it dispatches `addNotification` on WebSocket message.
  - Frontend toast-on-reload fix — identify the component/path that triggers toasts from page-load REST API fetch and suppress it at the component level.
- **Prior art**: Backend `AuditLoggingAspect` + controller tests pattern; frontend existing Jest/React Testing Library conventions from websocket and notifications modules.

## Out of Scope

- Push notifications, email notifications, desktop notifications, or any `notification-delivery-service` / `webhook-service` (deferred).
- Browser Desktop Notification API — in-app toast cards are used instead.
- Authentication, users, or assignees — global notifications only; migration to first account deferred.
- Per-user notification preferences or settings page.
- Deep-linking `url` field consumption beyond storing it.
- `delivered`/`sent` tracking on the `Notification` entity — intentionally omitted; missed notifications are archived in `/notifications`.
- Historical backlog replay on WebSocket connect/reconnect — intentionally omitted; only live events are pushed.
- Changes to `notification-service` Kafka consumer config or schema.
- Frontend E2E tests beyond the existing component/saga test conventions.

## Further Notes

- The spec is sourced from GitHub issue #18 and the accompanying grilling session that settled the architecture (two consumer groups, `auto-offset-reset: latest`, no delivered flag, `websocket-service` on port 8083 via gateway).
- `notification-service` persists rows regardless of whether `websocket-service` is up. Notifications created while `websocket-service` is down are never pushed to WebSocket but remain visible on `/notifications`.
- If `websocket-service` restarts, connected clients drop and reconnect; notifications produced during the downtime are not replayed (they are archived in `/notifications`).
- The frontend toast-on-reload bug requires investigation to identify the non-WebSocket path that triggers toasts on page load, then suppress it so toasts come only from WebSocket messages.
- Nothing has been created or edited beyond this spec file; awaiting review before implementation begins.
