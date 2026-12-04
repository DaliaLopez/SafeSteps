import { useContext, useEffect } from 'react';
import { GeolocationContext } from '../context/geolocationContext';

/**
 * Ubicación filtrada del usuario. Mientras algún componente use este hook con
 * `enabled = true`, el GPS permanece encendido; al desmontarse todos, se apaga.
 */
export const useGeolocation = (enabled = true) => {
    const context = useContext(GeolocationContext);
    if (!context) {
        throw new Error('useGeolocation debe usarse dentro de <GeolocationProvider>');
    }

    const { subscribe } = context;
    useEffect(() => {
        if (!enabled) return;
        return subscribe();
    }, [enabled, subscribe]);

    return context;
};
