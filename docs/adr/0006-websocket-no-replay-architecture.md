# WebSocket no-replay architecture

`websocket-service` consumes `NotificationEvent` from the `notifications` Kafka topic with `auto-offset-reset: latest`, maintains WebSocket sessions in memory, has no database dependency, and does not replay historical notifications on connect or reconnect. Each notification is pushed to all connected WebSocket clients exactly once, at creation time.

We chose this over persisting delivery state and replaying missed notifications on reconnect because it keeps `websocket-service` lightweight and stateless — no database, no delivery-tracking schema (`delivered`/`sent` column), no backlog to manage. The trade-off is that notifications produced while `websocket-service` is down are never pushed via WebSocket; they remain visible only on the `/notifications` page via REST. This is hard to reverse because clients depend on the exactly-once, no-replay behavior, and surprising because a reader would reasonably expect a reconnect to surface missed events.

## Considered options

- **WebSocket service with delivery persistence and replay on reconnect**: guarantees no missed notifications, but requires a database, a delivery-tracking schema, backlog management, and offset coordination between persistence and push.
- **WebSocket service with no replay (chosen)**: simplest, stateless, no database; missed notifications are archived on `/notifications` instead of re-sent as toasts.

## Consequences

- Clients never see duplicate toasts from page reloads or WebSocket reconnections.
- Notifications created while `websocket-service` is down are never pushed via WebSocket; they remain on `/notifications`.
- No `delivered` or `sent` column is needed on the `notifications` table.
- `notification-service` continues consuming under its own group and persists rows regardless of whether `websocket-service` is up.
