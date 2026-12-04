import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface MapDashboardProps {
    header: ReactNode;
    /** Contenido flotante entre el encabezado y el mapa (estado del GPS, etc.). */
    overlay?: ReactNode;
    map: ReactNode;
    nav: ReactNode;
    /** Contenido extra del panel lateral (solo computador/tablet), p. ej. la leyenda. */
    aside?: ReactNode;
    mapLabel?: string;
    onMapFocus?: () => void;
}

/**
 * Estructura común de las pantallas principales.
 *
 * Celular: encabezado azul arriba, mapa en el centro y barra de acciones
 * abajo; el mapa queda debajo de las curvas para verse continuo.
 *
 * Computador/tablet (md+): panel lateral con el encabezado, el estado, las
 * acciones y la leyenda; el mapa ocupa el resto de la pantalla sin nada
 * encima. El panel usa `md:flex` y en celular `contents`, así sus hijos se
 * ordenan con `order` alrededor del mapa.
 */
export const MapDashboard = ({ header, overlay, map, nav, aside, mapLabel = 'Mapa del campus', onMapFocus }: MapDashboardProps) => (
    <div className="flex h-dvh flex-col overflow-hidden bg-surface md:flex-row">
        <div
            className={cn(
                'contents',
                'md:flex md:h-full md:w-[360px] md:shrink-0 md:flex-col md:gap-4 md:overflow-y-auto md:p-5 md:pr-0 lg:w-[400px]'
            )}
        >
            <div className="relative z-20 order-1 shrink-0 md:order-none">{header}</div>

            {overlay && (
                <div className="relative z-30 order-2 -mt-16 mb-2 shrink-0 space-y-2 px-4 animate-fade-up md:order-none md:mt-0 md:mb-0 md:px-0">
                    {overlay}
                </div>
            )}

            <div className="relative z-[1100] order-4 shrink-0 md:order-none">{nav}</div>

            {aside && <div className="hidden md:mt-auto md:block md:animate-fade-up">{aside}</div>}
        </div>

        <main
            className={cn(
                'relative z-10 order-3 min-h-0 flex-1 animate-fade-in',
                overlay ? '-mt-4' : '-mt-16',
                'md:order-none md:m-5 md:mt-5 md:overflow-hidden md:rounded-[32px] md:border md:border-line md:shadow-lift'
            )}
            aria-label={mapLabel}
            tabIndex={onMapFocus ? 0 : undefined}
            onFocus={onMapFocus}
        >
            {map}
        </main>
    </div>
);
