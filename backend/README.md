# Backend — Taskwell

Multi-module Spring Boot backend built with Maven.

## Modules

| Module | Description | Port |
|--------|-------------|------|
| `common` | Shared `BaseEntity` + `GlobalExceptionHandler` | — |
| `task-service` | Task CRUD service, Spring Boot + JPA + PostgreSQL | `8081` |
| `apigateway` | Spring Cloud Gateway, routes `/api/tasks` → task-service | `8080` |
| `notification-service` | Notification service: REST API, Kafka consumer, owns `notifications_db` | `8082` |

## Build & run profiles (`mvn -P`)

No profile is active by default. Plain `mvn` builds only the root aggregator — pass `-P` to select which modules to build.

Each service profile builds its required modules and starts the app on its port:

| Profile | Builds | Runs | Port |
|---------|--------|------|------|
| `-P all` | all modules | — (build only) | — |
| `-P task-service` | `common` + `task-service` | `task-service` | `8081` |
| `-P apigateway` | `apigateway` | `apigateway` | `8080` |
| `-P notification-service` | `common` + `notification-service` | `notification-service` | `8082` |

### Examples

```bash
# Build everything (no app started)
mvn -P all install

# Build + run task-service on :8081 (blocks)
mvn -P task-service

# Build + run apigateway on :8080 (blocks)
mvn -P apigateway

# Just package without running (explicit goals override the profile defaultGoal)
mvn -P task-service package -DskipTests
```

`task-service` depends on `common`, so the `task-service` profile builds `common` first in the same reactor (`common` is skipped from `spring-boot:run` since it's a shared library, not a runnable app).

## Run locally without Docker

### 1. Start PostgreSQL

task-service connects to `jdbc:postgresql://localhost:5432/taskwell` as `taskwell`/`taskwell`.

If you have Postgres installed locally:

```bash
createdb taskwell
psql -U postgres -c "CREATE USER taskwell WITH PASSWORD 'taskwell';"
psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE taskwell TO taskwell;"
```

Or run just the database with Docker:

```bash
docker run --name taskwell \
  -e POSTGRES_DB=taskwell \
  -e POSTGRES_USER=taskwell \
  -e POSTGRES_PASSWORD=taskwell \
  -p 5432:5432 \
  -v postgres_task_service_data:/var/lib/postgresql/data \
  -d postgres:16-alpine
```

### 2. Run task-service (port 8081)

```bash
mvn -P task-service
```

### 3. Run apigateway (port 8080)

```bash
mvn -P apigateway
```

### Verify

```bash
curl http://localhost:8081/tasks          # task-service directly
curl http://localhost:8080/api/tasks        # via the gateway
```
