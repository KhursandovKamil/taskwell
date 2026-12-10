import axios, {
  AxiosError,
  AxiosInstance,
  InternalAxiosRequestConfig,
} from 'axios';
import {
  clearAccessToken,
  getAccessToken,
  getSessionVersion,
  setAccessToken,
} from '@modules/auth/_api/authToken';

export const REFRESH_ENDPOINT = '/auth/refresh';
export const LOGIN_PATH = '/login';

type SessionRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
  _sessionVersion?: number;
};

interface SessionRefresh {
  sessionVersion: number;
  promise: Promise<string | null>;
}

let refreshInFlight: SessionRefresh | null = null;

const requestAccessToken = async (
  client: AxiosInstance,
  sessionVersion: number,
): Promise<string | null> => {
  try {
    const response = await client.post(
      REFRESH_ENDPOINT,
      {},
      {
        withCredentials: true,
      },
    );

    if (sessionVersion !== getSessionVersion()) {
      return null;
    }

    const accessToken = (response.data as { accessToken?: string })
      ?.accessToken;

    if (accessToken) {
      setAccessToken(accessToken);
    }

    return accessToken ?? null;
  } catch {
    return null;
  }
};

export const refreshAccessToken = (
  client: AxiosInstance,
): Promise<string | null> => {
  const sessionVersion = getSessionVersion();

  if (refreshInFlight?.sessionVersion === sessionVersion) {
    return refreshInFlight.promise;
  }

  const promise: Promise<string | null> = requestAccessToken(
    client,
    sessionVersion,
  ).finally(() => {
    if (refreshInFlight?.promise === promise) {
      refreshInFlight = null;
    }
  });

  refreshInFlight = { sessionVersion, promise };

  return promise;
};

export const getPendingRefresh = (): Promise<string | null> | null =>
  refreshInFlight?.promise ?? null;

export const setupAuthInterceptors = (client: AxiosInstance): void => {
  client.interceptors.request.use((config: SessionRequestConfig) => {
    const token = getAccessToken();

    config._sessionVersion ??= getSessionVersion();

    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`);
    }

    return config;
  });

  client.interceptors.response.use(undefined, async (error: AxiosError) => {
    const config = error.config as SessionRequestConfig | undefined;

    if (!config || error.response?.status !== 401) {
      return Promise.reject(error);
    }

    const sessionVersion = config._sessionVersion ?? getSessionVersion();

    if (sessionVersion !== getSessionVersion()) {
      return Promise.reject(error);
    }

    if (config._retry || config.url === REFRESH_ENDPOINT) {
      clearAccessToken();
      window.location.href = LOGIN_PATH;
      return Promise.reject(error);
    }

    config._retry = true;

    const newToken = await refreshAccessToken(client);

    if (sessionVersion !== getSessionVersion()) {
      return Promise.reject(error);
    }

    if (!newToken) {
      clearAccessToken();
      window.location.href = LOGIN_PATH;
      return Promise.reject(error);
    }

    config.headers.set('Authorization', `Bearer ${newToken}`);

    return client(config);
  });
};
