import { eventChannel, END } from 'redux-saga';
import { call, delay, put, take } from 'redux-saga/effects';
import { websocketSlice } from '@modules/websocket/_slices';
import { notify } from '../_utils/websocketSubscriptions';
import {
  WS_PATH,
  WS_CLOSE,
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
  const url =
    typeof import.meta !== 'undefined'
      ? (import.meta as unknown as { env?: Record<string, string | undefined> })
          .env?.WEBSOCKET_BASE_URL
      : undefined;
  if (!url) {
    throw new Error('WEBSOCKET_BASE_URL environment variable is required');
  }
  return url;
}

function createNotificationsWSChannel(url: string) {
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

export function* watchWebSocket(): Generator<any, void, any> {
  const url = getWsUrl() + WS_PATH;

  if (typeof WebSocket === 'undefined') {
    return;
  }

  let backoffMs = RECONNECT_BASE_MS;
  let failCount = 0;
  while (true) {
    let channel;
    try {
      channel = yield call(createNotificationsWSChannel, url);
    } catch {
      yield put(websocketSlice.actions.wsError('WebSocket connection error.'));
      failCount += 1;
      if (failCount >= MAX_RECONNECT_ATTEMPTS) {
        return;
      }
      yield delay(backoffMs);
      backoffMs = Math.min(backoffMs * 2, MAX_RECONNECT_MS);
      continue;
    }

    let shouldReconnect = false;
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
            return;
          }
          shouldReconnect = true;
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
            return;
          }
          shouldReconnect = true;
          break;
        }
        failCount = 0;
        const event = extractEvent(message);
        notify(event, message);
      }
    } finally {
      yield call([channel, channel.close]);
    }

    if (!shouldReconnect) {
      failCount += 1;
      if (failCount >= MAX_RECONNECT_ATTEMPTS) {
        yield put(
          websocketSlice.actions.wsError(
            'WebSocket connection failed: stopping reconnection.',
          ),
        );
        return;
      }
    }

    yield delay(backoffMs);
    backoffMs = Math.min(backoffMs * 2, MAX_RECONNECT_MS);
  }
}
