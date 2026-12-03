# 05: API gateway route /api/notifications/ws → websocket-service:8083

**What to build:** Spring Cloud Gateway on apigateway (port 8080) gains a route predicate /api/notifications/ws forwarding to websocket-service on port 8083, so the frontend can connect through the gateway. Verified end-to-end: a task CUD publishes to Kafka, websocket-service pushes to connected clients, and the browser receives the toast via ws://localhost:8080/api/notifications/ws.

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] Add a Spring Cloud Gateway route /api/notifications/ws → ws://localhost:8083 on apigateway
- [ ] Verify WebSocket traffic routes through the gateway on port 8080
- [ ] Verify end-to-end: task CUD → Kafka → websocket-service → browser toast via the gateway
