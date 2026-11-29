# Taskwell

Task management SPA (React + TypeScript frontend, Java/Spring Boot backend, PostgreSQL). Create, view, update, and delete tasks with checklist items. No authentication.

## Repository layout

```
taskwell/
├── docker-compose.yml          # full stack: frontend + backend + postgres
├── README.md                   # this file
├── backend/                    # Java/Maven microservices
│   └── README.md               # source of truth: run backend locally
├── frontend/                   # pnpm/turborepo monorepo
│   └── README.md               # source of truth: run frontend locally
└── docs/
```

## Prerequisites

- **Docker** + **Docker Compose** — for the one-command full stack
- **pnpm** ≥ 12 and **Node** ≥ 26 — only to run the frontend outside Docker
- **Java** 27 + **Maven** — only to run the backend outside Docker

## Install dependencies

Dependencies are installed per child project — there is no root-level install step:

- Frontend: `frontend/README.md` → `cd frontend && pnpm install`
- Backend: `backend/README.md` → Maven build from `backend/`

## How to run

### Docker Compose (recommended — one command, full stack)

From the repo root:

```bash
docker compose up --build
```

Then open:
- Frontend:  http://localhost:3000
- API gateway: http://localhost:8080  (`/api/tasks/**` → task-service)

Teardown:

```bash
docker compose down -v
```

### Run frontend or backend without Docker

Each child is self-contained and documents its own local setup:

- Frontend: see `frontend/README.md` (dev server, build, typecheck)
- Backend:  see `backend/README.md` (PostgreSQL, Maven profiles, run task-service + gateway)
