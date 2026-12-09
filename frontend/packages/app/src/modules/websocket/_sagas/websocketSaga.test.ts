import { waitFor } from '@testing-library/react';
import { runSaga, stdChannel } from 'redux-saga';
import { delay } from 'redux-saga/effects';
import { connectWebSocket, watchWebSocket } from './websocketSaga';
import { authSlice } from '@modules/auth/_slices';
import { notificationsSlice } from '@modules/notifications/_slices';
import { websocketSlice } from '@modules/websocket/_slices';
import { subscribe } from '../_utils/subscriptions';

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
    this.onmessage?.(
      new MessageEvent('message', { data }) as unknown as MessageEvent,
    );
  }

  fail() {
    this.onerror?.(new Event('error') as unknown as Event);
  }

  closeSocket(code = 0, reason = '') {
    this.onclose?.(
      new CloseEvent('close', { code, reason }) as unknown as CloseEvent,
    );
  }
}

let socket: MockWebSocket | null = null;
let task: any = null;
const originalWebSocket = (globalThis as any).WebSocket;
const unsubscriptions: (() => void)[] = [];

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
  unsubscriptions.forEach((unsubscribe) => unsubscribe());
  unsubscriptions.length = 0;

  mockedDelay.mockClear();
  (globalThis as any).WebSocket = originalWebSocket;
});

const dispatched: any[] = [];
const dispatch = (action: any) => {
  dispatched.push(action);
};

const websocketMessage = {
  id: 42,
  entityType: 'task',
  entityId: 42,
  eventName: 'created',
  isRead: false,
};

describe('websocket saga', () => {
  it('connects to WS_BASE_URL plus the notifications WS path', async () => {
    task = runSaga({ dispatch, getState: () => ({}) }, connectWebSocket);

    await Promise.resolve();

    expect(socket).not.toBeNull();
    expect(socket!.url).toBe('ws://localhost:8080/api/notifications/ws');
    socket!.closeSocket();

    await Promise.resolve();
  });

  it('does not dispatch addNotification on a message; notifies registry subscribers instead', async () => {
    const received: unknown[] = [];
    const unsubscribe = subscribe(undefined, (data) => {
      received.push(data);
    });

    unsubscriptions.push(unsubscribe);

    task = runSaga({ dispatch, getState: () => ({}) }, connectWebSocket);
    await Promise.resolve();

    socket!.receive(JSON.stringify(websocketMessage));

    await waitFor(() => expect(received).toEqual([websocketMessage]));

    expect(dispatched).not.toContainEqual(
      notificationsSlice.actions.addNotification(websocketMessage),
    );

    socket!.closeSocket();
    await Promise.resolve();
  });

  it('dispatches error when the socket errors', async () => {
    task = runSaga({ dispatch, getState: () => ({}) }, connectWebSocket);
    await Promise.resolve();

    socket!.fail();
    await waitFor(() =>
      expect(dispatched).toContainEqual(
        websocketSlice.actions.wsError('WebSocket connection error.'),
      ),
    );

    socket!.closeSocket();
    await Promise.resolve();
  });

  it('dispatches error when a message is not valid JSON', async () => {
    task = runSaga({ dispatch, getState: () => ({}) }, connectWebSocket);
    await Promise.resolve();

    socket!.receive('not-json');
    await waitFor(() =>
      expect(dispatched).toContainEqual(
        websocketSlice.actions.wsError('WebSocket connection error.'),
      ),
    );

    socket!.closeSocket();
    await Promise.resolve();
  });

  it('does not crash when WebSocket is unavailable', async () => {
    delete (globalThis as any).WebSocket;

    try {
      await runSaga(
        { dispatch, getState: () => ({}) },
        connectWebSocket,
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
    task = runSaga({ dispatch, getState: () => ({}) }, connectWebSocket);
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

    task = runSaga({ dispatch, getState: () => ({}) }, connectWebSocket);

    await waitFor(() =>
      expect(dispatched).toContainEqual(
        websocketSlice.actions.wsError('WebSocket connection error.'),
      ),
    );

    (globalThis as any).WebSocket = Constructor;
    task.cancel();
    task = null;
  });

  it('reconnects with a new socket when the socket errors', async () => {
    task = runSaga({ dispatch, getState: () => ({}) }, connectWebSocket);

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
    task = runSaga({ dispatch, getState: () => ({}) }, connectWebSocket);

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
        websocketSlice.actions.wsError(
          'WebSocket connection failed: stopping reconnection.',
        ),
      ),
    );

    expect(socket).toBe(lastSocket);

    task.cancel();
    task = null;
  });

  it('uses the configured WEBSOCKET_BASE_URL', async () => {
    const original = (globalThis as any).CONFIG_ENVS;
    (globalThis as any).CONFIG_ENVS = {
      ...original,
      WEBSOCKET_BASE_URL: 'wss://example.com',
    };

    task = runSaga({ dispatch, getState: () => ({}) }, connectWebSocket);

    await Promise.resolve();

    (globalThis as any).CONFIG_ENVS = original;

    expect(socket!.url).toBe('wss://example.com/api/notifications/ws');
    socket!.closeSocket();

    await Promise.resolve();
  });

  it('surfaces close code and reason in the final error after max attempts', async () => {
    task = runSaga({ dispatch, getState: () => ({}) }, connectWebSocket);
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
        websocketSlice.actions.wsError(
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

  describe('connection lifecycle', () => {
    const sockets: MockWebSocket[] = [];
    const closed: MockWebSocket[] = [];

    const start = () => {
      const channel = stdChannel();
      task = runSaga(
        {
          channel,
          dispatch: (action: any) => {
            dispatched.push(action);
            channel.put(action);
          },
          getState: () => ({}),
        },
        watchWebSocket,
      );

      return (action: any) => channel.put(action);
    };

    beforeEach(() => {
      sockets.length = 0;
      closed.length = 0;
      (globalThis as any).WebSocket = function (url: string) {
        const created = new MockWebSocket(url);
        created.close = () => {
          closed.push(created);
        };
        sockets.push(created);
        return created;
      } as any;
    });

    it('does not connect before the session is authenticated', async () => {
      start();
      await Promise.resolve();

      expect(sockets).toHaveLength(0);
    });

    it('opens one connection when the session is restored', async () => {
      const emit = start();

      emit(authSlice.actions.sessionRestored());
      await Promise.resolve();

      expect(sockets).toHaveLength(1);
    });

    it('opens one connection on login success', async () => {
      const emit = start();

      emit(authSlice.actions.loginSuccess({} as any));
      await Promise.resolve();

      expect(sockets).toHaveLength(1);
    });

    it('does not open a duplicate connection for repeated auth actions', async () => {
      const emit = start();

      emit(authSlice.actions.sessionRestored());
      emit(authSlice.actions.loginSuccess({} as any));
      emit(authSlice.actions.sessionRestored());
      await Promise.resolve();

      expect(sockets).toHaveLength(1);
    });

    it('closes the connection on logout and does not reconnect', async () => {
      const emit = start();

      emit(authSlice.actions.sessionRestored());
      await Promise.resolve();

      emit(authSlice.actions.logout());
      await Promise.resolve();

      expect(closed).toEqual([sockets[0]]);
      expect(sockets).toHaveLength(1);
      expect(mockedDelay).not.toHaveBeenCalled();
    });

    it('opens a fresh single connection after logout and login', async () => {
      const emit = start();

      emit(authSlice.actions.sessionRestored());
      await Promise.resolve();
      emit(authSlice.actions.logout());
      await Promise.resolve();
      emit(authSlice.actions.loginSuccess({} as any));
      await Promise.resolve();

      expect(sockets).toHaveLength(2);
      expect(closed).toEqual([sockets[0]]);
    });
  });
});
