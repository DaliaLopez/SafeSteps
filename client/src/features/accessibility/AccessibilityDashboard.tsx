import { useCallback, useEffect, useState } from 'react';
import NavbarAccessibility from "../../components/accessibility/NavbarAccessibility";
import Header from "../../components/Header";
import { MapView } from "../../components/map/MapView";
import { MapDashboard } from '../../components/map/MapDashboard';
import { useAuth } from '../../context/AuthContext';
import { getApprovedReportsService } from '../../services/admin.service';
import { ReportMarkers } from '../../components/student/report/ReportMarkers';
import type { ReportDTO } from '../../types/reports.types';
import useSupabase from '../../hooks/useSupabase';
import { useAccessibilitySettings } from '../../hooks/useAccessibilitySettings';
import { speak } from '../../services/speech';
import { CAMPUS_CENTER } from '../../utils/campus';
import { MapLegend } from '../../components/map/MapLegend';

export default function AccessibilityDashboard() {
    const { user } = useAuth();
    const [reports, setReports] = useState<ReportDTO[]>([]);
    const supabase = useSupabase();

    // Carga volumen y velocidad de voz del usuario
    useAccessibilitySettings();

    useEffect(() => {
        const loadReports = () => getApprovedReportsService().then(setReports).catch(console.error);
        loadReports();

        let timer: number | undefined;
        const channel = supabase
            .channel("realtime-alerts-accessibility")
            .on("postgres_changes", { event: "*", schema: "public", table: "alerts" }, () => {
                window.clearTimeout(timer);
                timer = window.setTimeout(loadReports, 300);
            })
            .subscribe();

        return () => {
            window.clearTimeout(timer);
            supabase.removeChannel(channel);
        };
    }, [supabase]);

    const userName = user?.name;
    const repeatDashboardInfo = useCallback(() => {
        const welcome = userName ? `Hola, ${userName}.` : 'Hola.';
        speak(`${welcome} Pantalla principal. Abajo tienes: iniciar navegación, repetir información y ver perfil.`);
    }, [userName]);

    useEffect(() => {
        repeatDashboardInfo();
    }, [repeatDashboardInfo]);

    return (
        <MapDashboard
            header={
                <div tabIndex={0} className="outline-none" onFocus={() => speak(`Hola, ${user?.name || 'usuario'}.`)}>
                    <Header />
                </div>
            }
            map={
                <MapView center={CAMPUS_CENTER} zoom={17} followMode="once" topInset={72} bottomInset={44}>
                    <ReportMarkers reports={reports} />
                </MapView>
            }
            mapLabel="Mapa de la universidad"
            onMapFocus={() => speak('Mapa de la universidad')}
            aside={<MapLegend alertCount={reports.length} />}
            nav={<NavbarAccessibility onRepeat={repeatDashboardInfo} />}
        />
    );
}
