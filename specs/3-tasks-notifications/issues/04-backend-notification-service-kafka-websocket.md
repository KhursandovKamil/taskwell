# 04: Backend - notification-service Kafka consumer & WebSocket

**What to build:** `notification-service` consumes Kafka `notifications` topic messages, persists them to `notifications_db`, and pushes new notifications to connected frontend clients via WebSocket (through the API gateway). WebSocket endpoint broadcasts new notifications so toasts and the bell counter update in real time.

**Blocked by:** 01, 02

**Status:** ready-for-agent

- [ ] Kafka consumer reads from `notifications` topic and persists rows
- [ ] WebSocket endpoint configured for frontend push
- [ ] API gateway route added for WebSocket traffic to `notification-service`
- [ ] New notification received via Kafka → persisted → pushed via WebSocket (end-to-end)
