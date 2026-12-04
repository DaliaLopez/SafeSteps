import { useMemo } from 'react';
import { Volume2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useGeolocation } from '../hooks/useGeolocation';
import { useLocationsContext } from '../providers/LocationsProvider';
import { findZoneAt } from '../utils/zones';
import { HeroHeader } from './ui/HeroHeader';
import { cn } from '../utils/cn';

/** Con más error que esto no se intenta adivinar en qué zona está el usuario. */
const ZONE_MAX_ACCURACY_M = 35;

export default function Header() {
    const { user } = useAuth();
    const showLocation = user?.role === 'accessibility' || user?.role === 'student';

    // El GPS solo se enciende para quien ve su ubicación en el encabezado
    const { position, status, errorMessage } = useGeolocation(showLocation);
    const { locations } = useLocationsContext();

    // La zona se calcula en el dispositivo con los polígonos ya cargados:
    // sin una petición al servidor en cada lectura del GPS.
    const locationText = useMemo(() => {
        if (status === 'denied' || status === 'unavailable' || status === 'unsupported' || status === 'insecure') {
            return errorMessage ?? 'Ubicación no disponible';
        }
        if (!position) return 'Buscando ubicación…';
        if (position.accuracy > ZONE_MAX_ACCURACY_M) {
            return `Ubicación aproximada (±${Math.round(position.accuracy)} m)`;
        }
        const zone = findZoneAt(locations, position.lat, position.lng);
        return zone ? zone.name : 'Fuera de las zonas registradas';
    }, [position, status, errorMessage, locations]);

    const dotColor =
        !position ? 'bg-white/50' : position.accuracy <= 15 ? 'bg-emerald-300' : position.accuracy <= 35 ? 'bg-amber-300' : 'bg-red-300';

    const firstName = user?.name?.split(' ')[0];

    return (
        <HeroHeader
            title={<>¡Hola, {firstName || 'bienvenido/a'}!</>}
            icon={user?.role === 'accessibility' ? <Volume2 size={30} /> : undefined}
        >
            {user?.role === 'admin' && <p className="text-sm text-white/85">Panel de administración</p>}
            {showLocation && (
                <div className="flex flex-col items-start gap-1">
                    <p className="text-xs text-white/75">Tu ubicación actual</p>
                    <div
                        className="flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 backdrop-blur-sm"
                        role="status"
                        aria-live="polite"
                    >
                        <span className="relative flex size-2.5 shrink-0" aria-hidden="true">
                            <span className={cn('absolute inset-0 rounded-full animate-ring', dotColor)} />
                            <span className={cn('relative size-2.5 rounded-full', dotColor)} />
                        </span>
                        <p key={locationText} className="text-xs font-medium text-white animate-fade-in">{locationText}</p>
                    </div>
                </div>
            )}
        </HeroHeader>
    );
}
