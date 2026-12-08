# 05: WebSocket reconnection — exponential backoff, max 10 attempts

**What to build:** The frontend WebSocket saga reconnects with exponential backoff (base 1000ms, max 30000ms, max 10 attempts) after the connection drops, so clients recover automatically. After reconnection, toasts resume from live events only; no historical notifications are replayed as toasts.

**Blocked by:** frontend/01

**Status:** Implemented

- [x] WebSocket saga reconnects with exponential backoff after a connection drop
- [x] Backoff base is 1000ms, capped at 30000ms
- [x] Reconnection stops after 10 failed attempts
- [x] After reconnect, toasts come only from live events; no historical replay
