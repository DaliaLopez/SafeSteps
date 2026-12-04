import type { GeoPosition, GeoQuality, GeoStatus } from '../../context/geolocationContext';

interface GpsStatusBannerProps {
    status: GeoStatus;
    quality: GeoQuality;
    position: GeoPosition | null;
    errorMessage: string | null;
    alertsPaused?: boolean;
    onRetry?: () => void;
}

const styles: Record<string, { box: string; dot: string }> = {
    good: { box: 'bg-emerald-50/95 text-emerald-800 border-emerald-200', dot: 'bg-emerald-500' },
    fair: { box: 'bg-amber-50/95 text-amber-800 border-amber-200', dot: 'bg-amber-500' },
    poor: { box: 'bg-red-50/95 text-red-800 border-red-200', dot: 'bg-red-500' },
    error: { box: 'bg-red-50/95 text-red-800 border-red-200', dot: 'bg-red-500' },
    info: { box: 'bg-white/95 text-brand-700 border-brand-100', dot: 'bg-brand-500' },
};

/** Estado del GPS visible y anunciado por lectores de pantalla (aria-live). */
export const GpsStatusBanner = ({
    status,
    quality,
    position,
    errorMessage,
    alertsPaused = false,
    onRetry,
}: GpsStatusBannerProps) => {
    let tone = 'info';
    let text = 'Buscando señal GPS…';
    let showRetry = false;

    if (status === 'denied' || status === 'unavailable' || status === 'unsupported' || status === 'insecure') {
        tone = 'error';
        text = errorMessage ?? 'No se puede obtener la ubicación.';
        showRetry = status === 'denied' || status === 'unavailable';
    } else if (position) {
        const accuracy = Math.round(position.accuracy);
        if (quality === 'good') {
            tone = 'good';
            text = `GPS preciso (±${accuracy} m)`;
        } else if (quality === 'fair') {
            tone = 'fair';
            text = `GPS aceptable (±${accuracy} m)`;
        } else {
            tone = 'poor';
            text = `Señal GPS débil (±${accuracy} m)`;
        }
        if (alertsPaused) text += ' · alertas en pausa hasta mejorar la señal';
    }

    return (
        <div
            role="status"
            aria-live="polite"
            className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-xs font-semibold shadow-soft backdrop-blur transition-colors duration-500 ${styles[tone].box}`}
        >
            <span className="flex items-center gap-2">
                <span className="relative flex size-2.5 shrink-0" aria-hidden="true">
                    <span className={`absolute inset-0 rounded-full animate-ring ${styles[tone].dot}`} />
                    <span className={`relative size-2.5 rounded-full ${styles[tone].dot}`} />
                </span>
                <span key={text} className="animate-fade-in">{text}</span>
            </span>
            {showRetry && onRetry && (
                <button
                    type="button"
                    onClick={onRetry}
                    className="shrink-0 rounded-xl bg-white px-3 py-1.5 text-xs font-bold shadow-soft transition-transform hover:-translate-y-0.5 active:scale-95"
                >
                    Reintentar
                </button>
            )}
        </div>
    );
};
