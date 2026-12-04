import { useEffect, useState } from 'react';
import { TriangleAlert, ChevronRight } from 'lucide-react';
import { MapView } from "../../components/map/MapView";
import { MapDashboard } from '../../components/map/MapDashboard';
import { GpsStatusBanner } from '../../components/map/GpsStatusBanner';
import NavbarNavegation from "../../components/accessibility/NavbarNavegation";
import HeaderNavegation from '../../components/accessibility/HeaderNavegation';
import { ReportMarkers } from '../../components/student/report/ReportMarkers';
import type { ReportDTO } from '../../types/reports.types';
import { getApprovedReportsService } from '../../services/admin.service';
import { useNavigationEngine } from '../../hooks/useNavigationEngine';
import { useAccessibilitySettings } from '../../hooks/useAccessibilitySettings';
import { useActiveAlerts } from '../../hooks/useActiveAlerts';
import { useWakeLock } from '../../hooks/useWakeLock';
import { useLocationsContext } from '../../providers/LocationsProvider';
import { problemLabel } from '../../utils/alertMessages';
import { spokenDistance } from '../../utils/geo';
import { speak } from '../../services/speech';
import { CAMPUS_CENTER } from '../../utils/campus';
import { MapLegend } from '../../components/map/MapLegend';
import { cn } from '../../utils/cn';

const LEVEL_TONE: Record<string, string> = {
    high: 'bg-red-50 text-red-600',
    medium: 'bg-orange-50 text-orange-500',
    low: 'bg-amber-50 text-amber-500',
};

export default function NavegationDashboard() {
    const { locations } = useLocationsContext();
    const { alerts } = useActiveAlerts();
    const { settings } = useAccessibilitySettings();
    const [reports, setReports] = useState<ReportDTO[]>([]);

    const engine = useNavigationEngine({ alerts, locations, settings });

    // La pantalla debe seguir encendida: si se apaga, se detienen el GPS y la voz
    useWakeLock(true);

    // Marcadores en el mapa (se recargan cuando cambian las alertas)
    useEffect(() => {
        getApprovedReportsService().then(setReports).catch(console.error);
    }, [alerts]);

    const repeatNavegationInfo = () => speak(engine.describeSurroundings());

    useEffect(() => {
        speak('Navegación activa. Te avisaré cuando te acerques a un peligro.');
    }, []);

    const nearest = engine.nearestAlert;
    const showNearest = nearest && nearest.distance <= 150;

    return (
        <MapDashboard
            header={<HeaderNavegation />}
            overlay={
                <>
                    <GpsStatusBanner
                        status={engine.status}
                        quality={engine.quality}
                        position={engine.position}
                        errorMessage={engine.errorMessage}
                        alertsPaused={engine.alertsPaused}
                        onRetry={engine.retry}
                    />
                    {showNearest && (
                        <button
                            type="button"
                            onClick={() => speak(engine.describeNearestAlert())}
                            className="group flex w-full items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 text-left shadow-soft transition-all duration-200 hover:shadow-lift active:scale-[0.98] animate-scale-in"
                            aria-label={`Peligro más cercano: ${problemLabel(nearest.alert)} a ${spokenDistance(nearest.distance)}. Toca para escuchar detalles.`}
                        >
                            <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', LEVEL_TONE[nearest.alert.danger_level] ?? LEVEL_TONE.medium)} aria-hidden="true">
                                <TriangleAlert size={20} />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-xs text-muted">Peligro más cercano</span>
                                <span className="block truncate text-sm font-bold capitalize text-ink">{problemLabel(nearest.alert)}</span>
                            </span>
                            <span className="text-lg font-black tabular-nums text-ink">{Math.round(nearest.distance)} m</span>
                            <ChevronRight size={18} className="text-slate-300 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                        </button>
                    )}
                </>
            }
            mapLabel="Mapa de navegación en tiempo real"
            map={
                <MapView center={CAMPUS_CENTER} zoom={18} followMode="follow" topInset={16} bottomInset={44}>
                    <ReportMarkers reports={reports} />
                </MapView>
            }
            aside={<MapLegend alertCount={alerts.length} />}
            nav={<NavbarNavegation onRepeat={repeatNavegationInfo} />}
        />
    );
}
