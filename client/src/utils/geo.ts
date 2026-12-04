import { calculateDistanceInMetres } from './distance';

export interface RawFix {
    lat: number;
    lng: number;
    accuracy: number; // metros (radio con ~68% de confianza)
    timestamp: number; // ms
}

/**
 * Filtro de Kalman simple para posiciones GPS.
 *
 * Combina cada lectura nueva con la estimación anterior ponderando por su
 * precisión: una lectura de ±5 m pesa mucho más que una de ±40 m. Así se
 * elimina el "temblor" del punto azul sin introducir mucho retraso al caminar.
 *
 * `processNoise` (m/s) modela cuánto puede moverse realmente la persona entre
 * lecturas. Para alguien caminando, 3 m/s es holgado.
 */
export class GpsKalmanFilter {
    private lat = 0;
    private lng = 0;
    private variance = -1; // m², < 0 = sin inicializar
    private lastTimestamp = 0;
    private readonly processNoise: number;

    constructor(processNoise = 3) {
        this.processNoise = processNoise;
    }

    get isInitialized() {
        return this.variance >= 0;
    }

    /** Precisión estimada del valor filtrado (m). */
    get accuracy() {
        return this.variance < 0 ? Infinity : Math.sqrt(this.variance);
    }

    get position() {
        return { lat: this.lat, lng: this.lng };
    }

    reset(fix: RawFix) {
        this.lat = fix.lat;
        this.lng = fix.lng;
        this.variance = fix.accuracy * fix.accuracy;
        this.lastTimestamp = fix.timestamp;
    }

    process(fix: RawFix) {
        const accuracy = Math.max(fix.accuracy, 1);

        if (this.variance < 0) {
            this.reset({ ...fix, accuracy });
            return;
        }

        const dt = Math.max(0, (fix.timestamp - this.lastTimestamp) / 1000);
        if (dt > 0) {
            this.variance += dt * this.processNoise * this.processNoise;
            this.lastTimestamp = fix.timestamp;
        }

        const gain = this.variance / (this.variance + accuracy * accuracy);
        this.lat += gain * (fix.lat - this.lat);
        this.lng += gain * (fix.lng - this.lng);
        this.variance = (1 - gain) * this.variance;
    }
}

export const distanceMeters = (
    a: { lat: number; lng: number },
    b: { lat: number; lng: number }
) => calculateDistanceInMetres(a.lat, a.lng, b.lat, b.lng);

/** Formatea una distancia para voz: "8 metros", "1 metro", "muy cerca". */
export const spokenDistance = (meters: number) => {
    if (meters < 2) return 'muy cerca';
    const rounded = Math.round(meters);
    return rounded === 1 ? '1 metro' : `${rounded} metros`;
};
