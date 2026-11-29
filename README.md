# Taskwell

A task management single-page application backed by a Java/Spring Boot microservice architecture.

## What it does

Users create, view, update, and delete tasks through a responsive React SPA. Each task can hold checklist items (no attachments, no users/auth in this iteration). Features:

- Tasks table at the root route with pagination (default size 20), sorting, and filtering (by name, created date, status) — filters persist in `localStorage`; pagination/sorting shareable via URL query params.
- Default sort: uncompleted tasks first, then by name.
- `+Create task` button opens an animated side popup for name, description, and checklist items.
- Row context menu: Mark completed / View / Edit / Delete (delete requires confirmation).
- Dark/light theme with several built-in themes (Nord, Solarized, Dracula, Rose Pine moon, …), persisted in `localStorage`.
- Every API call is audited automatically via a global Spring AOP aspect (method, URL, payload, timestamp — no per-endpoint logging code, no response body).
- CORS centralized at the API gateway level (allows `localhost:3000`).

No authentication, users, assignees, kanban dashboards, reports, CSV export, notifications, or bulk actions in this iteration.

## Architecture

| Layer | Tech |
|---|---|
| Frontend | React SPA + TypeScript, Redux Toolkit + Redux Saga, Tailwind CSS, TanStack Form |
| Frontend bundler | rspack (default; Parcel replaced) |
| Frontend monorepo | turborepo + pnpm workspaces (`frontend/`) |
| Backend | Java 27, Spring Boot 4.1.2+, Maven multi-module |
| Backend modules | `common`, `apigateway` (Spring Cloud Gateway), `task-service` |
| Database | PostgreSQL 16 (one per service), Flyway migrations |
| API client | axios, single `BASE_API_URL` entry point |
| Packaging | Docker + Compose |

Ports:
- `3000` — frontend SPA (nginx)
- `8080` — API gateway (entry point for `/api/tasks/**`)
- `8081` — task-service
- `5432` — PostgreSQL

## Repository layout

```
taskwell/
├── docker-compose.yml          # full stack: frontend + backend + postgres
├── README.md                   # this file
├── GLOSSARY.md                 # domain language
├── specs/                      # feature specs
├── backend/                    # Java/Maven microservices
│   ├── pom.xml                 # super pom
│   ├── common/                 # BaseEntity, GlobalExceptionHandler
│   ├── apigateway/             # Spring Cloud Gateway (port 8080)
│   │   ├── Dockerfile
│   │   └── src/main/resources/application.yaml
│   ├── task-service/           # task service (port 8081)
│   │   ├── Dockerfile
│   │   ├── src/main/resources/application.yaml
│   │   └── src/main/resources/db/migration/   # Flyway SQL
│   └── docker-compose.yml      # backend-only Compose (legacy)
├── frontend/                   # pnpm/turborepo monorepo
│   ├── Dockerfile              # rspack build + nginx serve
│   ├── .dockerignore
│   ├── package.json            # root workspace (turbo)
│   ├── pnpm-workspace.yaml
│   ├── turbo.json
│   ├── packages/
│   │   ├── ui/                 # design system (@ui alias)
│   │   └── app/                # React SPA
│   │       ├── package.json
│   │       ├── rspack.config.js
│   │       ├── index.html
│   │       └── src/
│   └── scripts/ensure-ui-alias.js
```

## Prerequisites

- **pnpm** ≥ 12 (`corepack enable` or `npm i -g pnpm@12`)
- **Node** ≥ 26
- **Java** 27 + **Maven** (for backend builds outside Docker)
- **Docker** + **Docker Compose** (for the one-command full stack)

## Install dependencies

Frontend (pnpm workspace at repo root `frontend/`):

```bash
cd frontend
pnpm install
```

This installs all workspace packages (`@taskwell/app`, `@taskwell/ui`) and dev tooling (rspack, turbo, typescript, tailwind, …) and creates the `packages/app/node_modules/@ui -> packages/design-system` symlink via the `postinstall` script.

No separate backend dependency install is needed when using Docker. To build the backend locally without Docker, run Maven from `backend/`:

```bash
cd backend
mvn -q -pl task-service -am clean package -DskipTests
```

## How to run

### Option A: Docker Compose (recommended — one command, full stack)

From the repo root:

```bash
docker compose up --build
```

Then open:
- Frontend:  http://localhost:3000
- API gateway: http://localhost:8080  (`/api/tasks/**` routes to task-service)

Teardown:

```bash
docker compose down -v
```

### Option B: Frontend only (dev mode, with backend already running)

```bash
cd frontend
pnpm install
pnpm run dev          # turbo run dev --parallel  -> rspack serve on :3000
```

The app calls `http://localhost:8080` by default (`BASE_API_URL`), so a backend must be reachable there.

### Option C: Backend only (local Maven, no Docker)

Start PostgreSQL (port 5432, db `taskwell`, user `taskwell`/`taskwell`), then:

```bash
cd backend
mvn -q -pl task-service -am spring-boot:run   # task-service on :8081
# in another terminal:
mvn -q -pl apigateway -am spring-boot:run      # gateway on :8080
```

## Verification (frontend)

```bash
cd frontend
pnpm install
pnpm --filter @taskwell/app typecheck   # tsc --noEmit
pnpm --filter @taskwell/app build       # rspack build -> packages/app/dist
```

Both pass on `main`.

## Notes

- Backend configuration uses `application.yaml`..
- rspack is the default frontend bundler;
- `@ui` now resolves through the `node_modules/@ui` symlink plus an explicit rspack alias.
