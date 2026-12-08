import axios, {
  AxiosError,
  AxiosHeaders,
  AxiosInstance,
  InternalAxiosRequestConfig,
} from 'axios';
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
} from '@modules/auth/_api/authToken';
import {
  refreshAccessToken,
  setupAuthInterceptors,
  REFRESH_ENDPOINT,
} from './authInterceptors';

const makeClient = (): AxiosInstance => {
  const client = axios.create();
  setupAuthInterceptors(client);
  return client;
};

const makeConfig = (url = '/test'): InternalAxiosRequestConfig =>
  ({
    url,
    method: 'get',
    headers: new AxiosHeaders(),
  }) as InternalAxiosRequestConfig;

let locationHref = '/';
const originalLocationDescriptor = Object.getOwnPropertyDescriptor(
  window,
  'location',
);

// Minimal XHR mock so axios retry requests do not hit the network in jsdom.
class MockXMLHttpRequest {
  open = jest.fn();
  setRequestHeader = jest.fn();
  send = jest.fn(() => {
    Promise.resolve().then(() => {
      this.readyState = 4;
      this.status = 200;
      this.statusText = 'OK';
      this.responseText = JSON.stringify({ ok: true });
      this.response = { ok: true };
      if (this.onreadystatechange) {
        this.onreadystatechange({} as Event);
      }
    });
  });
  abort = jest.fn();
  addEventListener = jest.fn();
  removeEventListener = jest.fn();
  readyState = 0;
  status = 0;
  statusText = '';
  responseText = '';
  response: any = null;
  onreadystatechange: ((ev: Event) => void) | null = null;
  upload: any = { addEventListener: jest.fn() };
  withCredentials = false;
  getResponseHeader = jest.fn(() => null);
  getAllResponseHeaders = jest.fn(() => '');
}

let originalXMLHttpRequest: any;

beforeEach(() => {
  clearAccessToken();
  locationHref = '/';
  originalXMLHttpRequest = globalThis.XMLHttpRequest;
  globalThis.XMLHttpRequest = MockXMLHttpRequest as any;
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: {
      get href() {
        return locationHref;
      },
      set href(value: string) {
        locationHref = value;
      },
      assign: jest.fn(),
      replace: jest.fn(),
    },
  });
});

afterEach(() => {
  jest.restoreAllMocks();
  globalThis.XMLHttpRequest = originalXMLHttpRequest;
  if (originalLocationDescriptor) {
    Object.defineProperty(window, 'location', originalLocationDescriptor);
  } else {
    delete (window as any).location;
  }
});

const rejectedHandlerOf = (client: AxiosInstance) =>
  client.interceptors.response.handlers![0].rejected!;

const requestFulfilledOf = (client: AxiosInstance) =>
  client.interceptors.request.handlers![0].fulfilled!;

describe('authInterceptors request interceptor', () => {
  it('attaches Authorization Bearer header when a token is present', async () => {
    const client = makeClient();
    const fulfilled = requestFulfilledOf(client);

    setAccessToken('access-token-123');

    const config = makeConfig('/api/tasks');
    const result = (await fulfilled(config)) as InternalAxiosRequestConfig;

    expect(result.headers.get('authorization')).toBe('Bearer access-token-123');
  });

  it('does not attach Authorization header when no token is present', async () => {
    const client = makeClient();
    const fulfilled = requestFulfilledOf(client);

    clearAccessToken();

    const config = makeConfig('/api/tasks');
    const result = (await fulfilled(config)) as InternalAxiosRequestConfig;

    expect(result.headers.get('authorization')).toBeUndefined();
  });
});

describe('authInterceptors response interceptor', () => {
  const buildError = (
    overrides: Partial<{
      status: number;
      url: string;
      method: string;
      retry: boolean;
    }> = {},
  ): AxiosError =>
    ({
      response: overrides.status ? { status: overrides.status } : undefined,
      config: {
        url: overrides.url ?? '/api/tasks',
        method: overrides.method ?? 'get',
        headers: new AxiosHeaders(),
        _retry: overrides.retry ?? undefined,
      },
    }) as unknown as AxiosError;

  it('rejects non-401 errors without refreshing', async () => {
    const client = makeClient();
    const postSpy = jest.spyOn(client, 'post');

    const error = buildError({ status: 500 });

    await expect(rejectedHandlerOf(client)(error)).rejects.toBe(error);

    expect(postSpy).not.toHaveBeenCalled();
    expect(getAccessToken()).toBeNull();
    expect(locationHref).toBe('/');
  });

  it('on 401 refreshes and retries the original request with the new token', async () => {
    const client = makeClient();
    const postSpy = jest.spyOn(client, 'post');

    postSpy.mockResolvedValue({ data: { accessToken: 'new-token' } });

    setAccessToken('old-token');

    const error = buildError({ status: 401 });

    const result = await rejectedHandlerOf(client)(error);

    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(postSpy).toHaveBeenCalledWith(
      REFRESH_ENDPOINT,
      {},
      {
        withCredentials: true,
      },
    );
    expect(getAccessToken()).toBe('new-token');
    expect(result.data).toEqual({ ok: true });
  });

  it('clears token and redirects to /login when refresh returns no token', async () => {
    const client = makeClient();
    const postSpy = jest.spyOn(client, 'post');

    postSpy.mockResolvedValue({ data: {} });

    setAccessToken('old-token');

    const error = buildError({ status: 401 });

    await expect(rejectedHandlerOf(client)(error)).rejects.toBe(error);

    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(getAccessToken()).toBeNull();
    expect(locationHref).toBe('/login');
  });

  it('clears token and redirects to /login when refresh throws', async () => {
    const client = makeClient();
    const postSpy = jest.spyOn(client, 'post');

    postSpy.mockRejectedValue(new Error('network down'));

    setAccessToken('old-token');

    const error = buildError({ status: 401 });

    await expect(rejectedHandlerOf(client)(error)).rejects.toBe(error);

    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(getAccessToken()).toBeNull();
    expect(locationHref).toBe('/login');
  });

  it('clears token and redirects to /login when the 401 request is already retried', async () => {
    const client = makeClient();
    const postSpy = jest.spyOn(client, 'post');

    setAccessToken('some-token');

    const error = buildError({ status: 401, retry: true });

    await expect(rejectedHandlerOf(client)(error)).rejects.toBe(error);

    expect(postSpy).not.toHaveBeenCalled();
    expect(getAccessToken()).toBeNull();
    expect(locationHref).toBe('/login');
  });

  it('clears token and redirects to /login when the refresh endpoint itself returns 401', async () => {
    const client = makeClient();
    const postSpy = jest.spyOn(client, 'post');

    setAccessToken('some-token');

    const error = buildError({ status: 401, url: REFRESH_ENDPOINT });

    await expect(rejectedHandlerOf(client)(error)).rejects.toBe(error);

    expect(postSpy).not.toHaveBeenCalled();
    expect(getAccessToken()).toBeNull();
    expect(locationHref).toBe('/login');
  });
});

describe('refreshAccessToken deduplication', () => {
  it('shares a single in-flight refresh promise across concurrent callers', async () => {
    const client = makeClient();
    const postSpy = jest.spyOn(client, 'post');

    let resolveRefresh!: (value: any) => void;
    const pending = new Promise<any>((res) => {
      resolveRefresh = res;
    });
    postSpy.mockReturnValue(pending);

    const p1 = refreshAccessToken(client);
    const p2 = refreshAccessToken(client);

    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(postSpy).toHaveBeenCalledWith(
      REFRESH_ENDPOINT,
      {},
      {
        withCredentials: true,
      },
    );

    resolveRefresh({ data: { accessToken: 'shared-token' } });

    await expect(p1).resolves.toBe('shared-token');
    await expect(p2).resolves.toBe('shared-token');

    expect(getAccessToken()).toBe('shared-token');
    expect(postSpy).toHaveBeenCalledTimes(1);
  });
});
