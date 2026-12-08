# 07: websocket-service verifies JWT on WebSocket connections and pushes only to the authenticated caller's account

**What to build:** `websocket-service` adds the same per-service JWT verification stack. Every WebSocket connection requires a valid JWT at handshake; unauthenticated connections are rejected. Push notifications are delivered only to the authenticated caller's account, so cross-account push is impossible.

**Blocked by:** 05

**Status:** ready-for-agent

- [ ] `websocket-service` adds per-service JWT verification mirroring `user-service`
- [ ] WebSocket connections without a valid JWT are rejected at handshake
- [ ] Push notifications are delivered only to the authenticated caller's `account_id`
- [ ] No cross-account push is possible
- [ ] Handler + config tests cover unauthenticated rejection, authenticated delivery to the caller's account, and tampered/expired rejection
