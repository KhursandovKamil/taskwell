import axios, {
  AxiosError,
  AxiosInstance,
  InternalAxiosRequestConfig,
} from 'axios';
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
} from '@modules/auth/_api/authToken';

export const REFRESH_ENDPOINT = '/auth/refresh';
export const LOGIN_PATH = '/login';

let refreshInFlight: Promise<string | null> | null = null;

export const refreshAccessToken = async (
  client: AxiosInstance,
): Promise<string | null> => {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = (async () => {
    try {
      const response = await client.post(
        REFRESH_ENDPOINT,
        {},
        {
          withCredentials: true,
        },
      );

      const accessToken = (response.data as { accessToken?: string })
        ?.accessToken;

      if (accessToken) {
        setAccessToken(accessToken);
      }

      return accessToken ?? null;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
};

export const setupAuthInterceptors = (client: AxiosInstance): void => {
  client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const token = getAccessToken();

    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`);
    }

    return config;
  });

  client.interceptors.response.use(undefined, async (error: AxiosError) => {
    const config = error.config as
      (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;

    if (!config || error.response?.status !== 401) {
      return Promise.reject(error);
    }

    if (config._retry || config.url === REFRESH_ENDPOINT) {
      clearAccessToken();
      window.location.href = LOGIN_PATH;
      return Promise.reject(error);
    }

    config._retry = true;

    const newToken = await refreshAccessToken(client);

    if (!newToken) {
      clearAccessToken();
      window.location.href = LOGIN_PATH;
      return Promise.reject(error);
    }

    config.headers.set('Authorization', `Bearer ${newToken}`);

    return client(config);
  });
};
