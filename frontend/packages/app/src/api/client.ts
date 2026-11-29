import axios, { AxiosInstance } from 'axios';

const env =
  typeof import.meta !== 'undefined'
    ? (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    : undefined;
const baseURL: string = env?.BASE_API_URL ?? 'http://localhost:8080';

export const BASE_API_URL = baseURL;

export const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_API_URL,
});
