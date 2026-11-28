# 04: Tasks CRUD API

**What to build:** The task domain API end to end. `tasks` table (id PK, name, description, status, created_on, updated_on) and `checklist_items` table (id PK, task_id FK cascade delete, title, is_completed, created_on, updated_on) as separate relational tables (no JSONB). Entities, repositories, DTOs (`TaskDTO` shared; `TaskCreateDTO`/`TaskUpdateDTO` service-specific; `XxxDTO` naming), and a controller with paginated/sortable/filterable list, create, get, update, delete — all auto-audited by the aspect from ticket 03. Jakarta Validation (`@Valid`, `@NotBlank`, `@Size`) rejects bad input.

**Blocked by:** 01 (backend scaffold), 03 (audit aspect)

**Status:** ready-for-agent

- [ ] `tasks` and `checklist_items` Flyway migrations under task-service; cascade delete on task_id FK
- [ ] JPA entities + repositories for Task and ChecklistItem
- [ ] DTOs: shared `TaskDTO`; service-specific `TaskCreateDTO`, `TaskUpdateDTO`; `XxxDTO` naming convention
- [ ] `GET /api/tasks` — paginated, sortable, filterable task list
- [ ] `POST /api/tasks` — create task with checklist items
- [ ] `GET /api/tasks/{id}` — single task
- [ ] `PUT /api/tasks/{id}` — update task
- [ ] `DELETE /api/tasks/{id}` — deletes task and cascades checklist items
- [ ] `@Valid`, `@NotBlank` (name), `@Size` validation returns 400 on blank/invalid input
- [ ] every endpoint call inserts an audit_log row (method, url, payload, status, inserted_on) via the ticket 03 aspect
- [ ] MockMvc tests for controller, service, and repository layers
