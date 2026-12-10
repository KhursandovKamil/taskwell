import { AxiosError } from 'axios';
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
} from '@modules/auth/_api/authToken';
import { authSlice } from '@modules/auth/_slices';
import { queueSlice } from '@modules/queue/_slices';
import { createAppStore } from '@store/store';

const mockNetwork = jest.fn();

jest.mock('@api/client', () => {
  const client = jest.requireActual('@api/client');
  const adapter = (config: unknown) => mockNetwork(config);

  client.apiClient.defaults.adapter = adapter;
  client.refreshClient.defaults.adapter = adapter;

  return client;
});

type Route = 'start' | 'status' | 'file' | 'refresh' | 'logout' | 'login';

interface Exchange {
  route: Route;
  config: InternalAxiosRequestConfig;
  respond: (data: unknown) => void;
  reject: (status: number) => void;
}

const JOB_ID = '6f1c9a52-0000-4000-8000-000000000001';
const EXPORT_JOB = { resource: 'tasks', jobType: 'export' };
const EXPORT_REQUEST = { ...EXPORT_JOB, body: { mode: 'ALL' } };
const EXPORT_KEY = 'tasks/export';
const TEN_MINUTES = 10 * 60 * 1000;

const ROUTES: Record<string, Route> = {
  '/api/tasks/queue/export': 'start',
  [`/api/tasks/queue/${JOB_ID}`]: 'status',
  [`/api/tasks/queue/${JOB_ID}/file`]: 'file',
  '/auth/refresh': 'refresh',
  '/auth/logout': 'logout',
  '/auth/login': 'login',
};

const file = new Blob(['id,status\n'], { type: 'text/csv' });
const credentials = {
  accessToken: 'next-token',
  user: { id: 'u-2' },
  account: { id: 'acc-2' },
  role: 'USER',
};
const successBodies: Record<Route, unknown> = {
  start: { jobId: JOB_ID },
  status: { jobId: JOB_ID, status: 'done' },
  file,
  refresh: { accessToken: 'refreshed-token' },
  logout: {},
  login: credentials,
};

let exchanges: Exchange[] = [];
let heldRoutes: Route[] = [];
let jobStatus = 'in_progress';
let locationHref = '/';

const responseFor = (
  config: InternalAxiosRequestConfig,
  status: number,
  data: unknown,
): AxiosResponse => ({
  config,
  status,
  statusText: '',
  headers: {},
  data,
});

const serve = (config: InternalAxiosRequestConfig) =>
  new Promise<AxiosResponse>((resolve, rejectPromise) => {
    const route = ROUTES[config.url as string];
    const exchange: Exchange = {
      route,
      config,
      respond: (data) => resolve(responseFor(config, 200, data)),
      reject: (status) =>
        rejectPromise(
          new AxiosError(
            String(status),
            undefined,
            config,
            null,
            responseFor(config, status, {}),
          ),
        ),
    };

    exchanges.push(exchange);

    if (heldRoutes.includes(route)) {
      return;
    }

    if (route === 'status') {
      exchange.respond({ jobId: JOB_ID, status: jobStatus });
      return;
    }

    exchange.respond(successBodies[route]);
  });

const requestsTo = (route: Route) =>
  exchanges.filter((exchange) => exchange.route === route);

const queueRequests = () =>
  exchanges.filter(({ route }) => ['start', 'status', 'file'].includes(route));

const wait = (ms: number) => jest.advanceTimersByTimeAsync(ms);

const createSignedInStore = async () => {
  heldRoutes.push('refresh');

  const store = createAppStore();

  await wait(0);
  requestsTo('refresh').forEach((exchange) => exchange.respond({}));
  await wait(0);

  heldRoutes = heldRoutes.filter((route) => route !== 'refresh');
  exchanges = [];
  setAccessToken('first-token');

  return store;
};

type AppStore = Awaited<ReturnType<typeof createSignedInStore>>;

const startExport = async (store: AppStore) => {
  store.dispatch(queueSlice.actions.request(EXPORT_REQUEST));
  await wait(0);
};

const logOut = async (store: AppStore) => {
  store.dispatch(authSlice.actions.logout());
  await wait(0);
};

const holdExportAt = async (store: AppStore, route: Route) => {
  heldRoutes.push(route);
  jobStatus = 'done';
  await startExport(store);
  await wait(2000);

  const [pending] = requestsTo(route);

  return pending;
};

const runningFlag = (store: AppStore) =>
  Boolean(queueSlice.selectors.running(store.getState())[EXPORT_KEY]);

const failedFlag = (store: AppStore) =>
  Boolean(queueSlice.selectors.failed(store.getState())[EXPORT_KEY]);

const expectSignedOutAndSilent = (store: AppStore) => {
  expect(getAccessToken()).toBeNull();
  expect(locationHref).toBe('/');
  expect(HTMLAnchorElement.prototype.click).not.toHaveBeenCalled();
  expect(runningFlag(store)).toBe(false);
  expect(failedFlag(store)).toBe(false);
};

const originalLocation = Object.getOwnPropertyDescriptor(window, 'location')!;
const originalWebSocket = globalThis.WebSocket;

describe('logout during an export', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    exchanges = [];
    heldRoutes = [];
    jobStatus = 'in_progress';
    locationHref = '/';
    clearAccessToken();
    mockNetwork.mockImplementation(serve);
    globalThis.WebSocket = undefined as unknown as typeof WebSocket;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        get href() {
          return locationHref;
        },
        set href(value: string) {
          locationHref = value;
        },
      },
    });
    URL.createObjectURL = jest.fn(() => 'blob:taskwell/export');
    URL.revokeObjectURL = jest.fn();
    jest
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
    jest.restoreAllMocks();
    Object.defineProperty(window, 'location', originalLocation);
    globalThis.WebSocket = originalWebSocket;
  });

  it('stops polling and never times out into an error', async () => {
    const store = await createSignedInStore();
    await startExport(store);
    await wait(4000);
    expect(requestsTo('status')).toHaveLength(2);

    await logOut(store);
    jobStatus = 'done';
    await wait(TEN_MINUTES);

    expect(requestsTo('status')).toHaveLength(2);
    expect(requestsTo('file')).toHaveLength(0);
    expectSignedOutAndSilent(store);
  });

  it('sends nothing for the export while the logout call is still pending', async () => {
    const store = await createSignedInStore();
    await startExport(store);
    heldRoutes.push('logout');

    await logOut(store);
    await wait(60000);

    expect(queueRequests()).toHaveLength(1);
    expect(requestsTo('refresh')).toHaveLength(0);
    expectSignedOutAndSilent(store);
  });

  it('does not send a start request when logout follows at once', async () => {
    const store = await createSignedInStore();

    store.dispatch(queueSlice.actions.request(EXPORT_REQUEST));
    store.dispatch(authSlice.actions.logout());
    await wait(TEN_MINUTES);

    expect(queueRequests()).toHaveLength(0);
    expectSignedOutAndSilent(store);
  });

  it.each<Route>(['start', 'status', 'file'])(
    'aborts the %s request in flight and ignores its answer',
    async (route) => {
      const store = await createSignedInStore();
      const pending = await holdExportAt(store, route);
      const sentBeforeLogout = queueRequests().length;

      await logOut(store);

      expect(pending.config.signal?.aborted).toBe(true);

      pending.respond(successBodies[route]);
      await wait(TEN_MINUTES);

      expect(queueRequests()).toHaveLength(sentBeforeLogout);
      expectSignedOutAndSilent(store);
    },
  );

  it.each<Route>(['start', 'status', 'file'])(
    'does not refresh or redirect on a late 401 from the %s request',
    async (route) => {
      const store = await createSignedInStore();
      const pending = await holdExportAt(store, route);

      await logOut(store);
      pending.reject(401);
      await wait(TEN_MINUTES);

      expect(requestsTo('refresh')).toHaveLength(0);
      expectSignedOutAndSilent(store);
    },
  );

  it.each([
    [
      'succeeds',
      (refresh: Exchange) => refresh.respond({ accessToken: 'late-token' }),
    ],
    ['is rejected', (refresh: Exchange) => refresh.reject(403)],
  ])(
    'ignores a refresh that was already running at logout and %s',
    async (_case, settle) => {
      const store = await createSignedInStore();
      const pending = await holdExportAt(store, 'status');

      heldRoutes.push('refresh');
      pending.reject(401);
      await wait(0);
      const [refresh] = requestsTo('refresh');

      await logOut(store);
      const logoutsBeforeSettle = requestsTo('logout').length;
      settle(refresh);
      await wait(TEN_MINUTES);

      expect(logoutsBeforeSettle).toBe(0);
      expect(requestsTo('logout')).toHaveLength(1);
      expect(requestsTo('status')).toHaveLength(1);
      expectSignedOutAndSilent(store);
    },
  );

  it('clears the previous failure', async () => {
    const store = await createSignedInStore();
    jobStatus = 'failed';
    await startExport(store);
    await wait(2000);
    expect(failedFlag(store)).toBe(true);

    await logOut(store);

    expect(failedFlag(store)).toBe(false);
  });

  it('exports again after the next login', async () => {
    const store = await createSignedInStore();
    const abandoned = await holdExportAt(store, 'status');
    await logOut(store);

    heldRoutes = [];
    exchanges = [];
    store.dispatch(
      authSlice.actions.loginRequest({
        email: 'next@example.com',
        password: 'secret',
      }),
    );
    await wait(0);
    expect(runningFlag(store)).toBe(false);

    await startExport(store);
    expect(runningFlag(store)).toBe(true);
    abandoned.reject(401);
    await wait(2000);

    expect(requestsTo('start')).toHaveLength(1);
    expect(requestsTo('status')).toHaveLength(1);
    expect(requestsTo('file')).toHaveLength(1);
    expect(requestsTo('file')[0].config.headers.get('Authorization')).toBe(
      'Bearer next-token',
    );
    expect(requestsTo('refresh')).toHaveLength(0);
    expect(HTMLAnchorElement.prototype.click).toHaveBeenCalledTimes(1);
    expect(getAccessToken()).toBe('next-token');
    expect(locationHref).toBe('/');
    expect(runningFlag(store)).toBe(false);
    expect(failedFlag(store)).toBe(false);
  });
});
