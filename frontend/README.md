# Frontend — taskwell

React SPA (TypeScript, Tailwind, Redux Toolkit + Redux Saga, TanStack Form) bundled with rspack inside a pnpm/turborepo monorepo. This file is the source of truth for running the frontend locally, outside Docker.

## Packages

| Package | Alias | Role |
|---|---|---|
| `packages/app` | — | React SPA (served on :3000 in dev) |
| `packages/design-system` | `@ui` | Design system (wraps react-bootstrap) |

## Prerequisites

- **Node** ≥ 26
- **pnpm** ≥ 12 (`corepack enable` or `npm i -g pnpm@12`)

## Install dependencies

From `frontend/`:

```bash
pnpm install
```

This installs all workspace packages (`@taskwell/app`, `@taskwell/ui`) and dev tooling (rspack, turbo, typescript, tailwind, …) and creates the `packages/app/node_modules/@ui -> packages/design-system` symlink via the `postinstall` script.

Run `pnpm install` again after adding/removing dependencies or changing `pnpm-workspace.yaml`.

## Run locally (dev mode)

```bash
pnpm run dev          # turbo run dev --parallel  -> rspack serve on :3000
```

Open: http://localhost:3000

The app calls `http://localhost:8080` by default (`BASE_API_URL`), so a backend must be reachable there (see `../backend/README.md` to run the backend without Docker).

Override the API base URL for dev:

```bash
BASE_API_URL=http://localhost:8080 pnpm run dev
```

## Build (production)

```bash
pnpm run build        # turbo run build  -> packages/app/dist
```

The app bundle reads `BASE_API_URL` at build time (rspack `DefinePlugin`), defaulting to `http://localhost:8080`:

```bash
BASE_API_URL=https://api.example.com pnpm run build
```

## Typecheck

```bash
pnpm run typecheck    # turbo run typecheck  -> tsc --noEmit across workspaces
```

## Scripts (workspace root)

| Script | What it does |
|---|---|
| `pnpm run dev` | `turbo run dev --parallel` — starts `packages/app` on :3000 |
| `pnpm run build` | `turbo run build` — rspack production build of `packages/app` |
| `pnpm run typecheck` | `turbo run typecheck` — `tsc --noEmit` across workspaces |
| `pnpm install` | Installs workspace deps + runs `postinstall` (`scripts/ensure-ui-alias.js`) |

## Notes

- `rspack` is the default bundler (Parcel was replaced).
- `@ui` resolves through the `node_modules/@ui` symlink plus an explicit rspack alias.
- To run the full stack (frontend + backend + postgres) with one command, use `docker compose up --build` from the repo root — see the root `README.md`.
