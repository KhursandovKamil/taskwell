# Task Service

Task CRUD service, Spring Boot + JPA + PostgreSQL. Owns `tasks_db` and caches single tasks in Redis. Verifies JWTs with the shared public key. Publishes `NotificationCreateDTO` messages to the Kafka topic `new_notifications` on `task.created` / `task.updated` / `task.deleted`, consumed by notification-service.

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
- Redis: `localhost:6379` (`spring.data.redis.*`), cache entry lifetime `task.cache.ttl` (default `10m`), eviction tombstone lifetime `task.cache.tombstone-ttl` (default `30s`)
- JWT public key: `classpath:keys/jwt-public.pem` (generate with `./backend/tools/generate-keys.sh`)
- `userservice.url`: `http://localhost:8082`
- `jobs.base-path`: `/api/tasks/queue`, the base path of the job endpoints

## Local database

```bash
createdb tasks_db
psql -U postgres -c "CREATE USER taskwell WITH PASSWORD 'taskwell';"
psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE tasks_db TO taskwell;"
```

## Caching

`GET /api/tasks/{id}` reads through Redis:

- Cache hit: the task is returned from Redis, after the same account check as a database read.
- Cache miss: the task is loaded from `tasks_db` and stored under the key `task:<id>` for `task.cache.ttl`, only if the key does not exist yet.
- `PUT` and `DELETE /api/tasks/{id}` overwrite the key with a tombstone once the database transaction completes. The tombstone counts as a miss and lasts `task.cache.tombstone-ttl`, so a read that started before the change cannot store the previous version again. The task is not cached again until the tombstone expires.
- Redis is called outside the database transaction of `GET /api/tasks/{id}`. If Redis is unavailable, requests are served from the database and the failure is logged.
- Writing the tombstone is attempted up to 3 times, 100 ms apart. If every attempt fails, or the service stops between the commit and the write, the previous version, including a deleted task, is served until the entry expires.
- A read that takes longer than `task.cache.tombstone-ttl` to store its result after loading the task can still cache the previous version until the entry expires.
- Changes made directly in the database are not seen until the entry expires.

`GET /api/tasks` (the list) is not cached.

Run Redis locally from the backend root:

```bash
docker compose up -d redis-task-service
```

## Database schema (Flyway)

`src/main/resources/db/migration/`:

| Migration | Description |
|-----------|-------------|
| `V1__create_tasks_table.sql` | `tasks` table (`id`, `name`, `description`, `status`, `inserted_on`, `updated_on`, ...) |
| `V2__create_checklist_items_table.sql` | `checklist_items` table linked to `tasks` |
| `V3__create_audit_log_table.sql` | `audit_log` table recording task changes |
| `V4__add_is_deleted_to_tasks_table.sql` | `is_deleted` flag on `tasks` |
| `V5__add_export_order_index_to_tasks_table.sql` | index on `tasks` (`account_id`, `updated_on DESC`, `id`) for the CSV export |

## REST API

Base path: `/api/tasks` (port 8083, also via the gateway at `http://localhost:8080/api/tasks`). All endpoints require a `Authorization: Bearer <jwt>` header.

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/tasks` | List tasks. Query: `?name`, `?status`, `?insertedOn` (ISO date). Pageable (`page`, `size`, `sort`). Returns `Page<TaskListDTO>`. |
| `POST` | `/api/tasks` | Create a task. Body: `TaskCreateDTO`. `201` with `TaskDTO`. `502` if user-service refuses the assignee lookup. |
| `GET` | `/api/tasks/{id}` | Get a task by id. `200` / `404`. |
| `PUT` | `/api/tasks/{id}` | Update a task. Body: `TaskUpdateDTO`. `200` / `404` / `502` (user-service refuses the assignee lookup). |
| `DELETE` | `/api/tasks/{id}` | Delete a task. `204` / `404`. |
| `POST` | `/api/tasks/queue/export` | Start a CSV export. Body: `mode` (`ALL` or `FILTERED`) and, for `FILTERED`, optional `name`, `status`, `insertedOn` (ISO date). `202` with `{ jobId }` / `400` / `503` (queue full, or job state cannot be written). |
| `GET` | `/api/tasks/queue/{jobId}` | Export job status: `{ jobId, status, data, error }`; `data.csvUrl` once `done`. `200` / `404`. |
| `GET` | `/api/tasks/queue/{jobId}/file` | Download the CSV of a finished job. `200` / `404`. |

### Export scope and filters

- `OWNER` and `ADMIN` export every task of the account; a `USER` exports only the tasks assigned to them. `GET /api/tasks` still shows a `USER` the whole account.
- `FILTERED` applies the same `name`, `status` and `insertedOn` rules as `GET /api/tasks`. `ALL` ignores them.
- Soft-deleted tasks are never exported.
- Tasks are read 1,000 at a time in one `REPEATABLE_READ` transaction, so the file shows the data as it was when the job started running.
- The file is built in memory and stored in Redis. Plan the heap for four concurrent exports: with a 2 GB heap, four 47 MB files succeed, but one of four 120 MB files fails.

### Examples

```bash
AUTH="Authorization: Bearer <accessToken>"
curl -H "$AUTH" 'http://localhost:8083/api/tasks?name=shopping&status=open'
curl -H "$AUTH" -X POST http://localhost:8083/api/tasks -H 'Content-Type: application/json' -d '{"name":"Buy milk","status":"open"}'
curl -H "$AUTH" http://localhost:8083/api/tasks/1
curl -H "$AUTH" -X POST http://localhost:8083/api/tasks/queue/export -H 'Content-Type: application/json' -d '{"mode":"FILTERED","name":"shopping","status":"TODO","insertedOn":"2026-01-31"}'
curl -H "$AUTH" -X PUT http://localhost:8083/api/tasks/1 -H 'Content-Type: application/json' -d '{"name":"Buy milk","status":"done"}'
curl -H "$AUTH" -X DELETE http://localhost:8083/api/tasks/1
```

## Docker

Built and run via `docker-compose.yml` (backend root): service `task-service` on `8083`, depending on `postgres-taskwell-service` (`5432` → `tasks_db`), `redis-task-service` (`6379`), `kafka` and `user-service`.
