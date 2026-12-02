# WebSocket Module

## Purpose

The websocket module establishes and maintains a connection to the Taskwell notification WebSocket, distributes incoming server events to interested parts of the app, and persists connection errors in Redux. It is responsible for the real-time notification feed used by the notifications UI.

## Exports (from `src/modules/websocket/index.ts`)

- `watchWebSocket` — Redux saga that opens the WebSocket, reads messages, routes them through the event subscriber registry, and handles reconnection.
- `useWebSocketEvent` — React hook that subscribes a handler to a websocket event name (or to all events when `undefined`).
- `websocketSlice` — Redux Toolkit slice storing the connection error state (`WebsocketState.error`).
- `WebsocketState` — TypeScript type of the slice state (`{ error: string | null }`).

## Required environment variable

- `WEBSOCKET_BASE_URL` — the base URL of the WebSocket server. It is **required**, there is **no fallback**. `getWsUrl()` throws `Error('WEBSOCKET_BASE_URL environment variable is required')` when it is missing. The full socket URL is `WEBSOCKET_BASE_URL + '/api/notifications/ws'`.

The variable is injected at build time via `rspack.config.js` (DefinePlugin/env) and must be defined in `.env`.

## Reconnect behavior

The `watchWebSocket` saga reconnects with exponential backoff:

- Base delay: `RECONNECT_BASE_MS` = 1000 ms (1s)
- Each failed attempt doubles the delay: 1s, 2s, 4s, 8s, …
- The delay is capped at `MAX_RECONNECT_MS` = 30000 ms (30s)
- After `MAX_RECONNECT_ATTEMPTS` = 10 consecutive failures, the saga stops and persists a final error via `websocketSlice.actions.wsError`.

## How it wires into the app

1. `App` (`src/App.tsx`) renders `<NotificationsWebSocketListener />` alongside `<ToastStack />` inside `PageLayout`, so the listener is mounted for the whole application.
2. `NotificationsWebSocketListener` (`src/modules/notifications/_ui/NotificationsWebSocketListener/NotificationsWebSocketListener.tsx`) calls `useWebSocketEvent(undefined, handler)` to subscribe to **all** websocket events. When a message has a numeric `id`, it is dispatched as a notification through `notificationsSlice.actions.addNotification`, which surfaces it in the toast stack.

## Module layout

```
src/modules/websocket/
  index.ts            # public barrel: watchWebSocket, useWebSocketEvent, websocketSlice, WebsocketState
  _consts/websocket.ts   # WS_PATH, WS_CLOSE, RECONNECT_BASE_MS, MAX_RECONNECT_MS, MAX_RECONNECT_ATTEMPTS
  _hooks/useWebSocketEvent.ts  # React hook around the event subscriber registry
  _sagas/websocketSaga.ts   # watchWebSocket saga (connection, reconnection, message dispatch)
  _slices/websocket.ts   # websocketSlice + WebsocketState
  _utils/websocketSubscriptions.ts  # named + global event subscriber registry
```
