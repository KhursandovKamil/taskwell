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

export function* connectWebSocket(): Generator<any, void, any> {
  const url = getWsUrl() + WS_PATH;

  if (typeof WebSocket === 'undefined') {
    return;
  }

  let backoffMs = RECONNECT_BASE_MS;
  let failCount = 0;

  while (true) {
    let channel;

    try {
      channel = yield call(createEventChannel, url);
    } catch {
      yield put(websocketSlice.actions.wsError('WebSocket connection error.'));

      failCount += 1;

      if (failCount >= MAX_RECONNECT_ATTEMPTS) {
        yield delay(MAX_RECONNECT_MS);

        failCount = 0;
        backoffMs = RECONNECT_BASE_MS;

        continue;
      }

      yield delay(backoffMs);

      backoffMs = Math.min(backoffMs * 2, MAX_RECONNECT_MS);

      continue;
    }

    let exhausted = false;
    try {
      while (true) {
        const message = yield take(channel);

        if (message && typeof message === 'object' && 'error' in message) {
          yield put(
            websocketSlice.actions.wsError('WebSocket connection error.'),
          );

          failCount += 1;

          if (failCount >= MAX_RECONNECT_ATTEMPTS) {
            yield put(
              websocketSlice.actions.wsError(
                'WebSocket connection failed: stopping reconnection.',
              ),
            );

            exhausted = true;

            break;
          }

          break;
        }

        if (
          message &&
          typeof message === 'object' &&
          message.type === WS_CLOSE
        ) {
          const { code, reason } = message;

          failCount += 1;

          if (failCount >= MAX_RECONNECT_ATTEMPTS) {
            yield put(
              websocketSlice.actions.wsError(
                `WebSocket connection failed (code ${code}): ${reason} Stopping reconnection.`,
              ),
            );

            exhausted = true;

            break;
          }

          break;
        }

        if (
          message &&
          typeof message === 'object' &&
          message.type === WS_OPEN
        ) {
          failCount = 0;
          backoffMs = RECONNECT_BASE_MS;

          continue;
        }

        failCount = 0;

        const event = extractEvent(message);

        notify(event, message);
      }
    } finally {
      yield call([channel, channel.close]);
    }

    if (exhausted) {
      yield delay(MAX_RECONNECT_MS);

      failCount = 0;
      backoffMs = RECONNECT_BASE_MS;

      continue;
    }

    yield delay(backoffMs);

    backoffMs = Math.min(backoffMs * 2, MAX_RECONNECT_MS);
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
