import { eventChannel, END } from 'redux-saga';
import { call, put, take } from 'redux-saga/effects';
import { addNotification, wsError } from '@modules/notifications/_slices';
import type { NotificationDTO } from '@modules/notifications/_types';

declare const __WS_BASE_URL: string | undefined;

const WS_PATH = '/api/notifications/ws';

function getNotificationsWSUrl(): string {
  return typeof __WS_BASE_URL !== 'undefined' ? __WS_BASE_URL : 'ws://localhost:8080';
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
        emit(JSON.parse(event.data) as NotificationDTO);
      } catch (error) {
        emit({ error });
      }
    };
    socket.onerror = () => {
      emit({ error: new Error('WebSocket error') });
    };
    socket.onclose = () => {
      emit(END);
    };
    return () => {
      socket.close();
    };
  });
}

export function* watchNotificationsWS(): Generator<any, void, any> {
  const url = getNotificationsWSUrl() + WS_PATH;
  const channel = yield call(createNotificationsWSChannel, url);
  try {
    while (true) {
      const message = yield take(channel);
      if (message === END) {
        return;
      }
      if (message && typeof message === 'object' && 'error' in message) {
        yield put(wsError('WebSocket connection error.'));
        continue;
      }
      yield put(addNotification(message));
    }
  } finally {
    yield call([channel, channel.close]);
  }
}
