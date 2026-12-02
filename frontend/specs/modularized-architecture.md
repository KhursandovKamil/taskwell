# Spec: Modularized Frontend Architecture for Taskwell

## Problem Statement

The Taskwell frontend (`packages/app/src`) uses a flat, non-modularized structure. All Redux slices, types, API client, sagas, and components live at the top level under directories like `_slices/`, `_types/`, `api/`, `sagas/`, and `components/`. Components bundle presentational logic with types, constants, validators, and formatters, making them hard to reuse and test. There is no domain boundary, so adding future modules (users, notifications, themes) would further pollute the flat structure. The scaffold skills (`spa-scaffold`, `mfe-scaffold`) do not define this modularized architecture by default and omit `_utils`. There is no project-level `frontend/AGENTS.md` capturing these conventions.

## Solution

Restructure the frontend into a modules/submodules architecture modeled after the `tasks-app` reference and `hostaway/dashboard-v3/modules/example`. Top-level source directories use no underscore prefix; inside each domain module and feature submodule, underscore-prefixed directories (`_ui`, `_consts`, `_hooks`, `_slices`, `_types`, `_api`, `_sagas`) hold concerns. Components contain only presentational logic; types, constants, and utilities move into `_types`, `_consts`, and `_utils`. All `index.ts`/`index.tsx` files are pure re-export barrels. Slices use `request`/`success`/`failure` actions with `@<domain>/<feature>` names. Path aliases are added to `tsconfig.json`. A new `engineering/frontend/module` skill codifies this convention by default, and `spa-scaffold`/`mfe-scaffold` are updated to reference it and include `_utils`. A project-level `frontend/AGENTS.md` documents conventions for future edits.

## User Stories

1. As a frontend developer, I want the app organized by feature domain (`modules/tasks/`, `modules/themes/`) so I can locate code by domain rather than by technical concern.
2. As a frontend developer, I want each domain module to contain `_types`, `_api`, `_slices`, `_sagas`, `_ui`, `_utils`, `_consts` so concerns are separated consistently.
3. As a frontend developer, I want each feature submodule (`create`, `details`, `table`) to be self-contained with its own `_types`, `_slices`, `_sagas`, `_ui` so I can add users, notifications, etc. without touching the tasks module.
4. As a frontend developer, I want components to contain only presentational/render logic so they are easier to read, test, and reuse.
5. As a frontend developer, I want types in `_types`, constants in `_consts`, and utilities in `_utils` so non-component logic is not trapped inside component files.
6. As a frontend developer, I want `index.ts`/`index.tsx` files to be pure re-export barrels so each module's public API is explicit and circular imports are avoided.
7. As a frontend developer, I want Redux slice actions to follow `request`/`success`/`failure` with slice names `@<domain>/<feature>` so Redux DevTools are readable and consistent across modules.
8. As a frontend developer, I want `createTaskOpen` UI state moved out of the Redux slice into local component state so UI-only state does not pollute the global store.
9. As a frontend developer, I want path aliases (`@modules/*`, `@utils/*`, `@consts/*`, `@api/*`, `@ui/*`, `@slices/*`, `@sagas/*`, `@types/*`, `@hooks/*`, `@config/*`, `@store/*`) configured so imports are concise and stable under refactors.
10. As a frontend developer, I want the `module` scaffold skill to define the modules/submodules convention as default for new projects so all future frontends are consistent.
11. As a frontend developer, I want `spa-scaffold` and `mfe-scaffold` to include `_utils` and reference the `module` skill so new projects adopt the convention.
12. As a frontend developer, I want a project-level `frontend/AGENTS.md` so future edits follow the documented conventions.

## Implementation Decisions

### New skill: `engineering/frontend/module`

Codifies the modules/submodules architecture convention:

- Top-level `src/` directories: no underscore prefix (`app/`, `api/`, `types/`, `slices/`, `sagas/`, `consts/`, `hooks/`, `config/`, `store/`, `ui/`, `utils/`, `modules/`)
- Inside `src/modules/<domain>/` and `src/modules/<domain>/<feature>/`: underscore-prefixed directories (`_ui`, `_consts`, `_hooks`, `_slices`, `_types`, `_api`, `_sagas`)
- All `index.ts`/`index.tsx` files = pure re-export barrels only — never implementation logic
- Redux slice actions: `request`/`success`/`failure`; slice names `@<domain>/<feature>`
- Exported constants: `UPPER_SNAKE_CASE`
- Components presentational-only; types→`_types`, consts→`_consts`, utils→`_utils`, hooks→`_hooks`
- Slices barrel: each module's `_slices/index.ts` exports a `<domain>Slices` object mapping slice name keys to reducers
- Root reducer registration: module slices registered in `src/store/store.ts` via spread (`...tasksSlices`, `...themesSlices`)
- Path aliases: `@/*`, `@modules/*`, `@store/*`, `@ui/*`, `@api/*`, `@slices/*`, `@sagas/*`, `@types/*`, `@consts/*`, `@hooks/*`, `@config/*`, `@utils/*`

### Scaffold skill updates

- `spa-scaffold/SKILL.md`: references `module` skill, added `_utils` to module-internal directory list, describes modularized architecture as default for new projects
- `mfe-scaffold/SKILL.md`: references `module` skill, added `_utils/` to created file list

### Project conventions

- Created `frontend/AGENTS.md` documenting directory structure, conventions, adding new feature modules, tech stack, and install/build/run commands

### Source restructure (deferred to separate session — driven by this spec)

Planned changes to `packages/app/src` (not yet implemented):

- Top-level `src/` directories (no underscore prefix): `index.tsx`, `App.tsx`, `ui/`, `api/`, `types/`, `sagas/`, `consts/`, `hooks/`, `config/`, `store.ts`, `themes/`, `modules/`
- `Header` moves into `src/ui/Header.tsx` (shared shell)
- `StatusBadge` stays within tasks domain: `modules/tasks/_ui/StatusBadge/`
- `CreateTaskForm` moves into `modules/tasks/create/_ui/`
- `TaskPopup` moves into `modules/tasks/details/_ui/`
- `TasksTable` moves into `modules/tasks/table/_ui/`
- `uiSlice` removed; `createTaskOpen` becomes local state in `App` (passed to `Header` via the create-task button)
- `tasksSlice` renamed to slice name `@tasks/tasks`; kept in `modules/tasks/_slices/`
- `themes` becomes a separate domain module `modules/themes/` with `_types`, `_consts`, `_utils`, `_hooks`, `_slices`, `_sagas`, `_ui`, `_styles`
- Store registers domain slices via spread: `...tasksSlices`, `...themesSlices`
- Root saga composes `taskSaga()` and `watchSetTheme()`
- Path aliases added to `tsconfig.json`
- Old flat directories removed: `_slices/`, `_types/`, `api/`, `sagas/`, `components/` at top level
- All imports updated to use path aliases and new module locations

## Testing Decisions

- Test external behavior only (rendering, user interactions, API round-trips via the existing axios seam), not implementation details (internal reducer shape, private helper functions)
- Prior art: existing `*.test.*` files in `tasks-app` (`modules/notifications/notification.test.tsx`, `modules/users/_ui/Avatar/Avatar.test.tsx`, `modules/tasks/list/_ui/TaskFilter.test.tsx`, `src/app/App.test.tsx`) use Jest + React Testing Library. Note: `jest` is not installed in taskwell frontend currently, so test files can be added but may not run until `jest` is enabled — consistent with the existing known gap
- No new testing seams are introduced; the existing `apiClient` axios seam and Redux store seam are reused

## Out of Scope

- Installing/configuring Jest or writing actual test files (test infrastructure gap noted separately)
- Backend changes (tasks-platform API remains at `http://localhost:8080`)
- Moving shared presentational primitives (Button, InputText, Modal, Table, etc.) from `@taskwell/ui` design-system package — they remain imported from `@taskwell/ui`
- Users and notifications modules (future work enabled by this structure, not built now)

## Further Notes

- Conventions observed in `~/projects/tasks-app/src/AGENTS.md`, `~/projects/tasks-app/src/modules/AGENTS.md`, and `~/projects/hostaway/dashboard-v3/modules/example`
- This spec drives the source restructure in a separate implementation session
