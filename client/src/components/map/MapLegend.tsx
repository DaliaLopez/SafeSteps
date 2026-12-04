import { Card } from '../ui/Card';

const ITEMS = [
    { label: 'Riesgo alto', cls: 'bg-[#EF4444]' },
    { label: 'Riesgo medio', cls: 'bg-[#F97316]' },
    { label: 'Riesgo bajo', cls: 'bg-[#EAB308]' },
];

interface MapLegendProps {
    /** Número de alertas visibles en el mapa. */
    alertCount?: number;
    showUser?: boolean;
}

/** Leyenda del mapa (panel lateral en computador/tablet). */
export const MapLegend = ({ alertCount, showUser = true }: MapLegendProps) => (
    <Card className="space-y-4 p-5">
        {alertCount !== undefined && (
            <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-ink">Alertas en el mapa</span>
                <span key={alertCount} className="grid min-w-9 place-items-center rounded-full bg-brand-50 px-2.5 py-1 text-sm font-black tabular-nums text-brand-600 animate-pop">
                    {alertCount}
                </span>
            </div>
        )}
        <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Leyenda</p>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs text-ink-soft">
                {ITEMS.map((item) => (
                    <li key={item.label} className="flex items-center gap-2">
                        <span className={`size-3 rotate-45 rounded-[50%_50%_50%_0] ${item.cls}`} aria-hidden="true" />
                        {item.label}
                    </li>
                ))}
                {showUser && (
                    <li className="flex items-center gap-2">
                        <span className="relative size-3 rounded-full border-2 border-white bg-brand-500 shadow-[0_0_0_3px_rgb(41_107_255/0.25)]" aria-hidden="true" />
                        Tu ubicación
                    </li>
                )}
            </ul>
        </div>
    </Card>
);
