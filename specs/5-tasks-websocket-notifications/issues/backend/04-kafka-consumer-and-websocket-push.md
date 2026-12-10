# 04: Kafka consumer and WebSocket push in websocket-service (exactly-once, no replay)

**What to build:** websocket-service consumes NotificationEvent from the notifications topic under consumer group websocket-service with auto-offset-reset: latest, so it only handles live events while running. It maintains in-memory WebSocket client sessions and pushes each new notification to all connected clients exactly once at creation time. On connect or reconnect, no historical notifications are sent. Includes consumer seam test (a consumed NotificationEvent pushes to all mocked sessions exactly once) and WebSocket handler test (nothing historical is sent on connect).

**Blocked by:** 03

**Status:** Implemented

- [x] Configure Kafka consumer group websocket-service with auto-offset-reset: latest on the notifications topic
- [x] Implement a WebSocket handler that maintains in-memory client sessions
- [x] On each consumed NotificationEvent, broadcast to all connected sessions exactly once at creation time
- [x] On connect or reconnect, send no historical notifications
- [x] Add a consumer seam test: consuming a NotificationEvent pushes to all mocked WebSocket sessions exactly once
- [x] Add a WebSocket handler test: on connect nothing historical is sent
- [x] Verify websocket-service remains stateless with sessions held in memory only
