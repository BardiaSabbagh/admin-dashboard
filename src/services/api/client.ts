import axios, { AxiosError } from 'axios';
import { env } from './env';
import { ApiError } from './errors';

/**
 * Axios instance for a future REST backend. Used by the REST service implementations
 * when VITE_USE_MOCK_API=false.
 */
export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  // A real auth provider would attach its access token here, e.g.
  // config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string; field?: string }>) => {
    const status = error.response?.status ?? 0;
    const message = error.response?.data?.message ?? error.message ?? 'Network error';
    return Promise.reject(new ApiError(message, status, error.response?.data?.field));
  },
);

/** Small helper so REST implementations stay one-liners. */
export async function http<T>(
  method: 'get' | 'post' | 'patch' | 'put' | 'delete',
  url: string,
  options: { params?: object; data?: unknown } = {},
): Promise<T> {
  const response = await apiClient.request<T>({ method, url, params: options.params, data: options.data });
  return response.data;
}
