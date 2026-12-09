# Notification Service

Owns `notifications_db`, exposes a REST API, and consumes `NotificationCreateDTO` messages from the Kafka topic `new_notifications` (published by task-service on `task.created` / `task.updated` / `task.deleted`).

## Build & run

```bash
# From the backend root
mvn -P notification-service
```

The profile builds `common` + `notification-service` and runs the app on **port 8084**.

## Configuration

`src/main/resources/application.yaml`:

- Datasource: `jdbc:postgresql://localhost:5432/notifications_db` as `taskwell`/`taskwell`
- Kafka consumer: `localhost:9092`, group `notification-service`, topic `new_notifications` (failed records go to `new_notifications.DLT`)
- Kafka producer: `localhost:9092`; after persisting, publishes a `NotificationDTO` to topic `notifications` for websocket-service
- JWT public key: `classpath:keys/jwt-public.pem` (generate with `./backend/tools/generate-keys.sh`)
- Schema migrations via Flyway (`src/main/resources/db/migration/`)

## Local database

notification-service uses its own database on the shared Postgres (port 5432):

```bash
createdb notifications_db
psql -U postgres -c "CREATE USER taskwell WITH PASSWORD 'taskwell';"
psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE notifications_db TO taskwell;"
```

## Database schema (Flyway)

`src/main/resources/db/migration/`:

| Migration | Description |
|-----------|-------------|
| `V1__create_notifications_table.sql` | `notifications` table: one row per notification; fields `id`, `entity_type`, `entity_id`, `is_read`, `inserted_on`, `updated_on`, `title`, `message`, `url` |
| `V2__add_account_id_to_notifications_table.sql` | `account_id` column, scoping notifications to an account |

`is_read` defaults to `false`. `inserted_on` / `updated_on` are managed automatically.

## REST API

Base path: `/api/notifications` (port 8084, also via the gateway). Requires a JWT.

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/notifications` | List notifications. Query: `?isRead=true\|false`, pageable (`page`, `size`, `sort`). Returns `Page<NotificationDTO>`. |
| `GET` | `/api/notifications/unread/count` | Count unread notifications. |
| `PATCH` | `/api/notifications/{id}/read` | Mark a single notification read. `200` / `404`. |
| `PATCH` | `/api/notifications/bulk/read` | Body: `{"ids":[...]}`. Marks notifications read. `204`. |
| `PATCH` | `/api/notifications/bulk/unread` | Body: `{"ids":[...]}`. Marks notifications unread. `204`. |
| `PATCH` | `/api/notifications/bulk/delete` | Body: `{"ids":[...]}`. Deletes notifications. `204`. |

### Examples

```bash
AUTH="Authorization: Bearer <accessToken>"
curl -H "$AUTH" 'http://localhost:8084/api/notifications?isRead=false&size=10'
curl -H "$AUTH" -X PATCH http://localhost:8084/api/notifications/1/read
curl -H "$AUTH" -X PATCH http://localhost:8084/api/notifications/bulk/read -H 'Content-Type: application/json' -d '{"ids":[1,2]}'
curl -H "$AUTH" -X PATCH http://localhost:8084/api/notifications/bulk/delete -H 'Content-Type: application/json' -d '{"ids":[1,2]}'
```

## Kafka contract

- Consumes topic `new_notifications`: `com.taskwell.common.dto.NotificationCreateDTO` (`entityType`, `entityId`, `eventName`). On consume, a `Notification` row is created with `isRead = false`.
- Produces topic `notifications`: `com.taskwell.common.dto.NotificationDTO`, consumed by websocket-service.

## Docker

Built and run via `docker-compose.yml` (backend root): service `notification-service` on `8084`, also depending on `kafka`, depending on `postgres-taskwell-service` (`5432` → `notifications_db`).
