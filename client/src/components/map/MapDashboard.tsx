import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface MapDashboardProps {
    header: ReactNode;
    /** Contenido flotante entre el encabezado y el mapa (estado del GPS, etc.). */
    overlay?: ReactNode;
    map: ReactNode;
    nav: ReactNode;
    mapLabel?: string;
    onMapFocus?: () => void;
}

/**
 * Estructura común de las pantallas principales: encabezado azul, mapa y
 * barra de acciones. El mapa queda debajo de las curvas del encabezado y de
 * la barra para que se vea continuo.
 */
export const MapDashboard = ({ header, overlay, map, nav, mapLabel = 'Mapa del campus', onMapFocus }: MapDashboardProps) => (
    <div className="flex h-dvh flex-col overflow-hidden bg-surface">
        <div className="relative z-20 shrink-0">{header}</div>

        {overlay && <div className="relative z-30 -mt-16 mb-2 shrink-0 space-y-2 px-4 animate-fade-up">{overlay}</div>}

        <main
            className={cn('relative z-10 min-h-0 flex-1 animate-fade-in', overlay ? '-mt-4' : '-mt-16')}
            aria-label={mapLabel}
            tabIndex={onMapFocus ? 0 : undefined}
            onFocus={onMapFocus}
        >
            {map}
        </main>

        {nav}
    </div>
);
