# Taskwell

Task management SPA (React + TypeScript frontend, Java/Spring Boot microservices backend, PostgreSQL, Redis, Kafka). Users sign up and log in (JWT, RS256), then create, view, update, and delete tasks with checklist items and receive real-time notifications over WebSocket.

## Screenshots

### Tasks dashboard
<img src="screenshots/tasks-dashboard.jpg" alt="Tasks dashboard" width="800">

### Creating and managing tasks
| Create a task | Manage tasks |
| --- | --- |
| <img src="screenshots/create-tasks.jpg" alt="Create a task" width="400"> | <img src="screenshots/manage-tasks.jpg" alt="Manage tasks" width="400"> |

### Real-time notifications
| Manage notifications | Notifications received over WebSocket |
| --- | --- |
| <img src="screenshots/manage-notifications.jpg" alt="Manage notifications" width="400"> | <img src="screenshots/websocket-notifications.jpg" alt="Notification pushed over WebSocket" width="400"> |

### WebSocket messages
<img src="screenshots/received-websockets.jpg" alt="WebSocket messages received by the client" width="800">

### Themes
<img src="screenshots/themes-selector.jpg" alt="Theme selector" width="600">

### Authentication
| Register | Email verification |
| --- | --- |
| <img src="screenshots/register.jpg" alt="Register" width="400"> | <img src="screenshots/email-verification.jpg" alt="Email verification" width="400"> |

| Login | Forgot password |
| --- | --- |
| <img src="screenshots/login.jpg" alt="Login" width="400"> | <img src="screenshots/forgot-password.jpg" alt="Forgot password" width="400"> |

## Architecture

```mermaid
flowchart TB
 subgraph client["Client Layer"]
        frontend["React SPA<br>Frontend App<br>Port 3000"]
  end
 subgraph gateway["API Gateway"]
        apiGateway["API Gateway<br>Port 8080"]
  end
 subgraph services["Microservices"]
        authService["Auth Service<br>Port 8081<br>Refreshes JWT tokens"]
        userService["User Service<br>Port 8082"]
        taskService["Task Service<br>Port 8083"]
        notifService["Notification Service<br>Port 8084"]
        wsService["WebSocket Service<br>Port 8085"]
  end
 subgraph databases["Data Layer"]
        authDB[("Auth DB<br>PostgreSQL")]
        userDB[("User DB<br>PostgreSQL")]
        taskDB[("Task DB<br>PostgreSQL")]
        notifDB[("Notification DB<br>PostgreSQL")]
  end
 subgraph cache["Cache"]
        taskRedis[("Task Cache<br>Redis")]
  end
 subgraph messaging["Message Queue"]
        newNotifTopic["new_notifications<br>Kafka Topic"]
        notifTopic["notifications<br>Kafka Topic"]
  end
    frontend -- REST API --> apiGateway
    apiGateway -- routes --> authService & userService & taskService & notifService
    apiGateway -- routes WebSocket --> wsService
    authService -- persists --> authDB
    userService -- persists --> userDB
    taskService -- persists --> taskDB
    taskService -. caches tasks .-> taskRedis
    notifService -- persists --> notifDB
    taskService -- produces<br>created/updated/deleted --> newNotifTopic
    newNotifTopic -- consumes --> notifService
    notifService -- produces --> notifTopic
    notifTopic -- consumes --> wsService
    wsService -- broadcasts --> frontend

     frontend:::clientStyle
     apiGateway:::gatewayStyle
     authService:::serviceStyle
     userService:::serviceStyle
     taskService:::serviceStyle
     notifService:::serviceStyle
     wsService:::serviceStyle
     authDB:::dbStyle
     userDB:::dbStyle
     taskDB:::dbStyle
     taskRedis:::cacheStyle
     notifDB:::dbStyle
     newNotifTopic:::messagingStyle
     notifTopic:::messagingStyle
    classDef clientStyle stroke:#38bdf8,fill:#f0f9ff,color:#111
    classDef gatewayStyle stroke:#a78bfa,fill:#f5f3ff,color:#111
    classDef serviceStyle stroke:#4ade80,fill:#f0fdf4,color:#111
    classDef dbStyle stroke:#fb923c,fill:#fff7ed,color:#111
    classDef cacheStyle stroke:#ef4444,fill:#fef2f2,color:#111
    classDef messagingStyle stroke:#e879f9,fill:#fdf4ff,color:#111
```

## Repository layout

```
Taskwell/
├── docker-compose.yml          # includes backend/docker-compose.yml + frontend
├── README.md                   # this file
├── backend/                    # Java/Maven microservices
│   └── README.md               # source of truth: run backend locally
├── frontend/                   # pnpm/turborepo monorepo
│   └── README.md               # source of truth: run frontend locally
├── docs/adr/                   # architecture decision records (ADRs)
├── specs/                      # feature specifications
├── mock-data/                  # SQL seed data (feed-tasks.sql)
├── CONTEXT.md / GLOSSARY.md    # domain context and language reference
├── package.json                # root dev tooling: husky, lint-staged, Java format scripts
└── lint-staged.config.mjs      # pre-commit formatting (Prettier + google-java-format)
```

## Services and ports

| Service | Port | Notes |
|---------|------|-------|
| Frontend (nginx in Docker, rspack dev server locally) | `3000` | Docker maps `3000` → nginx `80` |
| `apigateway` | `8080` | Single entry point for the frontend |
| `auth-service` | `8081` | Signup, login, refresh, email verification; owns `auth_db` |
| `user-service` | `8082` | Users and profiles; owns `users_db` |
| `task-service` | `8083` | Tasks and checklists; owns `tasks_db`; caches tasks in Redis; publishes to Kafka |
| `notification-service` | `8084` | Notifications REST API + Kafka consumer; owns `notifications_db` |
| `websocket-service` | `8085` | Pushes notifications to WebSocket clients |
| PostgreSQL | `5432` | One instance, one database per service |
| Redis | `6379` | Task cache for task-service |
| Kafka | `9092` | KRaft mode, no ZooKeeper |
| Mailpit (fake SMTP) | `1025` (SMTP), `8025` (web UI) | Catches auth-service emails |

Gateway routes (see `backend/apigateway/README.md`):

| Path | Target |
|------|--------|
| `/auth/**` | auth-service |
| `/api/users/**` | user-service |
| `/api/tasks/**` | task-service |
| `/api/notifications/**` | notification-service |
| `/api/notifications/ws` | websocket-service (WebSocket) |

## Prerequisites

- **Docker** + **Docker Compose** — for the one-command full stack
- **pnpm** ≥ 12 and **Node** ≥ 26 — frontend outside Docker, and root git hooks
- **Java** 27 + **Maven** — backend outside Docker (the Maven wrapper `backend/mvnw` is also available)
- **OpenSSL** — to generate JWT keys (`backend/tools/generate-keys.sh`)
- **JDK 25** (`/usr/libexec/java_home -v 25`, macOS) — only for the Java formatter run by the root scripts and the pre-commit hook

## First-time setup

### 1. Generate JWT keys (required, once per checkout)

JWT key files are gitignored (see ADR 0014), so a fresh clone has none and services won't start or build into working images without them:

```bash
./backend/tools/generate-keys.sh
```

This writes the private key to `auth-service` and the matching public key to every service that verifies tokens.

### 2. Install root tooling (git hooks and formatting)

```bash
pnpm install        # from the repo root; `prepare` installs husky
```

The pre-commit hook runs `lint-staged`: Prettier on `frontend/**` and google-java-format on `backend/**/*.java`.

Root scripts:

| Script | What it does |
|--------|--------------|
| `pnpm run format:java` | `spotless:apply` across all backend modules |
| `pnpm run check:java` | `spotless:check` across all backend modules |

### 3. Install per-project dependencies

- Frontend: `cd frontend && pnpm install` (see `frontend/README.md`)
- Backend: Maven resolves dependencies on first build (see `backend/README.md`)

## How to run

### Docker Compose (recommended — one command, full stack)

From the repo root (after generating JWT keys):

```bash
docker compose up --build
```

Then open:
- Frontend: http://localhost:3000
- API gateway: http://localhost:8080
- Mailpit inbox (verification and reset emails): http://localhost:8025
- Services directly: auth `8081`, user `8082`, task `8083`, notification `8084`, websocket `8085`

Teardown:

```bash
docker compose down -v
```

### Run frontend or backend without Docker

Each child is self-contained and documents its own local setup:

- Frontend: see `frontend/README.md` (dev server, build, typecheck, tests)
- Backend:  see `backend/README.md` (PostgreSQL, Redis, Kafka, Mailpit, Maven profiles, run every service)
