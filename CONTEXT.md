# Taskwell — Project Context

## What it is

Taskwell is a task management SPA: React + TypeScript frontend (turborepo monorepo, Redux Toolkit + Saga, Tailwind), Java/Spring Boot backend (multi-module Maven), PostgreSQL per service, Kafka for eventing, Redis for ephemeral job artifacts, Docker Compose for local dev.

## Current state (implemented)

| Component | Status |
|-----------|--------|
| `task-service` | Tasks CRUD, checklist items, audit log aspect, Kafka task event publishing (created/updated/deleted) |
| `notification-service` | Notification CRUD, read/unread, bulk actions, Kafka consumer, REST API |
| `websocket-service` | WebSocket push of notifications via Kafka, no DB, no replay |
| `apigateway` | Spring Cloud Gateway, routes to services, CORS at gateway only |
| Frontend `@app` | Dashboard (`/`), tasks table (`/tasks`), notifications page (`/notifications`), theming (7 themes), WebSocket toasts |
| Frontend `@ui` | Design system: Button, Icon, Form, Table, Dropdown, Modal, SidePopup, ContextMenu, DatePicker, Badge, Header, PageLayout, TextArea, InputText |

## What is planned (not implemented)

- `auth-service` + `user-service` (spec'd in `specs/2-auth-user-services/`): JWT RS256 auth, email verification, refresh tokens, roles (OWNER/ADMIN/USER), account scoping
- `account_id` / `assignee_id` on `Task`: deferred until auth services exist
- CSV export job queue: spec'd (`specs/4-tasks-export-csv/`), not yet implemented in code
- Kanban dashboard, reports, bulk actions: spec'd, partially implemented (dashboard is done)

## Domain decisions (see GLOSSARY.md and docs/adr/)

- **GLOSSARY.md**: Account, User, Role, Task, Checklist item, Status (TODO/IN PROGRESS/DONE only), Filter, Page (10/20/50/100/200), Theme, Audit log, Authentication, Access token, Refresh token, Email verification, Soft delete, Notification
- **ADR 0001**: Task status is free-form VARCHAR(50), canonical values TODO/IN PROGRESS/DONE
- **ADR 0002**: Shared DTOs in `common/` module
- **ADR 0003**: RS256 for JWT signing
- **ADR 0004**: Single `users` table with `parent_id` for accounts and users
- **ADR 0005**: Refresh token rotation with reuse detection
- **ADR 0006**: WebSocket no-replay architecture (auto-offset-reset: latest, no DB)
- **ADR 0007**: Notifications global now, account-scoped later
- **ADR 0008**: CSV export job queue (Kafka + Redis)
- **ADR 0009**: Dashboard at `/`, tasks table moved to `/tasks`
- **ADR 0010**: Task deletion — domain model says soft delete, code currently hard-deletes (open contradiction)

## Known contradictions (tracked in ADRs)

- ADR 0010: `GLOSSARY.md` says tasks are soft-deleted; `TaskService.delete()` hard-deletes; dashboard "Delete" sets `status = CANCELLED` (invalid). Resolving this is tracked by spec `specs/6-tasks-cancelled-status-removal/` (frontend CANCELLED removal) plus a future backend soft-delete alignment.

## Ports

| Port | Service |
|------|---------|
| 3000 | frontend |
| 8080 | apigateway |
| 8081 | auth-service (planned) |
| 8082 | user-service (planned) |
| 8083 | task-service |
| 8084 | notification-service |
| 8085 | websocket-service |
