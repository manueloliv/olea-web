import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/store/auth';
import type { TokenPair } from '@/types/auth';

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'https://olea-backend.onrender.com/api',
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshPromise: Promise<TokenPair> | null = null;

async function refreshTokens(): Promise<TokenPair> {
  const refreshToken = useAuthStore.getState().refreshToken;
  if (!refreshToken) throw new Error('Sin refresh token');
  const { data } = await axios.post<TokenPair>(
    `${api.defaults.baseURL}/auth/refresh`,
    { refreshToken },
    { headers: { 'Content-Type': 'application/json' } },
  );
  useAuthStore.getState().setTokens(data);
  return data;
}

api.interceptors.response.use(undefined, async (error: AxiosError) => {
  const original = error.config as RetryConfig | undefined;
  const isAuthRoute = original?.url?.startsWith('/auth/');
  if (
    error.response?.status !== 401 ||
    !original ||
    original._retry ||
    isAuthRoute ||
    !useAuthStore.getState().refreshToken
  ) {
    return Promise.reject(error);
  }

  original._retry = true;
  try {
    if (!refreshPromise) {
      refreshPromise = refreshTokens().finally(() => {
        refreshPromise = null;
      });
    }
    const tokens = await refreshPromise;
    original.headers.Authorization = `Bearer ${tokens.accessToken}`;
    return api.request(original);
  } catch (refreshError) {
    useAuthStore.getState().clearTokens();
    return Promise.reject(refreshError);
  }
});
