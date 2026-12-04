import { useEffect } from 'react';

/**
 * Mantiene la pantalla encendida mientras `active` sea true.
 * Si la pantalla se apaga, el navegador suspende la página y con ella el GPS
 * y las alertas de voz, así que durante la navegación es imprescindible.
 */
export const useWakeLock = (active: boolean) => {
    useEffect(() => {
        if (!active || !('wakeLock' in navigator)) return;

        let sentinel: WakeLockSentinel | null = null;
        let cancelled = false;

        const request = async () => {
            try {
                const lock = await navigator.wakeLock.request('screen');
                if (cancelled) {
                    await lock.release();
                    return;
                }
                sentinel = lock;
            } catch {
                // Puede fallar si la página no está visible; se reintenta al volver
            }
        };

        const onVisibility = () => {
            if (document.visibilityState === 'visible') request();
        };

        request();
        document.addEventListener('visibilitychange', onVisibility);

        return () => {
            cancelled = true;
            document.removeEventListener('visibilitychange', onVisibility);
            sentinel?.release().catch(() => undefined);
        };
    }, [active]);
};
