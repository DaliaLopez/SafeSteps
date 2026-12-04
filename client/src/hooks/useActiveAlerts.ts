import { useCallback, useEffect, useState } from 'react';
import useSupabase from './useSupabase';
import { getAlertsForAccessibilityService } from '../services/student.service';
import type { ActiveAlert } from '../types/navigation.types';

/** Alertas activas, actualizadas en tiempo real cuando el admin aprueba o resuelve. */
export const useActiveAlerts = () => {
    const supabase = useSupabase();
    const [alerts, setAlerts] = useState<ActiveAlert[]>([]);
    const [loading, setLoading] = useState(true);

    const refresh = useCallback(
        () =>
            getAlertsForAccessibilityService()
                .then(setAlerts)
                .catch((error) => console.error('Error cargando alertas:', error))
                .finally(() => setLoading(false)),
        []
    );

    useEffect(() => {
        refresh();

        let timer: number | undefined;
        const scheduleRefresh = () => {
            window.clearTimeout(timer);
            timer = window.setTimeout(refresh, 300);
        };

        const channel = supabase
            .channel(`active-alerts-${Math.random().toString(36).slice(2)}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'alerts' }, scheduleRefresh)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, scheduleRefresh)
            .subscribe();

        return () => {
            window.clearTimeout(timer);
            supabase.removeChannel(channel);
        };
    }, [supabase, refresh]);

    return { alerts, loading, refresh };
};
