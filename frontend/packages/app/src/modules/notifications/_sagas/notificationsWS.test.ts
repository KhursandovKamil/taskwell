import { waitFor } from '@testing-library/react';
import { runSaga } from 'redux-saga';
import { call, delay, put, take } from 'redux-saga/effects';
import { watchNotificationsWS } from './notificationsWS';
import { addNotification, wsError } from '@modules/notifications/_slices';

jest.mock('redux-saga/effects', () => {
  const actual = jest.requireActual('redux-saga/effects');
  return { ...actual, delay: jest.fn() };
});

const mockedDelay = delay as jest.Mock;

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

  closeSocket(code = 0, reason = '') {
    this.onclose?.(new CloseEvent('close', { code, reason }) as unknown as CloseEvent);
  }
}

let socket: MockWebSocket | null = null;
let task: any = null;
const originalWebSocket = (globalThis as any).WebSocket;

beforeEach(() => {
  socket = null;
  dispatched.length = 0;
  mockedDelay.mockClear();
  delete (globalThis as any).__WS_BASE_URL;
  Object.defineProperty(window, 'location', {
    writable: true,
    configurable: true,
    value: { protocol: 'http:', host: 'localhost:8080' },
  });
  (globalThis as any).WebSocket = function (url: string) {
    socket = new MockWebSocket(url);
    return socket;
  } as any;
});

afterEach(() => {
  task?.cancel();
  task = null;
  socket = null;
  mockedDelay.mockClear();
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
    task = runSaga({ dispatch, getState: () => ({}) }, watchNotificationsWS);
    await Promise.resolve();
    expect(socket).not.toBeNull();
    expect(socket!.url).toBe('ws://localhost:8080/api/notifications/ws');
    socket!.closeSocket();
    await Promise.resolve();
  });

  it('dispatches addNotification when a new notification arrives', async () => {
    task = runSaga({ dispatch, getState: () => ({}) }, watchNotificationsWS);
    await Promise.resolve();

    socket!.receive(JSON.stringify(notification));
    await waitFor(() =>
      expect(dispatched).toContainEqual(addNotification(notification)),
    );

    socket!.closeSocket();
    await Promise.resolve();
  });

  it('dispatches wsError when the socket errors', async () => {
    task = runSaga({ dispatch, getState: () => ({}) }, watchNotificationsWS);
    await Promise.resolve();

    socket!.fail();
    await waitFor(() =>
      expect(dispatched).toContainEqual(wsError('WebSocket connection error.')),
    );

    socket!.closeSocket();
    await Promise.resolve();
  });

  it('dispatches wsError when a message is not valid JSON', async () => {
    task = runSaga({ dispatch, getState: () => ({}) }, watchNotificationsWS);
    await Promise.resolve();

    socket!.receive('not-json');
    await waitFor(() =>
      expect(dispatched).toContainEqual(wsError('WebSocket connection error.')),
    );

    socket!.closeSocket();
    await Promise.resolve();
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

  it('reconnects with backoff after the socket closes', async () => {
    task = runSaga({ dispatch, getState: () => ({}) }, watchNotificationsWS);
    await Promise.resolve();
    const firstSocket = socket;
    expect(firstSocket).not.toBeNull();

    firstSocket!.closeSocket();
    await waitFor(() => expect(socket).not.toBe(firstSocket));
    expect(socket).not.toBeNull();
    expect(socket!.url).toBe('ws://localhost:8080/api/notifications/ws');
    expect(mockedDelay).toHaveBeenCalledWith(1000);

    const secondSocket = socket;
    secondSocket!.closeSocket();
    await waitFor(() => expect(socket).not.toBe(secondSocket));
    expect(mockedDelay).toHaveBeenLastCalledWith(2000);
  });

  it('does not crash when WebSocket construction throws', async () => {
    const Constructor = (globalThis as any).WebSocket;
    (globalThis as any).WebSocket = function () {
      throw new Error('boom');
    } as any;

    task = runSaga({ dispatch, getState: () => ({}) }, watchNotificationsWS);
    await waitFor(() =>
      expect(dispatched).toContainEqual(wsError('WebSocket connection error.')),
    );

    (globalThis as any).WebSocket = Constructor;
    task.cancel();
    task = null;
  });

  it('reconnects with a new socket when the socket errors', async () => {
    task = runSaga({ dispatch, getState: () => ({}) }, watchNotificationsWS);
    await Promise.resolve();
    const firstSocket = socket;
    expect(firstSocket).not.toBeNull();

    firstSocket!.fail();
    await waitFor(() => expect(socket).not.toBe(firstSocket));
    expect(socket).not.toBeNull();
    expect(socket!.url).toBe('ws://localhost:8080/api/notifications/ws');
    expect(mockedDelay).toHaveBeenCalledWith(1000);

    socket!.closeSocket();
    await Promise.resolve();
  });

  it('stops reconnecting after 10 consecutive failures', async () => {
    task = runSaga({ dispatch, getState: () => ({}) }, watchNotificationsWS);
    await Promise.resolve();

    for (let i = 1; i <= 9; i++) {
      const previous = socket;
      socket!.fail();
      await waitFor(() => expect(socket).not.toBe(previous));
    }

    const lastSocket = socket;
    socket!.fail();
    await waitFor(() =>
      expect(dispatched).toContainEqual(
        wsError('WebSocket connection failed: stopping reconnection.'),
      ),
    );

    expect(socket).toBe(lastSocket);
    task.cancel();
    task = null;
  });

  it('connects to wss when served over https', async () => {
    Object.defineProperty(window, 'location', {
      writable: true,
      configurable: true,
      value: { protocol: 'https:', host: 'example.com' },
    });

    task = runSaga({ dispatch, getState: () => ({}) }, watchNotificationsWS);
    await Promise.resolve();
    expect(socket).not.toBeNull();
    expect(socket!.url).toBe('wss://example.com/api/notifications/ws');
    socket!.closeSocket();
    await Promise.resolve();
  });

  it('uses __WS_BASE_URL global override instead of window.location', async () => {
    (globalThis as any).__WS_BASE_URL = 'ws://custom-host:9090';

    task = runSaga({ dispatch, getState: () => ({}) }, watchNotificationsWS);
    await Promise.resolve();
    expect(socket).not.toBeNull();
    expect(socket!.url).toBe('ws://custom-host:9090/api/notifications/ws');
    socket!.closeSocket();
    await Promise.resolve();
  });

  it('surfaces close code and reason in the final wsError after max attempts', async () => {
    task = runSaga({ dispatch, getState: () => ({}) }, watchNotificationsWS);
    await Promise.resolve();

    for (let i = 1; i <= 10; i++) {
      const previous = socket;
      socket!.closeSocket(1006, 'abnormal closure');
      if (i < 10) {
        await waitFor(() => expect(socket).not.toBe(previous));
      }
    }

    const lastSocket = socket;
    await waitFor(() =>
      expect(dispatched).toContainEqual(
        wsError(
          'WebSocket connection failed (code 1006): abnormal closure Stopping reconnection.',
        ),
      ),
    );

    expect(socket).toBe(lastSocket);
    expect(dispatched).toContainEqual(
      expect.objectContaining({
        payload: expect.stringContaining('1006'),
      }),
    );
    expect(dispatched).toContainEqual(
      expect.objectContaining({
        payload: expect.stringContaining('abnormal closure'),
      }),
    );
    task.cancel();
    task = null;
  });
});
