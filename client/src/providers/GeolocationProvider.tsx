import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
    GeolocationContext,
    qualityFromAccuracy,
    type GeoPosition,
    type GeoStatus,
} from '../context/geolocationContext';
import { GpsKalmanFilter, distanceMeters } from '../utils/geo';

/**
 * Fuente única de ubicación para toda la app.
 *
 * Antes cada componente (Header, mapa, motor de navegación) abría su propio
 * watchPosition con opciones distintas (timeout de 2 s, sin filtrar la
 * precisión), lo que producía posiciones diferentes, puntos duplicados y
 * lecturas imprecisas. Aquí hay un único watchPosition que:
 *  - pide alta precisión con un timeout realista (el primer fix GPS tarda),
 *  - descarta lecturas muy imprecisas cuando ya hay una mejor reciente,
 *  - descarta saltos imposibles para alguien caminando,
 *  - suaviza con un filtro de Kalman ponderado por la precisión,
 *  - se reinicia si deja de recibir lecturas o al volver a la pestaña.
 */

const WATCH_OPTIONS: PositionOptions = {
    enableHighAccuracy: true,
    timeout: 20000,
    maximumAge: 0,
};

/** Lecturas peores que esto se ignoran si hay una buena de hace < 20 s. */
const MAX_ACCEPTED_ACCURACY_M = 100;
const RECENT_GOOD_FIX_MS = 20000;
/** Velocidad máxima creíble caminando/corriendo (m/s). */
const MAX_PLAUSIBLE_SPEED = 10;
/** Tras N saltos "imposibles" seguidos se asume que el error era la estimación previa. */
const OUTLIERS_BEFORE_RESET = 3;
/** Si no llega ninguna lectura en este tiempo, se reinicia el watch. */
const STALL_RESTART_MS = 30000;

const errorMessages: Record<number, { status: GeoStatus; message: string }> = {
    1: {
        status: 'denied',
        message: 'Permiso de ubicación denegado. Actívalo en la configuración del navegador para este sitio.',
    },
    2: {
        status: 'unavailable',
        message: 'No se pudo obtener la ubicación. Activa el GPS del celular y sal a un lugar con cielo despejado.',
    },
};

export const GeolocationProvider = ({ children }: { children: ReactNode }) => {
    const [position, setPosition] = useState<GeoPosition | null>(null);
    // Estado que reporta el propio watchPosition (los demás estados se derivan)
    const [status, setStatus] = useState<GeoStatus>('searching');
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [subscribers, setSubscribers] = useState(0);
    const [restartToken, setRestartToken] = useState(0);

    const filterRef = useRef(new GpsKalmanFilter(3));
    const lastAcceptedRef = useRef<{ accuracy: number; timestamp: number } | null>(null);
    const outlierCountRef = useRef(0);
    const lastUpdateRef = useRef(0);

    const subscribe = useCallback(() => {
        setSubscribers((n) => n + 1);
        return () => setSubscribers((n) => Math.max(0, n - 1));
    }, []);

    const retry = useCallback(() => setRestartToken((t) => t + 1), []);

    const handlePosition = useCallback((pos: GeolocationPosition) => {
        const { latitude, longitude, accuracy, heading, speed } = pos.coords;
        const timestamp = pos.timestamp || Date.now();
        lastUpdateRef.current = Date.now();

        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

        const filter = filterRef.current;
        const lastAccepted = lastAcceptedRef.current;

        // 1) Lectura muy imprecisa (WiFi/antena) cuando hay una buena reciente: ignorar.
        if (
            accuracy > MAX_ACCEPTED_ACCURACY_M &&
            lastAccepted &&
            lastAccepted.accuracy <= MAX_ACCEPTED_ACCURACY_M &&
            timestamp - lastAccepted.timestamp < RECENT_GOOD_FIX_MS
        ) {
            return;
        }

        const fix = { lat: latitude, lng: longitude, accuracy, timestamp };

        // 2) Salto imposible para alguien caminando: probablemente un rebote del GPS.
        if (filter.isInitialized && lastAccepted) {
            const dt = Math.max(1, (timestamp - lastAccepted.timestamp) / 1000);
            const jump = distanceMeters(filter.position, fix);
            const margin = accuracy + filter.accuracy;
            const impliedSpeed = Math.max(0, jump - margin) / dt;

            if (impliedSpeed > MAX_PLAUSIBLE_SPEED) {
                outlierCountRef.current += 1;
                if (outlierCountRef.current < OUTLIERS_BEFORE_RESET) return;
                // Varias lecturas coinciden en el "salto": la estimación previa era la errónea.
                filter.reset(fix);
            } else {
                filter.process(fix);
            }
        } else {
            filter.process(fix);
        }

        outlierCountRef.current = 0;
        lastAcceptedRef.current = { accuracy, timestamp };

        const filtered = filter.position;
        setPosition({
            lat: filtered.lat,
            lng: filtered.lng,
            // Los errores del GPS están correlacionados entre lecturas, así que la
            // varianza del filtro es demasiado optimista. Para decidir si avisar
            // se usa la precisión real reportada por el dispositivo.
            accuracy,
            rawAccuracy: accuracy,
            heading: heading !== null && Number.isFinite(heading) ? heading : null,
            speed: speed !== null && Number.isFinite(speed) ? speed : null,
            timestamp,
        });
        setStatus('active');
        setErrorMessage(null);
    }, []);

    const handleError = useCallback((error: GeolocationPositionError) => {
        // TIMEOUT (3): el watch sigue intentando; solo es error si aún no hay posición.
        if (error.code === 3) {
            setStatus((current) => (current === 'active' ? current : 'searching'));
            return;
        }
        const info = errorMessages[error.code];
        if (info) {
            setStatus(info.status);
            setErrorMessage(info.message);
        }
    }, []);

    const supported = typeof navigator !== 'undefined' && 'geolocation' in navigator;
    const secure = typeof window !== 'undefined' && window.isSecureContext;

    // Encender / apagar el GPS según haya consumidores
    useEffect(() => {
        if (subscribers === 0 || !supported || !secure) return;

        lastUpdateRef.current = Date.now();

        const watchId = navigator.geolocation.watchPosition(handlePosition, handleError, WATCH_OPTIONS);

        // Si el navegador deja de entregar lecturas (pasa en algunos Android), reiniciar.
        const stallTimer = window.setInterval(() => {
            if (Date.now() - lastUpdateRef.current > STALL_RESTART_MS) {
                setRestartToken((t) => t + 1);
            }
        }, 10000);

        return () => {
            navigator.geolocation.clearWatch(watchId);
            window.clearInterval(stallTimer);
        };
    }, [subscribers, restartToken, handlePosition, handleError, supported, secure]);

    // Al volver a la app (pantalla encendida / cambio de pestaña) reanudar el GPS
    useEffect(() => {
        const onVisible = () => {
            if (document.visibilityState === 'visible') setRestartToken((t) => t + 1);
        };
        document.addEventListener('visibilitychange', onVisible);
        return () => document.removeEventListener('visibilitychange', onVisible);
    }, []);

    // Reaccionar si el usuario concede o retira el permiso desde el navegador
    useEffect(() => {
        if (!navigator.permissions?.query) return;
        let permission: PermissionStatus | null = null;
        const onChange = () => {
            if (permission?.state === 'granted') setRestartToken((t) => t + 1);
            if (permission?.state === 'denied') {
                setStatus('denied');
                setErrorMessage(errorMessages[1].message);
            }
        };
        navigator.permissions
            .query({ name: 'geolocation' as PermissionName })
            .then((p) => {
                permission = p;
                p.addEventListener('change', onChange);
            })
            .catch(() => undefined);
        return () => permission?.removeEventListener('change', onChange);
    }, []);

    const value = useMemo(() => {
        let effectiveStatus: GeoStatus = status;
        let effectiveError = errorMessage;
        if (subscribers === 0) {
            effectiveStatus = 'idle';
        } else if (!supported) {
            effectiveStatus = 'unsupported';
            effectiveError = 'Este navegador no permite obtener la ubicación.';
        } else if (!secure) {
            effectiveStatus = 'insecure';
            effectiveError = 'La ubicación solo funciona en una conexión segura (https).';
        }
        return {
            position,
            status: effectiveStatus,
            quality: qualityFromAccuracy(position?.accuracy),
            errorMessage: effectiveError,
            subscribe,
            retry,
        };
    }, [position, status, errorMessage, subscribers, supported, secure, subscribe, retry]);

    return <GeolocationContext.Provider value={value}>{children}</GeolocationContext.Provider>;
};
