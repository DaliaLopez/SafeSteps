import type { AuthUser } from '../types/auth.types';

/** Almacenamiento de la sesión en el dispositivo. */
const TOKEN_KEY = 'token';
const REFRESH_KEY = 'refresh_token';
const USER_KEY = 'user';

export const SESSION_EXPIRED_EVENT = 'safesteps:session-expired';

export const getAccessToken = () => localStorage.getItem(TOKEN_KEY);
export const getRefreshToken = () => localStorage.getItem(REFRESH_KEY);

export const getStoredUser = (): AuthUser | null => {
    try {
        const saved = localStorage.getItem(USER_KEY);
        return saved ? (JSON.parse(saved) as AuthUser) : null;
    } catch {
        return null;
    }
};

export const saveTokens = (accessToken: string, refreshToken?: string) => {
    localStorage.setItem(TOKEN_KEY, accessToken);
    if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
};

export const saveUser = (user: AuthUser) => {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const clearSession = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
};
