# Task Service

Task CRUD service, Spring Boot + JPA + PostgreSQL. Owns `tasks_db`. Verifies JWTs with the shared public key. Publishes `NotificationCreateDTO` messages to the Kafka topic `new_notifications` on `task.created` / `task.updated` / `task.deleted`, consumed by notification-service.

## Build & run

```bash
# From the backend root
mvn -P task-service
```

The profile builds `common` + `task-service` and runs the app on **port 8083**.

## Configuration

`src/main/resources/application.yaml`:

- Datasource: `jdbc:postgresql://localhost:5432/tasks_db`
- Kafka producer: `localhost:9092`, topic `new_notifications`
- JWT public key: `classpath:keys/jwt-public.pem` (generate with `./backend/tools/generate-keys.sh`)
- `userservice.url`: `http://localhost:8082`

## Local database

```bash
createdb tasks_db
psql -U postgres -c "CREATE USER taskwell WITH PASSWORD 'taskwell';"
psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE tasks_db TO taskwell;"
```

## Database schema (Flyway)

`src/main/resources/db/migration/`:

| Migration | Description |
|-----------|-------------|
| `V1__create_tasks_table.sql` | `tasks` table (`id`, `name`, `description`, `status`, `inserted_on`, `updated_on`, ...) |
| `V2__create_checklist_items_table.sql` | `checklist_items` table linked to `tasks` |
| `V3__create_audit_log_table.sql` | `audit_log` table recording task changes |
| `V4__add_is_deleted_to_tasks_table.sql` | `is_deleted` flag on `tasks` |

## REST API

Base path: `/api/tasks` (port 8083, also via the gateway at `http://localhost:8080/api/tasks`). All endpoints require a `Authorization: Bearer <jwt>` header.

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/tasks` | List tasks. Query: `?name`, `?status`, `?insertedOn` (ISO date). Pageable (`page`, `size`, `sort`). Returns `Page<TaskListDTO>`. |
| `POST` | `/api/tasks` | Create a task. Body: `TaskCreateDTO`. `201` with `TaskDTO`. |
| `GET` | `/api/tasks/{id}` | Get a task by id. `200` / `404`. |
| `PUT` | `/api/tasks/{id}` | Update a task. Body: `TaskUpdateDTO`. `200` / `404`. |
| `DELETE` | `/api/tasks/{id}` | Delete a task. `204` / `404`. |

### Examples

```bash
AUTH="Authorization: Bearer <accessToken>"
curl -H "$AUTH" 'http://localhost:8083/api/tasks?name=shopping&status=open'
curl -H "$AUTH" -X POST http://localhost:8083/api/tasks -H 'Content-Type: application/json' -d '{"name":"Buy milk","status":"open"}'
curl -H "$AUTH" http://localhost:8083/api/tasks/1
curl -H "$AUTH" -X PUT http://localhost:8083/api/tasks/1 -H 'Content-Type: application/json' -d '{"name":"Buy milk","status":"done"}'
curl -H "$AUTH" -X DELETE http://localhost:8083/api/tasks/1
```

## Docker

Built and run via `docker-compose.yml` (backend root): service `task-service` on `8083`, depending on `postgres-taskwell-service` (`5432` → `tasks_db`).
