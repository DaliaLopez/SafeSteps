import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import {
  SESSION_EXPIRED_EVENT,
  clearSession,
  getAccessToken,
  getRefreshToken,
  saveTokens,
} from './session';

export const API_URL = import.meta.env.VITE_API_URL ?? 'https://safesteps-backend.vercel.app/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// --- Renovación automática del token (dura 1 hora en Supabase) ---------------

let refreshPromise: Promise<string> | null = null;

const refreshAccessToken = (): Promise<string> => {
  if (!refreshPromise) {
    const refreshToken = getRefreshToken();
    refreshPromise = (async () => {
      if (!refreshToken) throw new Error('No refresh token');
      // axios "limpio" para no pasar por estos interceptores
      const { data } = await axios.post<{ session: { access_token: string; refresh_token: string } }>(
        `${API_URL}/auth/refresh`,
        { refresh_token: refreshToken },
        { timeout: 20000 }
      );
      saveTokens(data.session.access_token, data.session.refresh_token);
      return data.session.access_token;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
};

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;
    const isAuthRoute = original?.url?.startsWith('/auth/');

    if (error.response?.status === 401 && original && !original._retried && !isAuthRoute) {
      original._retried = true;
      try {
        const newToken = await refreshAccessToken();
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      } catch {
        clearSession();
        window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
      }
    }

    return Promise.reject(error);
  }
);

export default api;
