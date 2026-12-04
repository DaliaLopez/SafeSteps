import { isAxiosError } from 'axios';

/** Mensaje legible de un error de API (usa el mensaje del backend si existe). */
export const getErrorMessage = (error: unknown, fallback: string) => {
    if (isAxiosError(error)) {
        const message = (error.response?.data as { message?: string } | undefined)?.message;
        if (message) return message;
        if (!error.response) return 'No hay conexión con el servidor. Revisa tu internet.';
    }
    return fallback;
};
