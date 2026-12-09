import axios, { AxiosInstance } from 'axios';
import { getConfigValue } from '@config';
import { setupAuthInterceptors } from './authInterceptors';

export const BASE_API_URL = getConfigValue('BASE_API_URL');

export const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_API_URL,
});

setupAuthInterceptors(apiClient);

export const refreshClient: AxiosInstance = axios.create({
  baseURL: BASE_API_URL,
});
