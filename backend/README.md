# Backend — Taskwell

Multi-module Spring Boot backend built with Maven.

## Modules

| Module | Description | Port |
|--------|-------------|------|
| `common` | Shared `BaseEntity`, `GlobalExceptionHandler`, DTOs, exceptions, JWT security (`@EnableJwtSecurity`), Kafka serde | — |
| `apigateway` | Spring Cloud Gateway: routes to all services, CORS | `8080` |
| `auth-service` | Signup, login, refresh-token rotation, email verification, password reset; signs JWTs (RS256); owns `auth_db` | `8081` |
| `user-service` | Users and profiles; owns `users_db` | `8082` |
| `task-service` | Task CRUD service, Spring Boot + JPA + PostgreSQL, publishes to Kafka; owns `tasks_db`, caches tasks in Redis | `8083` |
| `notification-service` | Notification service: REST API, Kafka consumer, owns `notifications_db` | `8084` |
| `websocket-service` | WebSocket service: consumes Kafka notifications, pushes to WebSocket clients | `8085` |

Event flow: task-service → Kafka `new_notifications` → notification-service (persists) → Kafka `notifications` → websocket-service → browser.

## Build & run profiles (`mvn -P`)

No profile is active by default. Plain `mvn` builds only the root aggregator — pass `-P` to select which modules to build.

Each service profile builds its required modules and starts the app on its port:

| Profile | Builds | Runs | Port |
|---------|--------|------|------|
| `-P all` | all modules | — (build only) | — |
| `-P apigateway` | `apigateway` | `apigateway` | `8080` |
| `-P auth-service` | `common` + `auth-service` | `auth-service` | `8081` |
| `-P user-service` | `common` + `user-service` | `user-service` | `8082` |
| `-P task-service` | `common` + `task-service` | `task-service` | `8083` |
| `-P notification-service` | `common` + `notification-service` | `notification-service` | `8084` |
| `-P websocket-service` | `common` + `websocket-service` | `websocket-service` | `8085` |

### Examples

```bash
# Build everything (no app started)
mvn -P all install

# Build + run a service (blocks); ports are in the table above
mvn -P apigateway
mvn -P auth-service
mvn -P user-service
mvn -P task-service
mvn -P notification-service
mvn -P websocket-service

# Just package without running (explicit goals override the profile defaultGoal)
mvn -P task-service package -DskipTests
```

Every service except `apigateway` depends on `common`, so their profiles build `common` first in the same reactor (`common` is skipped from `spring-boot:run` since it's a shared library, not a runnable app).

## Run locally without Docker

### 0. Generate JWT keys (once)

JWT keys are gitignored. From the repo root:

```bash
./backend/tools/generate-keys.sh
```

It generates an RS256 key pair, puts the private key in `auth-service` and the public key in every service that verifies tokens. Requires `openssl`.

### 1. Start PostgreSQL, Redis and Kafka

Each service connects to its own database on `localhost:5432` as `taskwell` / `taskwell`:

| Service | Database |
|---------|----------|
| auth-service | `auth_db` |
| user-service | `users_db` |
| task-service | `tasks_db` |
| notification-service | `notifications_db` |

Kafka is expected at `localhost:9092` (task-service, notification-service, websocket-service).

Redis is expected at `localhost:6379` (task-service, caches `GET /api/tasks/{id}`).

The simplest way to get Postgres, Redis, Kafka, and Mailpit is the backend compose file, which also creates all four databases on first start via `docker/postgres/initdb/`:

```bash
docker compose up -d postgres-taskwell-service redis-task-service kafka mailpit
```

The init script provisions all four databases (`auth_db`, `users_db`, `tasks_db`, `notifications_db`), but only when the Postgres volume is first created. If the volume already exists, create the missing ones manually (`psql -h localhost -U taskwell -d postgres -c "CREATE DATABASE tasks_db OWNER taskwell;"`) or run `docker compose down -v`.

If you use a local Postgres instead:

```bash
createdb auth_db && createdb users_db && createdb tasks_db && createdb notifications_db
psql -U postgres -c "CREATE USER taskwell WITH PASSWORD 'taskwell';"
for db in auth_db users_db tasks_db notifications_db; do
  psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE $db TO taskwell;"
done
```

### Local SMTP (Mailpit)

auth-service sends verification emails to an SMTP server at `localhost:1025` (override with `SMTP_HOST` / `SMTP_PORT`). Without one, signup still succeeds but the email fails with `Connection refused`. Run [Mailpit](https://mailpit.axllent.org/) as a local fake SMTP server:

```bash
brew install mailpit && mailpit
```

SMTP listens on `localhost:1025`; the inbox UI is at http://localhost:8025. To keep it running in the background: `brew services start mailpit`.

### 2. Run the services

Each command blocks, so use one terminal per service:

| Step | Command | Port | Needs |
|------|---------|------|-------|
| auth-service | `mvn -P auth-service` | `8081` | `auth_db`, SMTP (Mailpit) |
| user-service | `mvn -P user-service` | `8082` | `users_db`, auth-service |
| task-service | `mvn -P task-service` | `8083` | `tasks_db`, Redis, Kafka, user-service |
| notification-service | `mvn -P notification-service` | `8084` | `notifications_db`, Kafka |
| websocket-service | `mvn -P websocket-service` | `8085` | Kafka (no database) |
| apigateway | `mvn -P apigateway` | `8080` | the services above |

## Verify

Business endpoints require a JWT, so sign up (`POST /auth/signup`), verify the email via the link in Mailpit, then log in:

```bash
curl -X POST http://localhost:8080/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"<email>","password":"<password>"}'
curl -H "Authorization: Bearer <accessToken>" http://localhost:8080/api/tasks
curl -H "Authorization: Bearer <accessToken>" http://localhost:8080/api/notifications
```

Verification and password-reset emails land in the Mailpit inbox at http://localhost:8025.

For per-service details see `apigateway/README.md`, `auth-service/README.md`, `user-service/README.md`, `task-service/README.md`, `notification-service/README.md`, `websocket-service/README.md`, and `common/README.md`.

## Code formatting

Java is formatted with google-java-format (Spotless). From the repo root:

```bash
pnpm run format:java   # apply
pnpm run check:java    # verify
```

Both use JDK 25 and `-Pall`. The pre-commit hook (husky + lint-staged) formats staged `.java` files with `backend/tools/google-java-format.jar`.

## Docker

All services are built and run via `docker-compose.yml` (backend root): PostgreSQL (`5432`), Redis (`6379`), Kafka (`9092`), Mailpit (`1025`/`8025`), and each service on its port (`8080`–`8085`). Generate JWT keys before building images, since the keys are copied into each service image.
