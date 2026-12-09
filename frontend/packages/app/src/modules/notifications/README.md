# Notifications Module

Feature domain for notifications: list, mark read/unread, and delete notifications, pushed in real time via WebSocket.

## Exports (from `src/modules/notifications/index.ts`)

| Export              | Description                                |
| ------------------- | ------------------------------------------ |
| `DEFAULT_PAGE_SIZE` | Default page size for notification list    |
| `PAGE_SIZE_OPTIONS` | Available page sizes (`[10, 20, 50, 100]`) |
| `* from './list'`   | Notification list page, slice, saga, types |

## Internal layout

```
src/modules/notifications/
  index.ts            # public barrel (re-exports only)
  _consts/            # constants (DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS)
  _types/             # TypeScript types
  _api/               # API service functions (axios)
  _slices/            # Redux Toolkit slice + barrel
  _sagas/             # Redux sagas + barrel
  _ui/                # Presentational components
  _utils/             # Helper functions
  list/               # Notification list feature submodule
```

## Conventions

- Slice name: `@notifications/notifications`; actions: `request` / `success` / `failure`.
- All `index.ts` files are pure re-export barrels — never implementation logic.
- Register slice in `src/store/store.ts` via spread.
- Compose saga in `src/sagas/rootSaga.ts`.

## API

Calls the notification-service REST API at `BASE_API_URL/api/notifications` (through the API gateway) via axios, authenticated with the access token.
See `backend/notification-service/README.md` for the backend contract.

Real-time updates arrive via the WebSocket module (`WEBSOCKET_BASE_URL + '/api/notifications/ws'`).
