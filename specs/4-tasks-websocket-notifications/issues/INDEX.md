# 4-tasks-websocket-notifications — ticket index

Tickets are organized across the `backend/` and `frontend/` directories, one file per ticket, numbered from `01` in dependency order within each scope (blockers first). Execution order follows the blocking edges: any ticket whose blockers are all done can start (the frontier). Backend and frontend scopes are independent — no frontend ticket is blocked by a backend ticket.

| Ticket number | Scope | Ticket | Blocked by |
|---|---|---|---|
| 01 | backend | ./backend/01-rename-kafka-event-to-notificationevent.md | None |
| 02 | backend | ./backend/02-consume-notificationevent-in-notification-service.md | 01 |
| 03 | backend | ./backend/03-scaffold-websocket-service.md | 01 |
| 04 | backend | ./backend/04-kafka-consumer-and-websocket-push.md | 03 |
| 05 | backend | ./backend/05-api-gateway-websocket-route.md | 04 |
| 01 | frontend | ./frontend/01-websocket-toast-source.md | None |
| 02 | frontend | ./frontend/02-toast-stack-ui.md | None |
| 03 | frontend | ./frontend/03-bell-button-unread-counter.md | 01 |
| 04 | frontend | ./frontend/04-notifications-list-page.md | None |
| 05 | frontend | ./frontend/05-websocket-reconnection.md | 01 |

## Execution notes

- **Backend frontier (start immediately):** 01. After 01 lands, 02 and 03 unlock; after 03, 04; after 04, 05.
- **Frontend frontier (start immediately):** 01, 02, 04. After frontend 01 lands, 03 and 05 unlock.
- Backend and frontend can be worked in parallel; each solved ticket gets its own commit.
