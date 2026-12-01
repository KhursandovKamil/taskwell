import { waitFor } from '@testing-library/react';
import { runSaga } from 'redux-saga';
import { watchNotificationsWS } from './notificationsWS';
import { addNotification, wsError } from '@modules/notifications/_slices';

class MockWebSocket {
  url: string;
  onmessage: ((ev: MessageEvent) => void) | null = null;
  onerror: ((ev: Event) => void) | null = null;
  onclose: ((ev: CloseEvent) => void) | null = null;

  constructor(url: string) {
    this.url = url;
  }

  close() {}

  receive(data: string) {
    this.onmessage?.(new MessageEvent('message', { data }) as unknown as MessageEvent);
  }

  fail() {
    this.onerror?.(new Event('error') as unknown as Event);
  }

  closeSocket() {
    this.onclose?.(new CloseEvent('close') as unknown as CloseEvent);
  }
}

let socket: MockWebSocket | null = null;
const originalWebSocket = (globalThis as any).WebSocket;

beforeEach(() => {
  socket = null;
  dispatched.length = 0;
  (globalThis as any).WebSocket = function (url: string) {
    socket = new MockWebSocket(url);
    return socket;
  } as any;
});

afterEach(() => {
  socket = null;
  (globalThis as any).WebSocket = originalWebSocket;
});

const dispatched: any[] = [];
const dispatch = (action: any) => {
  dispatched.push(action);
};

const notification = {
  id: 1,
  entityType: 'task',
  entityId: 42,
  isRead: false,
  insertedOn: '2026-12-01T08:00:00Z',
  updatedOn: '2026-12-01T08:00:00Z',
  title: 'Task name',
  message: 'Task description',
  url: '/api/tasks/42',
};

describe('notifications WebSocket saga', () => {
  it('connects to WS_BASE_URL plus the notifications WS path', async () => {
    runSaga({ dispatch, getState: () => ({}) }, watchNotificationsWS).toPromise();
    await Promise.resolve();
    expect(socket).not.toBeNull();
    expect(socket!.url).toBe('ws://localhost:8080/api/notifications/ws');
    socket!.closeSocket();
  });

  it('dispatches addNotification when a new notification arrives', async () => {
    runSaga({ dispatch, getState: () => ({}) }, watchNotificationsWS).toPromise();
    await Promise.resolve();

    socket!.receive(JSON.stringify(notification));
    await waitFor(() =>
      expect(dispatched).toContainEqual(addNotification(notification)),
    );

    socket!.closeSocket();
  });

  it('dispatches wsError when the socket errors', async () => {
    runSaga({ dispatch, getState: () => ({}) }, watchNotificationsWS).toPromise();
    await Promise.resolve();

    socket!.fail();
    await waitFor(() =>
      expect(dispatched).toContainEqual(wsError('WebSocket connection error.')),
    );

    socket!.closeSocket();
  });

  it('dispatches wsError when a message is not valid JSON', async () => {
    runSaga({ dispatch, getState: () => ({}) }, watchNotificationsWS).toPromise();
    await Promise.resolve();

    socket!.receive('not-json');
    await waitFor(() =>
      expect(dispatched).toContainEqual(wsError('WebSocket connection error.')),
    );

    socket!.closeSocket();
  });

  it('does not crash when WebSocket is unavailable', async () => {
    delete (globalThis as any).WebSocket;
    try {
      await runSaga(
        { dispatch, getState: () => ({}) },
        watchNotificationsWS,
      ).toPromise();
    } finally {
      (globalThis as any).WebSocket = function (url: string) {
        socket = new MockWebSocket(url);
        return socket;
      } as any;
    }
    expect(dispatched).toEqual([]);
  });
});
