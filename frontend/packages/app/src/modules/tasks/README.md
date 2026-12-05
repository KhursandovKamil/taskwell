# Tasks Module

Feature domain for task management: create, view, update, delete tasks with checklist items, plus task board and table views.

## Exports (from `src/modules/tasks/index.ts`)

| Export                                                      | Description                          |
| ----------------------------------------------------------- | ------------------------------------ |
| `tasksSlice`                                                | Redux Toolkit slice (`@tasks/tasks`) |
| `TasksState`, `TasksQueryParams`                            | TypeScript types                     |
| `toTaskListDTO`                                             | DTO mapper                           |
| `tasksSaga`                                                 | Redux saga for async task operations |
| `StatusBadge`, `StatusBadgeProps`                           | Status badge UI component            |
| `CreateTaskForm`, `CreateTaskValues`, `CreateTaskFormProps` | Create-task form                     |
| `TaskPopup`, `TaskPopupProps`                               | Task details popup                   |
| `TasksTable`                                                | Tasks table view                     |

## Internal layout

```
src/modules/tasks/
  index.ts            # public barrel (re-exports only)
  _consts/            # constants (UPPER_SNAKE_CASE)
  _types/             # TypeScript types + DTO mappers
  _api/               # API service functions (axios)
  _slices/            # Redux Toolkit slice + barrel
  _sagas/             # Redux sagas + barrel (tasksSaga)
  _ui/                # Presentational components (StatusBadge, ...)
  create/             # CreateTaskForm feature submodule
  details/            # TaskPopup feature submodule
  table/              # TasksTable feature submodule
  board/              # Task board view
```

## Conventions

- Slice name: `@tasks/tasks`; actions: `request` / `success` / `failure`.
- All `index.ts` files are pure re-export barrels — never implementation logic.
- Register slice in `src/store/store.ts` via spread (`...tasksSlices`).
- Compose saga in `src/sagas/rootSaga.ts`.

## API

Calls the task-service REST API at `BASE_API_URL/api/tasks` via axios.
See `backend/task-service/README.md` for the backend contract.
