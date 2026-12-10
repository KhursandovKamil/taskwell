# WebSocket Module

## Purpose

The websocket module establishes and maintains a connection to the Taskwell notification WebSocket, distributes incoming server events to interested parts of the app, and persists connection errors in Redux. It is responsible for the real-time notification feed used by the notifications UI.

## Exports (from `src/modules/websocket/index.ts`)

- `watchWebSocket` — Redux saga gated on auth: it waits for `authSlice.actions.sessionRestored` or `loginSuccess`, then opens a single WebSocket, reads messages, routes them through the event subscriber registry, and handles reconnection. The connection is closed on `authSlice.actions.logout` and is not reopened until the next `sessionRestored`/`loginSuccess`.
- `useWebSocketEvent` — React hook that subscribes a handler to a websocket event name (or to all events when `undefined`).
- `websocketSlice` — Redux Toolkit slice storing the connection error state (`WebsocketState.error`).
- `WebsocketState` — TypeScript type of the slice state (`{ error: string | null; messages: NotificationEvent[] }`).

## Required environment variable

- `WEBSOCKET_BASE_URL` — the base URL of the WebSocket server. It is **required**, there is **no fallback**. The saga reads it with `getConfigValue('WEBSOCKET_BASE_URL')`. The full socket URL is `WEBSOCKET_BASE_URL + '/api/notifications/ws'`.

## Authentication

Browsers cannot set an `Authorization` header on a WebSocket, so the access token is sent as a query parameter:

- The URL is `WEBSOCKET_BASE_URL + WS_PATH + '?' + WS_TOKEN_PARAM + '=' + encodeURIComponent(token)`, where `WS_TOKEN_PARAM` = `access_token`. The token is read via `getAccessToken()` before every connection attempt, so a reconnect always uses the latest token.
- If there is no access token, no socket is opened: the saga dispatches `wsError('WebSocket access token is missing.')` and stops until the next `sessionRestored`/`loginSuccess`.
- Refresh before reconnecting:
  - If a connection fails, or closes before it stayed open for `HEALTHY_CONNECTION_MS` (including the gateway completing the upgrade and then closing with 1002 because the upstream rejected the token), the saga calls `refreshAccessToken(refreshClient)` after the backoff delay and before the next attempt.
  - `refreshAccessToken` returns `null` for any failure (including network and 5xx errors). A `null` refresh does not wait again and does not stop reconnection: the saga connects with the existing token, which may still be valid. Each failed cycle takes exactly one backoff step.
  - The saga stops only when `getAccessToken()` is empty (session cleared), dispatching the missing-token error.
  - A connection that stayed open at least `HEALTHY_CONNECTION_MS` and then closed does not refresh the token, so a stale token costs one extra failed cycle before the refresh happens.
  - Logout during an in-flight refresh cancels the saga. `refreshAccessToken` discards the result of a refresh that was started before the logout, so the old token cannot reappear and a token from a later login is left untouched.
- The token is never included in dispatched actions or error messages.
- Tradeoff: a JWT in the URL can end up in server, proxy and gateway access logs. Those logs must not record the query string for `/api/notifications/ws`, and the token should stay short-lived.

The variable is injected at build time via `rspack.config.js` (DefinePlugin/env) and must be defined in `.env`.

## Reconnect behavior

The `watchWebSocket` saga reconnects with exponential backoff:

- Base delay: `RECONNECT_BASE_MS` = 1000 ms (1s)
- Each failed attempt doubles the delay: 1s, 2s, 4s, 8s, …
- The delay is capped at `MAX_RECONNECT_MS` = 30000 ms (30s)
- Backoff and the failure counter reset only when a connection stayed open for at least `HEALTHY_CONNECTION_MS` = 10000 ms before closing. Opening or receiving a message alone does not reset them, so a server that accepts and immediately closes cannot cause a tight reconnect loop.
- After `MAX_RECONNECT_ATTEMPTS` = 10 consecutive failed cycles (closes or errors without a healthy connection), the saga persists a final error via `websocketSlice.actions.wsError`, waits `MAX_RECONNECT_MS`, resets the counters and tries again, so an authenticated user is never left without a socket. Retrying stops only on logout. At most one connection exists at any time.
- Known limitation: a server that accepts the connection and closes it only after 10 s or more is treated as healthy, so the backoff resets to 1 s on every such close. A server closing at that cadence therefore produces a reconnect roughly every 11 s and never reaches the long retry.

## How it wires into the app

1. `App` (`src/App.tsx`) calls `useWebSocketListener()`, so the listener is mounted for the whole application.
2. `ToastStack` is rendered by `MainLayout` (`src/app/MainLayout.tsx`), not by `App`.
3. `useWebSocketListener` (`src/modules/websocket/_hooks/useWebSocketListener.ts`) calls `useWebSocketEvent(undefined, handler)` to subscribe to **all** websocket events. When a message has `id`, `entityType`, `entityId` and `eventName`, it is dispatched via `notificationsSlice.actions.addNotification`, which surfaces it in the toast stack.
4. `watchWebSocket` is started from the root saga and only connects after `sessionRestored`/`loginSuccess`.

## Module layout

```
src/modules/websocket/
  index.ts            # public barrel: watchWebSocket, useWebSocketEvent, websocketSlice, WebsocketState
  _consts/websocket.ts   # WS_PATH, WS_TOKEN_PARAM, WS_CLOSE, WS_OPEN, RECONNECT_BASE_MS, MAX_RECONNECT_MS, MAX_RECONNECT_ATTEMPTS, HEALTHY_CONNECTION_MS
  _hooks/useWebSocketEvent.ts  # React hook around the event subscriber registry
  _hooks/useWebSocketListener.ts  # subscribes to all events and dispatches notifications
  _sagas/websocketSaga.ts   # watchWebSocket saga (connection, reconnection, message dispatch)
  _slices/websocket.ts   # websocketSlice + WebsocketState
  _utils/subscriptions.ts  # named + global event subscriber registry
```
