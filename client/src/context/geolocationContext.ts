import { createContext } from 'react';

export type GeoStatus =
    | 'idle'          // nadie está usando el GPS
    | 'unsupported'   // el navegador no tiene Geolocation API
    | 'insecure'      // la página no está en HTTPS (el navegador bloquea el GPS)
    | 'searching'     // esperando la primera lectura
    | 'active'        // recibiendo posiciones
    | 'denied'        // el usuario negó el permiso
    | 'unavailable';  // el dispositivo no puede obtener la posición

/** good ≤ 15 m · fair ≤ 35 m · poor > 35 m */
export type GeoQuality = 'none' | 'good' | 'fair' | 'poor';

export interface GeoPosition {
    /** Posición suavizada con el filtro de Kalman. */
    lat: number;
    lng: number;
    /** Precisión reportada por el dispositivo en la última lectura (m). */
    accuracy: number;
    rawAccuracy: number;
    heading: number | null;
    speed: number | null;
    timestamp: number;
}

export interface GeolocationContextValue {
    position: GeoPosition | null;
    status: GeoStatus;
    quality: GeoQuality;
    errorMessage: string | null;
    /** Registra un consumidor; el GPS solo está encendido si hay al menos uno. */
    subscribe: () => () => void;
    /** Reinicia el seguimiento (p. ej. tras conceder el permiso). */
    retry: () => void;
}

export const GOOD_ACCURACY_M = 15;
export const FAIR_ACCURACY_M = 35;

export const qualityFromAccuracy = (accuracy: number | undefined): GeoQuality => {
    if (accuracy === undefined || !Number.isFinite(accuracy)) return 'none';
    if (accuracy <= GOOD_ACCURACY_M) return 'good';
    if (accuracy <= FAIR_ACCURACY_M) return 'fair';
    return 'poor';
};

export const GeolocationContext = createContext<GeolocationContextValue | null>(null);
