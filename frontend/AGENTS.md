# Taskwell Frontend — Modularized Architecture Conventions

This document describes the modules/submodules architecture used by the Taskwell frontend (`packages/app/src`). Future edits should follow these conventions.

## Directory structure

### Top-level `src/` directories (no underscore prefix)

```
src/
  app/          # Shell layout components
  api/          # Shared axios client
  types/        # Shared TypeScript types
  slices/       # Shared Redux slices (cross-domain)
  sagas/        # Shared/root sagas
  consts/       # Shared constants
  hooks/        # Shared custom React hooks
  config/       # Configuration
  store/        # Redux store, rootSaga
  ui/           # Shared primitive UI components (Header, ...)
  utils/        # Shared helpers
  modules/      # Feature domains: tasks, themes, ...
  themes/       # Theme domain module
  index.tsx     # App entry point (may call render() directly)
  App.tsx       # Root component
```

### Module-internal directories (underscore prefix)

Inside `src/modules/<domain>/` and `src/modules/<domain>/<feature>/`:

```
_modules/<domain>/
  _types/     # TypeScript types and interfaces
  _api/       # API service functions
  _slices/    # Redux Toolkit slices + barrel
  _sagas/     # Redux sagas + barrel
  _ui/        # Presentational components
  _utils/     # Helper functions
  _consts/    # Constants (UPPER_SNAKE_CASE)
  _hooks/     # Module-specific custom hooks
  _styles/    # Module-specific styles
  <feature>/  # Feature submodule (create, details, table, ...)
    _types/
    _slices/
    _sagas/
    _ui/
    Page.tsx / Modal.tsx / etc.
    index.ts  # barrel - re-exports only
  index.ts    # module-level barrel (optional)
```

## Conventions

- **`index.ts` / `index.tsx` files are pure re-export barrels only** — never implementation logic.
- **Components contain mostly presentational logic only.** Types → `_types/`, constants → `_consts/` (UPPER_SNAKE_CASE), utilities → `_utils/`, hooks → `_hooks/`.
- **Redux slice actions:** `request` / `success` / `failure`; slice names `@<domain>/<feature>` (e.g. `@tasks/tasks`).
- **Slices barrel:** each module's `_slices/index.ts` exports a `<domain>Slices` object mapping slice name keys to reducers.
- **Root reducer registration:** module slices registered in `src/store/store.ts` via spread (`...tasksSlices`, `...themesSlices`).
- **Path aliases:** `@/*`, `@modules/*`, `@store/*`, `@ui/*`, `@api/*`, `@slices/*`, `@sagas/*`, `@types/*`, `@consts/*`, `@hooks/*`, `@config/*`, `@utils/*`.

## Adding a new feature module

1. Create `src/modules/<domain>/{_types,_api,_slices,_sagas,_ui,_utils,_consts}/`.
2. Slice name: `@<domain>/<feature>`; actions: `request` / `success` / `failure`.
3. Export `<domain>Slices = { '@<domain>/<feature>': reducer }` from `_slices/index.ts`.
4. Register via spread in `src/store/store.ts`.
5. Compose the saga in `src/sagas/rootSaga.ts`.
6. All `index.ts` / `index.tsx` files are pure re-export barrels — never implementation logic.

## Tech stack

- Build/bundler: **rspack** (`rspack.config.js`, dev server via `@rspack/dev-server`)
- Framework: **React 19**, **React Router**, **Redux Toolkit** + **redux-saga**
- Styling: **Tailwind CSS** + CSS Modules
- API: **axios**, base URL from `import.meta.env.BASE_API_URL` (fallback `http://localhost:8080`)
- Package manager: **pnpm@12.15.0** (pnpm workspace)
- Monorepo: **Turborepo** (`turbo.json`)

## Install / build / run

| Task             | Command                           | Notes                       |
| ---------------- | --------------------------------- | --------------------------- |
| Install deps     | `pnpm install`                    | Uses pnpm workspace         |
| Start dev server | `pnpm --filter @taskwell/app dev` | `rspack serve` on port 3000 |
| Production build | `pnpm build`                      | `turbo run build`           |
| Typecheck        | `pnpm typecheck`                  | `turbo run typecheck`       |
