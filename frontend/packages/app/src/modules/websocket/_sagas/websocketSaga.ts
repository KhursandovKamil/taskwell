import { eventChannel, END } from 'redux-saga';
import { call, delay, put, take } from 'redux-saga/effects';
import { websocketSlice } from '@modules/websocket/_slices';
import { notify } from '../_utils/websocketSubscriptions';

declare const __WS_BASE_URL: string | undefined;

const WS_PATH = '/api/notifications/ws';
const WS_CLOSE = 'WS_CLOSE';
const RECONNECT_BASE_MS = 1000;
const MAX_RECONNECT_MS = 30000;
const MAX_RECONNECT_ATTEMPTS = 10;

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
  if (typeof __WS_BASE_URL !== 'undefined') {
    return __WS_BASE_URL;
  }
  if (typeof window !== 'undefined' && window.location) {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}`;
  }
  return 'ws://localhost:8080';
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
          yield put(websocketSlice.actions.wsError('WebSocket connection error.'));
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
        if (message && typeof message === 'object' && message.type === WS_CLOSE) {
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
