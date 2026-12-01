# Tasks Export CSV — ticket index

Tickets are organized across `backend/` and `frontend/` directories. Within each scope, tickets are numbered from `01` in dependency order (blockers first). "Blocked by" lists comma-separated ticket numbers, or "None" if the ticket can start immediately.

| Ticket number | Scope | Ticket | Blocked by |
|---|---|---|---|
| 01 | backend | ./backend/01-job-queue-infrastructure.md | None |
| 02 | backend | ./backend/02-reusable-job-queue-csv-api.md | 01 |
| 01 | frontend | ./frontend/01-design-system-spinner.md | None |
| 02 | frontend | ./frontend/02-reusable-queue-module.md | None |
| 03 | frontend | ./frontend/03-tasks-table-export-dropdown.md | 01, 02 |

**Execution order:** Work the frontier — any ticket whose blockers are all done. `backend 01`, `frontend 01`, and `frontend 02` can start immediately; `backend 02` is gated on `backend 01`; `frontend 03` is gated on `frontend 01` and `frontend 02`. Live end-to-end verification of the export flow requires `backend 02` to be complete (the frontend tickets run against the mocked API contract in isolation).
