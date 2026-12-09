# Backend — Taskwell

Multi-module Spring Boot backend built with Maven.

## Modules

| Module | Description | Port |
|--------|-------------|------|
| `common` | Shared `BaseEntity` + `GlobalExceptionHandler` + DTOs + Kafka serde | — |
| `task-service` | Task CRUD service, Spring Boot + JPA + PostgreSQL, publishes to Kafka | `8081` |
| `apigateway` | Spring Cloud Gateway, routes `/api/tasks` → task-service | `8080` |
| `notification-service` | Notification service: REST API, Kafka consumer, owns `notifications_db` | `8082` |
| `websocket-service` | WebSocket service: consumes Kafka notifications, pushes to WebSocket clients | `8083` |

## Build & run profiles (`mvn -P`)

No profile is active by default. Plain `mvn` builds only the root aggregator — pass `-P` to select which modules to build.

Each service profile builds its required modules and starts the app on its port:

| Profile | Builds | Runs | Port |
|---------|--------|------|------|
| `-P all` | all modules | — (build only) | — |
| `-P task-service` | `common` + `task-service` | `task-service` | `8081` |
| `-P apigateway` | `apigateway` | `apigateway` | `8080` |
| `-P notification-service` | `common` + `notification-service` | `notification-service` | `8082` |
| `-P websocket-service` | `common` + `websocket-service` | `websocket-service` | `8083` |

### Examples

```bash
# Build everything (no app started)
mvn -P all install

# Build + run task-service on :8081 (blocks)
mvn -P task-service

# Build + run apigateway on :8080 (blocks)
mvn -P apigateway

# Build + run notification-service on :8082 (blocks)
mvn -P notification-service

# Build + run websocket-service on :8083 (blocks)
mvn -P websocket-service

# Just package without running (explicit goals override the profile defaultGoal)
mvn -P task-service package -DskipTests
```

`task-service`, `notification-service`, and `websocket-service` depend on `common`, so their profiles build `common` first in the same reactor (`common` is skipped from `spring-boot:run` since it's a shared library, not a runnable app).

## Run locally without Docker

### 1. Start PostgreSQL and Kafka

task-service connects to `jdbc:postgresql://localhost:5432/tasks_db`.
notification-service connects to `jdbc:postgresql://localhost:5432/notifications_db`.
Both services use Kafka at `localhost:9092`.

If you have Postgres installed locally:

```bash
createdb tasks_db
createdb notifications_db
psql -U postgres -c "CREATE USER taskwell WITH PASSWORD 'taskwell';"
psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE tasks_db TO taskwell;"
psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE notifications_db TO taskwell;"
```

Or run just the database with Docker:

```bash
docker run --name taskwell \
  -e POSTGRES_USER=taskwell \
  -e POSTGRES_PASSWORD=taskwell \
  -p 5432:5432 \
  -v postgres_taskwell_service_data:/var/lib/postgresql/data \
  -d postgres:16-alpine
```

Kafka can be started via `docker-compose.yml` (backend root) or run separately at `localhost:9092`.

### Local SMTP (Mailpit)

auth-service sends verification emails to an SMTP server at `localhost:1025` (override with `SMTP_HOST` / `SMTP_PORT`). Without one, signup still succeeds but the email fails with `Connection refused`. Run [Mailpit](https://mailpit.axllent.org/) as a local fake SMTP server:

```bash
brew install mailpit && mailpit
```

SMTP listens on `localhost:1025`; the inbox UI is at http://localhost:8025. To keep it running in the background: `brew services start mailpit`.

### 2. Run task-service (port 8081)

```bash
mvn -P task-service
```

### 3. Run apigateway (port 8080)

```bash
mvn -P apigateway
```

### 4. Run notification-service (port 8082)

Requires a `notifications_db` Postgres database and Kafka at `localhost:9092`.

```bash
mvn -P notification-service
```

### 5. Run websocket-service (port 8083)

No database dependency. Requires Kafka at `localhost:9092`.

```bash
mvn -P websocket-service
```

## Verify

```bash
curl http://localhost:8080/api/tasks        # via the gateway
curl http://localhost:8081/tasks          # task-service directly
curl http://localhost:8082/notifications    # notification-service
```

For per-service details see `apigateway/README.md`, `task-service/README.md`,
`notification-service/README.md`, and `websocket-service/README.md`.

## Docker

All services are built and run via `docker-compose.yml` (backend root), with
PostgreSQL (`5432`), Kafka (`9092`), and each service on its own port.
