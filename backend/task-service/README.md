# Task Service

Task CRUD service, Spring Boot + JPA + PostgreSQL. Publishes `NotificationCreateDTO` messages to the Kafka topic `notifications` on `task.created` / `task.updated` / `task.deleted`, consumed by notification-service.

## Build & run

```bash
# From the backend root
mvn -P task-service
```

The profile builds `common` + `task-service` and runs the app on **port 8081**.

## Configuration

`src/main/resources/application.yaml`:

- Datasource: `jdbc:postgresql://localhost:5432/tasks_db`
- Kafka producer: `localhost:9092`, topic `notifications`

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

## REST API

Base path: `/api/tasks` (port 8081)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/tasks` | List tasks. Query: `?name`, `?status`, `?insertedOn` (ISO date). Pageable (`page`, `size`, `sort`). Returns `Page<TaskListDTO>`. |
| `POST` | `/tasks` | Create a task. Body: `TaskCreateDTO`. `201` with `TaskDTO`. |
| `GET` | `/tasks/{id}` | Get a task by id. `200` / `404`. |
| `PUT` | `/tasks/{id}` | Update a task. Body: `TaskUpdateDTO`. `200` / `404`. |
| `DELETE` | `/tasks/{id}` | Delete a task. `204` / `404`. |

### Examples

```bash
curl http://localhost:8081/tasks?name=shopping&status=open
curl -X POST http://localhost:8081/tasks   -H 'Content-Type: application/json' -d '{"name":"Buy milk","status":"open"}'
curl http://localhost:8081/tasks/1
curl -X PUT http://localhost:8081/tasks/1   -H 'Content-Type: application/json' -d '{"name":"Buy milk","status":"done"}'
curl -X DELETE http://localhost:8081/tasks/1
```

## Docker

Built and run via `docker-compose.yml` (backend root): service `task-service` on `8081`, depending on `postgres-taskwell-service` (`5432` → `tasks_db`).
