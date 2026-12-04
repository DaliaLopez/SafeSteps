import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getAccessibilitySettingsService } from '../services/accessibility-settings.service';
import { applyAccessibilitySettings } from '../services/speech';
import type { NavigationSettings } from '../types/navigation.types';
import type { AccessibilitySettings } from '../types/accessibility-settings.types';

export const DEFAULT_NAVIGATION_SETTINGS: NavigationSettings = {
    alertDistance: 10,
    alertType: 'Solo riesgo',
    autoRepeat: true,
    vibrationActive: true,
    vibrationIntensity: 'Media',
};

export const parseAlertDistance = (value: string | undefined) => {
    const meters = parseInt(value ?? '', 10);
    return Number.isFinite(meters) && meters > 0 ? meters : DEFAULT_NAVIGATION_SETTINGS.alertDistance;
};

export const toNavigationSettings = (settings: AccessibilitySettings): NavigationSettings => ({
    alertDistance: parseAlertDistance(settings.alert_distance),
    alertType: settings.alert_type === 'Todas' ? 'Todas' : 'Solo riesgo',
    autoRepeat: settings.auto_repeat ?? true,
    vibrationActive: settings.vibration_active ?? true,
    vibrationIntensity: (['Suave', 'Media', 'Fuerte'] as const).includes(
        settings.vibration_intensity as NavigationSettings['vibrationIntensity']
    )
        ? (settings.vibration_intensity as NavigationSettings['vibrationIntensity'])
        : 'Media',
});

/**
 * Carga la configuración de accesibilidad del usuario y aplica volumen y
 * velocidad al motor de voz.
 */
export const useAccessibilitySettings = () => {
    const { user } = useAuth();
    const [settings, setSettings] = useState<NavigationSettings>(DEFAULT_NAVIGATION_SETTINGS);
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        if (!user?.id) return;
        let cancelled = false;

        getAccessibilitySettingsService(user.id)
            .then((data) => {
                if (cancelled) return;
                applyAccessibilitySettings(data);
                setSettings(toNavigationSettings(data));
            })
            .catch((error) => console.error('Error cargando configuración de accesibilidad:', error))
            .finally(() => {
                if (!cancelled) setLoaded(true);
            });

        return () => {
            cancelled = true;
        };
    }, [user?.id]);

    return { settings, loaded };
};
