# 01: WebSocket toast source — addNotification only from WebSocket messages

**What to build:** Toasts are created exclusively from WebSocket messages. NotificationsWebSocketListener dispatches addNotification only for WebSocket messages carrying a numeric id, and page-load REST API fetches do not create toasts. addNotification dedupes by notification ID within a Redux session as a safety net. Toasts appear for task created/updated/deleted events; multiple events for the same task each produce a separate toast.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] NotificationsWebSocketListener dispatches addNotification only for WebSocket messages with a numeric id
- [ ] Page-load REST API fetches of unread notifications do not create toasts
- [ ] addNotification dedupes by notification ID as a safety net
- [ ] Task created/updated/deleted events each produce a toast
- [ ] Multiple events for the same task each produce a separate toast (distinct notification IDs)
