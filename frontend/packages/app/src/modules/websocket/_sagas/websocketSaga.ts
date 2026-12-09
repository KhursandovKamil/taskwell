import { eventChannel, END } from 'redux-saga';
import { call, delay, put, race, take } from 'redux-saga/effects';
import { getConfigValue } from '@config';
import { authSlice } from '@modules/auth/_slices';
import { websocketSlice } from '@modules/websocket/_slices';
import { notify } from '../_utils/subscriptions';
import {
  WS_PATH,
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

function getWsUrl(): string {
  return getConfigValue('WEBSOCKET_BASE_URL');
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
      emit({ error: new Error(`WebSocket error connecting to ${url}`) });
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
  const url = getWsUrl() + WS_PATH;

  if (typeof WebSocket === 'undefined') {
    return;
  }

  const backoff = { delayMs: RECONNECT_BASE_MS, failCount: 0 };

  while (true) {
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
