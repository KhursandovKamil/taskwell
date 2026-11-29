import axios, { AxiosInstance } from 'axios';

/**
 * Consolidated HTTP client for the app. All API calls go through `apiClient`
 * so cross-cutting concerns (logging, auth headers, error handling) can be
 * added in one place via axios interceptors.
 *
 * `BASE_API_URL` is sourced from `.env` (the app calls the API gateway on 8080
 * during local development). Falls back to the gateway URL when no env is set.
 */
const env =
  typeof import.meta !== 'undefined'
    ? (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    : undefined;
const baseURL: string = env?.BASE_API_URL ?? 'http://localhost:8080';

export const BASE_API_URL = baseURL;

export const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_API_URL,
});
