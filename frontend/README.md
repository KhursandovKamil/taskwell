# Frontend — Taskwell

React SPA (TypeScript, Tailwind, Redux Toolkit + Redux Saga, TanStack Form) bundled with rspack inside a pnpm/turborepo monorepo. This file is the source of truth for running the frontend locally, outside Docker.

## Packages

| Package                  | Alias          | Role                                  |
| ------------------------ | -------------- | ------------------------------------- |
| `packages/app`           | —              | React SPA (served on :3000 in dev)    |
| `packages/design-system` | `@taskwell/ui` | Design system (wraps react-bootstrap) |

## Prerequisites

- **Node** ≥ 26
- **pnpm** ≥ 12 (`corepack enable` or `npm i -g pnpm@12`)

## Install dependencies

From `frontend/`:

```bash
pnpm install
```

This installs all workspace packages (`@taskwell/app`, `@taskwell/ui`) and dev tooling (rspack, turbo, typescript, tailwind, …).

Run `pnpm install` again after adding/removing dependencies or changing `pnpm-workspace.yaml`.

## Run locally (dev mode)

```bash
pnpm run dev
```

Open: http://localhost:3000

The app calls `http://localhost:8080` by default (`BASE_API_URL`), so a backend must be reachable there (see `../backend/README.md` to run the backend without Docker).

Override the API base URL for dev:

```bash
BASE_API_URL=http://localhost:8080 pnpm run dev
```

## Configuration (`packages/app/.env`)

Environment variables are injected at build time by `rspack.config.js` (dotenv + DefinePlugin) and exposed as `globalThis.CONFIG_ENVS`. Read them with `getConfigValue` from `@config` — see `packages/app/src/config/README.md`.

| Variable             | Example                 | Required |
| -------------------- | ----------------------- | -------- |
| `BASE_API_URL`       | `http://localhost:8080` | Yes      |
| `WEBSOCKET_BASE_URL` | `ws://localhost:8080`   | Yes      |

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

| Script               | What it does                                                  |
| -------------------- | ------------------------------------------------------------- |
| `pnpm run dev`       | `turbo run dev --parallel` — starts `packages/app` on :3000   |
| `pnpm run build`     | `turbo run build` — rspack production build of `packages/app` |
| `pnpm run typecheck` | `turbo run typecheck` — `tsc --noEmit` across workspaces      |
| `pnpm install`       | Installs workspace deps                                       |

## Notes

- `@taskwell/ui` resolves as a pnpm workspace package; no symlink or custom rspack alias is required.
- `@config` path alias resolves to `packages/app/src/config` — see `packages/app/src/config/README.md` for the `getConfigValue` helper.
