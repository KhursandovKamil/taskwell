import { waitFor } from '@testing-library/react';
import { runSaga, stdChannel } from 'redux-saga';
import { delay } from 'redux-saga/effects';
import { connectWebSocket, watchWebSocket } from './websocketSaga';
import { authSlice } from '@modules/auth/_slices';
import { notificationsSlice } from '@modules/notifications/_slices';
import { websocketSlice } from '@modules/websocket/_slices';
import { HEALTHY_CONNECTION_MS, MAX_RECONNECT_MS } from '../_consts';
import { subscribe } from '../_utils/subscriptions';
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
} from '@modules/auth/_api/authToken';
import { refreshAccessToken } from '@api/authInterceptors';
import { refreshClient } from '@api/client';

jest.mock('@api/client', () => ({
  refreshClient: { post: jest.fn() },
}));

jest.mock('@api/authInterceptors', () => ({
  refreshAccessToken: jest.fn(),
}));

jest.mock('redux-saga/effects', () => {
  const actual = jest.requireActual('redux-saga/effects');
  return { ...actual, delay: jest.fn() };
});

const mockedDelay = delay as jest.Mock;
const mockedRefresh = refreshAccessToken as jest.Mock;

const expectedUrl =
  'ws://localhost:8080/api/notifications/ws?access_token=test-token';

const dispatched: any[] = [];
const dispatch = (action: any) => {
  dispatched.push(action);
};

const expectTokenNotDispatched = (token = 'test-token') => {
  expect(JSON.stringify(dispatched)).not.toContain(token);
};

class MockWebSocket {
  url: string;
  onmessage: ((ev: MessageEvent) => void) | null = null;
  onopen: (() => void) | null = null;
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

  open() {
    this.onopen?.();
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
let dateNowSpy: jest.SpyInstance | null = null;

const mockNow = (initial = 1000) => {
  let time = initial;
  dateNowSpy = jest.spyOn(Date, 'now').mockImplementation(() => time);

  return {
    advance: (ms: number) => {
      time += ms;
    },
  };
};

const freezeTime = () => {
  mockNow();
};

beforeEach(() => {
  setAccessToken('test-token');
  socket = null;
  dispatched.length = 0;

  mockedRefresh.mockReset();
  mockedRefresh.mockImplementation(async () => getAccessToken());
  mockedDelay.mockReset();
  mockedDelay.mockImplementation((ms: number) =>
    ms === MAX_RECONNECT_MS
      ? new Promise((resolve) => setTimeout(resolve, 0))
      : undefined,
  );

  (globalThis as any).WebSocket = function (url: string) {
    socket = new MockWebSocket(url);
    return socket;
  } as any;
});

afterEach(() => {
  dateNowSpy?.mockRestore();
  dateNowSpy = null;
  task?.cancel();
  task = null;
  socket = null;
  unsubscriptions.forEach((unsubscribe) => unsubscribe());
  unsubscriptions.length = 0;

  mockedDelay.mockClear();
  clearAccessToken();
  (globalThis as any).WebSocket = originalWebSocket;
});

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
    expect(socket!.url).toBe(expectedUrl);
    socket!.closeSocket();

    await Promise.resolve();
  });

  it('does not open a socket when there is no access token', async () => {
    clearAccessToken();
    socket = null;

    task = runSaga({ dispatch, getState: () => ({}) }, connectWebSocket);

    await Promise.resolve();

    expect(socket).toBeNull();
    expect(dispatched).toEqual([
      websocketSlice.actions.wsError('WebSocket access token is missing.'),
    ]);
  });

  it('url-encodes the access token and uses the latest token on reconnect', async () => {
    setAccessToken('a b&c');

    task = runSaga({ dispatch, getState: () => ({}) }, connectWebSocket);

    await Promise.resolve();

    expect(socket!.url).toBe(
      'ws://localhost:8080/api/notifications/ws?access_token=a%20b%26c',
    );

    setAccessToken('fresh');
    socket!.closeSocket();

    await waitFor(() =>
      expect(socket!.url).toBe(
        'ws://localhost:8080/api/notifications/ws?access_token=fresh',
      ),
    );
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
    expectTokenNotDispatched();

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
    expect(socket!.url).toBe(expectedUrl);
    expect(mockedDelay).toHaveBeenCalledWith(1000);

    const secondSocket = socket;

    secondSocket!.closeSocket();

    await waitFor(() => expect(socket).not.toBe(secondSocket));

    expect(mockedDelay).toHaveBeenLastCalledWith(2000);
  });

  it('keeps growing the delay when the server closes right after open', async () => {
    freezeTime();

    task = runSaga({ dispatch, getState: () => ({}) }, connectWebSocket);
    await Promise.resolve();

    const expected = [1000, 2000, 4000, 8000, 16000, 30000];

    for (const [index, ms] of expected.entries()) {
      const previous = socket;
      socket!.open();
      socket!.closeSocket(1006, '');
      await waitFor(() => expect(socket).not.toBe(previous));

      expect(mockedDelay).toHaveBeenLastCalledWith(ms);
      expect(mockedDelay).toHaveBeenCalledTimes(index + 1);
      expect(mockedRefresh).toHaveBeenCalledTimes(index + 1);
    }

    expect(mockedDelay.mock.calls.map(([ms]) => ms)).toEqual(expected);
  });

  it('reaches the long retry after repeated open-then-close cycles', async () => {
    freezeTime();

    task = runSaga({ dispatch, getState: () => ({}) }, connectWebSocket);
    await Promise.resolve();

    for (let i = 1; i <= 10; i++) {
      const previous = socket;
      socket!.open();
      socket!.closeSocket(1006, 'gone');
      await waitFor(() => expect(socket).not.toBe(previous));
    }

    expect(mockedDelay).toHaveBeenLastCalledWith(MAX_RECONNECT_MS);
    expect(dispatched).toContainEqual(
      websocketSlice.actions.wsError(
        'WebSocket connection failed (code 1006): gone Stopping reconnection.',
      ),
    );
  });

  it('does not reset the backoff when a message arrives on a short-lived connection', async () => {
    freezeTime();

    task = runSaga({ dispatch, getState: () => ({}) }, connectWebSocket);
    await Promise.resolve();

    for (let i = 0; i < 2; i++) {
      const previous = socket;
      socket!.open();
      socket!.receive(JSON.stringify(websocketMessage));
      socket!.closeSocket();
      await waitFor(() => expect(socket).not.toBe(previous));
    }

    expect(mockedDelay).toHaveBeenLastCalledWith(2000);
  });

  it('resets backoff and fail count only after the connection stayed healthy', async () => {
    const clock = mockNow();

    task = runSaga({ dispatch, getState: () => ({}) }, connectWebSocket);
    await Promise.resolve();

    for (let i = 0; i < 3; i++) {
      const previous = socket;
      socket!.closeSocket();
      await waitFor(() => expect(socket).not.toBe(previous));
    }

    expect(mockedDelay).toHaveBeenLastCalledWith(4000);

    socket!.open();
    await Promise.resolve();

    clock.advance(HEALTHY_CONNECTION_MS);

    const opened = socket;
    socket!.closeSocket();
    await waitFor(() => expect(socket).not.toBe(opened));

    expect(mockedDelay).toHaveBeenLastCalledWith(1000);
  });

  it('retries on a long timer when the constructor keeps throwing', async () => {
    const Constructor = (globalThis as any).WebSocket;
    (globalThis as any).WebSocket = function () {
      throw new Error('boom');
    } as any;

    task = runSaga({ dispatch, getState: () => ({}) }, connectWebSocket);

    await waitFor(() =>
      expect(mockedDelay).toHaveBeenCalledWith(MAX_RECONNECT_MS),
    );

    (globalThis as any).WebSocket = Constructor;
    task.cancel();
    task = null;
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
    expectTokenNotDispatched();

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
    expect(socket!.url).toBe(expectedUrl);
    expect(mockedDelay).toHaveBeenCalledWith(1000);

    socket!.closeSocket();

    await Promise.resolve();
  });

  it('retries on the long timer after 10 consecutive failures', async () => {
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

    await waitFor(() => expect(socket).not.toBe(lastSocket));

    expect(mockedDelay).toHaveBeenLastCalledWith(MAX_RECONNECT_MS);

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

    expect(socket!.url).toBe(
      'wss://example.com/api/notifications/ws?access_token=test-token',
    );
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

    await waitFor(() => expect(socket).not.toBe(lastSocket));

    expect(mockedDelay).toHaveBeenLastCalledWith(MAX_RECONNECT_MS);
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
    expectTokenNotDispatched();

    task.cancel();
    task = null;
  });

  it('refreshes the access token before reconnecting after a failure before open', async () => {
    mockedRefresh.mockImplementation(async () => {
      setAccessToken('refreshed');
      return 'refreshed';
    });

    task = runSaga({ dispatch, getState: () => ({}) }, connectWebSocket);
    await Promise.resolve();

    const first = socket;
    first!.closeSocket(1006, 'unauthorized');

    await waitFor(() => expect(socket).not.toBe(first));

    expect(mockedRefresh).toHaveBeenCalledTimes(1);
    expect(mockedDelay.mock.invocationCallOrder[0]).toBeLessThan(
      mockedRefresh.mock.invocationCallOrder[0],
    );
    expect(getAccessToken()).toBe('refreshed');
    expect(socket!.url).toBe(
      'ws://localhost:8080/api/notifications/ws?access_token=refreshed',
    );
    expectTokenNotDispatched('refreshed');
  });

  it('refreshes the token when the connection opened but closed before becoming healthy', async () => {
    freezeTime();

    mockedRefresh.mockImplementation(async () => {
      setAccessToken('refreshed');
      return 'refreshed';
    });

    task = runSaga({ dispatch, getState: () => ({}) }, connectWebSocket);
    await Promise.resolve();

    const first = socket;
    first!.open();
    first!.closeSocket(1002, 'Protocol error');

    await waitFor(() => expect(socket).not.toBe(first));

    expect(mockedRefresh).toHaveBeenCalledTimes(1);
    expect(socket!.url).toBe(
      'ws://localhost:8080/api/notifications/ws?access_token=refreshed',
    );
  });

  it('does not refresh the token when a healthy connection closes', async () => {
    const clock = mockNow();

    task = runSaga({ dispatch, getState: () => ({}) }, connectWebSocket);
    await Promise.resolve();

    const first = socket;
    first!.open();
    clock.advance(HEALTHY_CONNECTION_MS);
    first!.closeSocket(1006, '');

    await waitFor(() => expect(socket).not.toBe(first));

    expect(mockedRefresh).not.toHaveBeenCalled();
    expect(mockedDelay).toHaveBeenLastCalledWith(1000);
  });

  it('keeps reconnecting when the refresh returns null', async () => {
    mockedRefresh.mockResolvedValueOnce(null);

    task = runSaga({ dispatch, getState: () => ({}) }, connectWebSocket);
    await Promise.resolve();

    const first = socket;
    first!.closeSocket(1006, '');

    await waitFor(() => expect(socket).not.toBe(first));

    expect(mockedRefresh).toHaveBeenCalledTimes(1);
    expect(mockedDelay).toHaveBeenCalledTimes(1);
    expect(mockedDelay).toHaveBeenCalledWith(1000);
    expect(socket!.url).toBe(expectedUrl);
    expect(task.isRunning()).toBe(true);
    expect(dispatched).not.toContainEqual(
      websocketSlice.actions.wsError('WebSocket access token is missing.'),
    );
  });

  it('takes one backoff step per failed cycle and still reports exhaustion when every refresh returns null', async () => {
    freezeTime();
    mockedRefresh.mockResolvedValue(null);

    task = runSaga({ dispatch, getState: () => ({}) }, connectWebSocket);
    await Promise.resolve();

    for (let i = 1; i <= 10; i++) {
      const previous = socket;
      socket!.open();
      socket!.closeSocket(1006, 'gone');
      await waitFor(() => expect(socket).not.toBe(previous));
    }

    expect(mockedDelay.mock.calls.map(([ms]) => ms)).toEqual([
      1000,
      2000,
      4000,
      8000,
      16000,
      30000,
      30000,
      30000,
      30000,
      MAX_RECONNECT_MS,
    ]);
    expect(mockedRefresh).toHaveBeenCalledTimes(10);
    expect(
      dispatched.filter(
        (action) =>
          action.type === websocketSlice.actions.wsError.type &&
          action.payload ===
            'WebSocket connection failed (code 1006): gone Stopping reconnection.',
      ),
    ).toHaveLength(1);
  });

  it('stops and reports an error when the session is cleared during refresh', async () => {
    mockedRefresh.mockImplementation(async () => {
      clearAccessToken();
      return null;
    });

    task = runSaga({ dispatch, getState: () => ({}) }, connectWebSocket);
    await Promise.resolve();

    const first = socket;
    first!.closeSocket(1006, '');

    await task.toPromise();

    expect(socket).toBe(first);
    expect(dispatched).toContainEqual(
      websocketSlice.actions.wsError('WebSocket access token is missing.'),
    );
    expectTokenNotDispatched();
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

    it('closes the long-retry connection on logout without reconnecting', async () => {
      let releaseLongDelay: () => void = () => {};
      mockedDelay.mockImplementation((ms: number) =>
        mockedDelay.mock.calls.length === 10 && ms === MAX_RECONNECT_MS
          ? new Promise<void>((resolve) => {
              releaseLongDelay = resolve;
            })
          : undefined,
      );

      const emit = start();

      emit(authSlice.actions.sessionRestored());
      await Promise.resolve();

      for (let i = 0; i < 10; i++) {
        const previous = sockets[sockets.length - 1];
        previous.fail();
        await waitFor(() => expect(mockedDelay).toHaveBeenCalledTimes(i + 1));
      }

      expect(mockedDelay).toHaveBeenLastCalledWith(MAX_RECONNECT_MS);

      const count = sockets.length;

      emit(authSlice.actions.logout());
      await Promise.resolve();

      releaseLongDelay();
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(sockets).toHaveLength(count);
      expect(closed).toContain(sockets[count - 1]);
    });

    it.each([
      ['no later login', null],
      ['a later login', 'next-user-token'],
    ])(
      'discards a refresh that finishes after logout, with %s',
      async (_case, nextToken) => {
        const { refreshAccessToken: realRefresh } = jest.requireActual(
          '@api/authInterceptors',
        );
        let finishRefresh: () => void = () => {};
        (refreshClient.post as jest.Mock).mockReturnValue(
          new Promise((resolve) => {
            finishRefresh = () =>
              resolve({ data: { accessToken: 'late-token' } });
          }),
        );
        mockedRefresh.mockImplementation(realRefresh);
        const emit = start();
        emit(authSlice.actions.sessionRestored());
        await Promise.resolve();
        sockets[0].closeSocket(1006, '');
        await waitFor(() => expect(mockedRefresh).toHaveBeenCalledTimes(1));

        clearAccessToken();
        emit(authSlice.actions.logout());
        if (nextToken) {
          setAccessToken(nextToken);
        }
        finishRefresh();
        await new Promise((resolve) => setTimeout(resolve, 0));

        expect(getAccessToken()).toBe(nextToken);
        expect(sockets).toHaveLength(1);
      },
    );

    it('drops the old token on logout and uses a fresh one after re-login', async () => {
      const emit = start();

      emit(authSlice.actions.sessionRestored());
      await Promise.resolve();

      expect(sockets[0].url).toBe(expectedUrl);

      clearAccessToken();
      emit(authSlice.actions.logout());
      await Promise.resolve();

      expect(getAccessToken()).toBeNull();

      setAccessToken('new-token');
      emit(authSlice.actions.loginSuccess({} as any));
      await Promise.resolve();

      expect(sockets).toHaveLength(2);
      expect(sockets[1].url).toBe(
        'ws://localhost:8080/api/notifications/ws?access_token=new-token',
      );
      expect(sockets.map((created) => created.url)).toEqual([
        expectedUrl,
        expect.not.stringContaining('test-token'),
      ]);
      expectTokenNotDispatched();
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
