import { eventChannel, END } from 'redux-saga';
import { call, delay, put, race, take } from 'redux-saga/effects';
import { getConfigValue } from '@config';
import { refreshClient } from '@api/client';
import { refreshAccessToken } from '@api/authInterceptors';
import { getAccessToken } from '@modules/auth/_api/authToken';
import { authSlice } from '@modules/auth/_slices';
import { websocketSlice } from '@modules/websocket/_slices';
import { notify } from '../_utils/subscriptions';
import {
  WS_PATH,
  WS_TOKEN_PARAM,
  WS_CLOSE,
  WS_OPEN,
  RECONNECT_BASE_MS,
  MAX_RECONNECT_MS,
  MAX_RECONNECT_ATTEMPTS,
  HEALTHY_CONNECTION_MS,
} from '../_consts';

function extractEvent(message: unknown): string | undefined {
  if (
    message &&
    typeof message === 'object' &&
    'event' in message &&
    typeof message.event === 'string'
  ) {
    return message.event;
  }

  return undefined;
}

function buildWsUrl(token: string): string {
  const base = getConfigValue('WEBSOCKET_BASE_URL') + WS_PATH;

  return `${base}?${WS_TOKEN_PARAM}=${encodeURIComponent(token)}`;
}

function createEventChannel(url: string) {
  return eventChannel<any>((emit) => {
    if (typeof WebSocket === 'undefined') {
      emit(END);
      return () => {};
    }

    const socket = new WebSocket(url);

    socket.onmessage = (event: MessageEvent) => {
      try {
        emit(JSON.parse(event.data));
      } catch (error) {
        emit({ error });
      }
    };

    socket.onopen = () => {
      emit({ type: WS_OPEN });
    };

    socket.onerror = () => {
      emit({ error: new Error('WebSocket error.') });
    };

    socket.onclose = (event: CloseEvent) => {
      emit({ type: WS_CLOSE, code: event.code, reason: event.reason });
    };

    return () => {
      socket.close();
    };
  });
}

interface BackoffState {
  delayMs: number;
  failCount: number;
}

function* waitBeforeReconnect(
  backoff: BackoffState,
  exhaustedMessage?: string,
): Generator<any, void, any> {
  backoff.failCount += 1;

  if (backoff.failCount >= MAX_RECONNECT_ATTEMPTS) {
    if (exhaustedMessage) {
      yield put(websocketSlice.actions.wsError(exhaustedMessage));
    }

    yield delay(MAX_RECONNECT_MS);

    backoff.failCount = 0;
    backoff.delayMs = RECONNECT_BASE_MS;

    return;
  }

  yield delay(backoff.delayMs);

  backoff.delayMs = Math.min(backoff.delayMs * 2, MAX_RECONNECT_MS);
}

export function* connectWebSocket(): Generator<any, void, any> {
  if (typeof WebSocket === 'undefined') {
    return;
  }

  const backoff = { delayMs: RECONNECT_BASE_MS, failCount: 0 };
  let refreshBeforeConnect = false;

  while (true) {
    if (refreshBeforeConnect) {
      refreshBeforeConnect = false;

      const refreshed = yield call(refreshAccessToken, refreshClient);

      if (!refreshed) {
        yield* waitBeforeReconnect(backoff);

        continue;
      }
    }

    const token = yield call(getAccessToken);

    if (!token) {
      yield put(
        websocketSlice.actions.wsError('WebSocket access token is missing.'),
      );

      return;
    }

    const url = buildWsUrl(token);

    let channel;

    try {
      channel = yield call(createEventChannel, url);
    } catch {
      yield put(websocketSlice.actions.wsError('WebSocket connection error.'));

      yield* waitBeforeReconnect(backoff);

      continue;
    }

    let closeInfo: { code: number; reason: string } | null = null;
    let openedAt: number | null = null;

    try {
      while (true) {
        const message = yield take(channel);

        if (message && typeof message === 'object' && 'error' in message) {
          yield put(
            websocketSlice.actions.wsError('WebSocket connection error.'),
          );

          break;
        }

        if (
          message &&
          typeof message === 'object' &&
          message.type === WS_CLOSE
        ) {
          const { code, reason } = message;

          closeInfo = { code, reason };

          break;
        }

        if (
          message &&
          typeof message === 'object' &&
          message.type === WS_OPEN
        ) {
          openedAt = Date.now();

          continue;
        }

        notify(extractEvent(message), message);
      }
    } finally {
      yield call([channel, channel.close]);
    }

    if (openedAt === null) {
      refreshBeforeConnect = true;
    }

    if (openedAt !== null && Date.now() - openedAt >= HEALTHY_CONNECTION_MS) {
      backoff.failCount = 0;
      backoff.delayMs = RECONNECT_BASE_MS;
    }

    yield* waitBeforeReconnect(
      backoff,
      closeInfo
        ? `WebSocket connection failed (code ${closeInfo.code}): ${closeInfo.reason} Stopping reconnection.`
        : 'WebSocket connection failed: stopping reconnection.',
    );
  }
}

export function* watchWebSocket(): Generator<any, void, any> {
  while (true) {
    yield take([
      authSlice.actions.sessionRestored.type,
      authSlice.actions.loginSuccess.type,
    ]);

    yield race({
      connection: call(connectWebSocket),
      logout: take(authSlice.actions.logout.type),
    });
  }
}
