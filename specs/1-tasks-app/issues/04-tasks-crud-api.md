# 04: Tasks CRUD API

**What to build:** The task domain API end to end under `backend/task-service/`. `tasks` table (id PK, name, description, status, inserted_on, updated_on) and `checklist_items` table (id PK, task_id FK cascade delete, title, is_completed, inserted_on, updated_on) as separate relational tables (no JSONB). Entities, repositories, DTOs (`TaskDTO` shared in `backend/common/`; `TaskCreateDTO`/`TaskUpdateDTO` service-specific in `backend/task-service/`; `XxxDTO` naming), and a controller with paginated/sortable/filterable list, create, get, update, delete — all auto-audited by the aspect from ticket 03. Jakarta Validation (`@Valid`, `@NotBlank`, `@Size`) rejects bad input.

**Blocked by:** 01 (backend scaffold), 03 (audit aspect)

**Status:** Implemented

- [x] `tasks` and `checklist_items` Flyway migrations under `backend/task-service/src/main/resources/db/migration/`; cascade delete on task_id FK
- [x] JPA entities + repositories for Task and ChecklistItem in `backend/task-service/`
- [x] DTOs: shared `TaskDTO` in `backend/common/`; service-specific `TaskCreateDTO`, `TaskUpdateDTO` in `backend/task-service/`; `XxxDTO` naming convention
- [x] `GET /api/tasks` — paginated, sortable, filterable task list (`backend/task-service/` controller)
- [x] `POST /api/tasks` — create task with checklist items
- [x] `GET /api/tasks/{id}` — single task
- [x] `PUT /api/tasks/{id}` — update task
- [x] `DELETE /api/tasks/{id}` — deletes task and cascades checklist items
- [x] `@Valid`, `@NotBlank` (name), `@Size` validation returns 400 on blank/invalid input
- [x] every endpoint call inserts an audit_log row (method, url, payload, status, inserted_on) via the ticket 03 aspect
- [x] MockMvc tests for controller, service, and repository layers in `backend/task-service/`
