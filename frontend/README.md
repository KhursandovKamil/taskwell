# Frontend — Taskwell

React SPA (TypeScript, Tailwind, Redux Toolkit + Redux Saga, TanStack Form) bundled with rspack inside a pnpm/turborepo monorepo. This file is the source of truth for running the frontend locally, outside Docker.

## Packages

| Package                  | Alias           | Role                                  |
| ------------------------ | --------------- | ------------------------------------- |
| `packages/app`           | `@taskwell/app` | React SPA (served on :3000 in dev)    |
| `packages/design-system` | `@taskwell/ui`  | Design system (wraps react-bootstrap) |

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

The app calls the API gateway at `http://localhost:8080` by default (`BASE_API_URL`; the notification WebSocket uses `WEBSOCKET_BASE_URL`). Logging in requires a running backend (with JWT keys generated) (see `../backend/README.md` to run the backend without Docker).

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

## Test

```bash
pnpm --filter @taskwell/app test
```

## Build (production)

```bash
pnpm run build        # turbo run build  -> packages/app/dist
```

The Docker image (`frontend/Dockerfile`) builds the bundle with the `BASE_API_URL` build arg and serves it with nginx on port 80 (mapped to `3000` by the root compose file). The app bundle reads `BASE_API_URL` at build time (rspack `DefinePlugin`), defaulting to `http://localhost:8080`:

```bash
BASE_API_URL=https://api.example.com pnpm run build
```

## Typecheck

```bash
pnpm run typecheck    # turbo run typecheck  -> tsc --noEmit across workspaces
```

## Scripts (workspace root)

| Script                             | What it does                                                  |
| ---------------------------------- | ------------------------------------------------------------- |
| `pnpm run dev`                     | `turbo run dev --parallel` — starts `packages/app` on :3000   |
| `pnpm run build`                   | `turbo run build` — rspack production build of `packages/app` |
| `pnpm run typecheck`               | `turbo run typecheck` — `tsc --noEmit` across workspaces      |
| `pnpm --filter @taskwell/app test` | Jest unit tests (React Testing Library) for the app           |
| `pnpm install`                     | Installs workspace deps                                       |

## Notes

- `@taskwell/ui` resolves as a pnpm workspace package; no symlink or custom rspack alias is required.
- `@config` path alias resolves to `packages/app/src/config` — see `packages/app/src/config/README.md` for the `getConfigValue` helper.
