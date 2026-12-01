# Notification Service

Owns `notifications_db`, exposes a REST API, and consumes `NotificationEvent` messages from the Kafka topic `notifications` (published by task-service on `task.created` / `task.updated` / `task.deleted`).

## Build & run

```bash
# From the backend root
mvn -P notification-service
```

The profile builds `common` + `notification-service` and runs the app on **port 8082**.

## Configuration

`src/main/resources/application.yaml`:

- Datasource: `jdbc:postgresql://localhost:5432/notifications_db` as `taskwell`/`taskwell`
- Kafka consumer: `localhost:9092`, group `notification-service`, topic `notifications`
- Schema migrations via Flyway (`src/main/resources/db/migration/`)

## Local database

notification-service uses its own Postgres instance (port 5432):

```bash
createdb notifications_db
psql -U postgres -c "CREATE USER taskwell WITH PASSWORD 'taskwell';"
psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE notifications_db TO taskwell;"
```

## Database schema (Flyway)

`src/main/resources/db/migration/V1__create_notifications_table.sql`:

| Table | Description |
|-------|-------------|
| `notifications` | One row per notification; fields `id`, `entity_type`, `entity_id`, `is_read`, `inserted_on`, `updated_on`, `title`, `message`, `url` |

`is_read` defaults to `false`. `inserted_on` / `updated_on` are managed automatically.

## REST API

Base path: `/api/notifications` (port 8082)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/notifications` | List notifications. Query: `?isRead=true\|false`, pageable (`page`, `size`, `sort`). Returns `Page<NotificationDTO>`. |
| `PATCH` | `/notifications/{id}/read` | Mark a single notification read. `200` / `404`. |
| `PATCH` | `/notifications/bulk/read` | Body: `{"ids":[...]}`. Marks notifications read. `204`. |
| `PATCH` | `/notifications/bulk/unread` | Body: `{"ids":[...]}`. Marks notifications unread. `204`. |
| `PATCH` | `/notifications/bulk/delete` | Body: `{"ids":[...]}`. Deletes notifications. `204`. |

### Examples

```bash
curl http://localhost:8082/notifications?isRead=false&size=10
curl -X PATCH http://localhost:8082/notifications/1/read
curl -X PATCH http://localhost:8082/notifications/bulk/read   -H 'Content-Type: application/json' -d '{"ids":[1,2]}'
curl -X PATCH http://localhost:8082/notifications/bulk/delete  -H 'Content-Type: application/json' -d '{"ids":[1,2]}'
```

## Kafka contract

- Topic: `notifications`
- Message type: `com.taskwell.notification.dto.NotificationEvent` (`entityType`, `entityId`, `title`, `message`, `url`)
- On consume, a `Notification` row is created with `isRead = false`.

## Docker

Built and run via `docker-compose.yml` (backend root): service `notification-service` on `8082`, depending on `postgres-taskwell-service` (`5432` → `notifications_db`).
