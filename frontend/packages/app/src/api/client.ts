import axios, { AxiosInstance } from 'axios';
import { getConfigValue } from '@config';

export const BASE_API_URL = getConfigValue('BASE_API_URL');

export const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_API_URL,
});
