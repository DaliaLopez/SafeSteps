import { useCallback, useEffect, useRef, useState } from 'react';
import { useGeolocation } from './useGeolocation';
import { distanceMeters, spokenDistance } from '../utils/geo';
import { findZoneAt } from '../utils/zones';
import {
    alertDetailMessage,
    alertMessage,
    problemLabel,
    zoneEnterMessage,
    zoneExitMessage,
} from '../utils/alertMessages';
import { prefetchSpeech, speak } from '../services/speech';
import { createNotificationService } from '../services/accessibility.service';
import type { ActiveAlert, NavigationSettings, ZoneLocation } from '../types/navigation.types';

/*
 * Reglas para que las alertas salten cuando la persona se acerca de verdad,
 * ni desde lejos ni demasiado tarde. Los parámetros se ajustaron simulando
 * miles de recorridos con GPS ruidoso (±5, ±8 y ±12 m), saltos del GPS y
 * ubicaciones aproximadas por WiFi/antena (±40–80 m):
 *
 * 1. Compuerta de precisión: si el GPS reporta un error mayor que
 *    (distancia de alerta + 15 m), con tope de 25 m, no se avisa: es una
 *    ubicación aproximada (WiFi/antena) y no se sabe si la persona está a
 *    5 m o a 60 m. Si hay un peligro cerca, se informa que la señal es débil.
 * 2. Los saltos imposibles del GPS ya se descartan en GeolocationProvider, y
 *    la posición llega suavizada por el filtro de Kalman.
 * 3. Avisar con antelación: el radio de aviso crece un poco con la
 *    incertidumbre (½ de la precisión) y con la velocidad de acercamiento
 *    (3 s de margen), con un máximo de +8 m. Así no se avisa tarde al caminar,
 *    y el mensaje dice la distancia real estimada ("a 14 metros").
 * 4. Histéresis: tras avisar, la alerta no se repite hasta que la persona se
 *    aleja más de (radio + 15 m) y vuelve, o hasta 60 s después si la
 *    repetición automática está activada.
 * 5. Se anuncia una sola alerta por lectura: la más cercana.
 */
const ACCURACY_HARD_LIMIT_M = 25;
const ACCURACY_MARGIN_M = 15;
const REQUIRED_CONFIRMATIONS = 1;
const UNCERTAINTY_FACTOR = 0.5;
const APPROACH_LEAD_S = 3;
const MAX_EARLY_MARGIN_M = 8;
const REARM_MARGIN_M = 15;
const APPROACH_WINDOW_S = 4;
const REPEAT_INTERVAL_MS = 60_000;
const WEAK_SIGNAL_NOTICE_INTERVAL_MS = 120_000;
const WEAK_SIGNAL_NOTICE_RADIUS_M = 80;

/** Al acercarse a menos de esto, se precargan los audios de la alerta. */
const PREFETCH_RADIUS_M = 90;
const WEAK_SIGNAL_MESSAGE = 'Señal GPS débil. Avanza con precaución, las alertas pueden no ser exactas.';

const ZONE_ACCURACY_LIMIT_M = 20;
const ZONE_CONFIRMATIONS = 2;

const VIBRATION_PATTERNS: Record<NavigationSettings['vibrationIntensity'], number[]> = {
    Suave: [150],
    Media: [250, 120, 250],
    Fuerte: [450, 150, 450, 150, 450],
};

interface AlertTrack {
    hits: number;
    armed: boolean;
    lastSpokenAt: number;
    /** Distancias recientes para estimar la velocidad de acercamiento. */
    history: { t: number; d: number }[];
}

export interface NearestAlert {
    alert: ActiveAlert;
    distance: number;
}

interface UseNavigationEngineArgs {
    alerts: ActiveAlert[];
    locations: ZoneLocation[];
    settings: NavigationSettings;
    enabled?: boolean;
}

/** Frases que se pueden decir para una alerta según la distancia de aviso. */
const likelyAlertPhrases = (alert: ActiveAlert, alertDistance: number) => {
    const phrases = [alertMessage(alert, 0)];
    const from = Math.max(2, alertDistance - 4);
    const to = alertDistance + MAX_EARLY_MARGIN_M + 1;
    for (let d = from; d <= to; d++) phrases.push(alertMessage(alert, d));
    return phrases;
};

const hasCoordinates = (alert: ActiveAlert): alert is ActiveAlert & { latitude: number; longitude: number } =>
    Number.isFinite(Number(alert.latitude)) &&
    Number.isFinite(Number(alert.longitude)) &&
    alert.latitude !== null &&
    alert.longitude !== null;

export const useNavigationEngine = ({ alerts, locations, settings, enabled = true }: UseNavigationEngineArgs) => {
    const geo = useGeolocation(enabled);
    const { position } = geo;

    const [nearestAlert, setNearestAlert] = useState<NearestAlert | null>(null);
    const [currentZone, setCurrentZone] = useState<ZoneLocation | null>(null);
    const [alertsPaused, setAlertsPaused] = useState(false);

    // Datos más recientes accesibles desde el procesamiento sin reiniciar el GPS
    const alertsRef = useRef(alerts);
    const locationsRef = useRef(locations);
    const settingsRef = useRef(settings);
    useEffect(() => {
        alertsRef.current = alerts;
        locationsRef.current = locations;
        settingsRef.current = settings;
    }, [alerts, locations, settings]);

    const tracksRef = useRef(new Map<string, AlertTrack>());
    const zoneStateRef = useRef<{
        current: ZoneLocation | null;
        candidateId: string | null | undefined;
        candidateHits: number;
        initialized: boolean;
    }>({ current: null, candidateId: undefined, candidateHits: 0, initialized: false });
    const weakNoticeAtRef = useRef(0);
    const prefetchedRef = useRef(new Set<string>());
    const lastTimestampRef = useRef(0);

    // Olvidar el estado de alertas que ya no existen (resueltas por el admin)
    useEffect(() => {
        const ids = new Set(alerts.map((a) => a.id));
        for (const id of tracksRef.current.keys()) {
            if (!ids.has(id)) tracksRef.current.delete(id);
        }
    }, [alerts]);

    const vibrate = useCallback(() => {
        const s = settingsRef.current;
        if (!s.vibrationActive || typeof navigator.vibrate !== 'function') return;
        navigator.vibrate(VIBRATION_PATTERNS[s.vibrationIntensity] ?? VIBRATION_PATTERNS.Media);
    }, []);

    useEffect(() => {
        if (!enabled || !position || position.timestamp === lastTimestampRef.current) return;
        lastTimestampRef.current = position.timestamp;

        const s = settingsRef.current;
        const now = Date.now();
        const userPos = { lat: position.lat, lng: position.lng };

        // --- Distancias a las alertas ---------------------------------------
        const withDistance = alertsRef.current
            .filter(hasCoordinates)
            .map((alert) => ({
                alert,
                distance: distanceMeters(userPos, { lat: Number(alert.latitude), lng: Number(alert.longitude) }),
            }))
            .sort((a, b) => a.distance - b.distance);

        setNearestAlert(withDistance[0] ?? null);

        // Precargar la voz de las alertas cercanas: cuando haya que avisar,
        // el audio natural ya estará listo y sonará sin demora.
        for (const { alert, distance } of withDistance) {
            if (distance > PREFETCH_RADIUS_M) break;
            const key = `${alert.id}|${s.alertDistance}`;
            if (prefetchedRef.current.has(key)) continue;
            prefetchedRef.current.add(key);
            prefetchSpeech(likelyAlertPhrases(alert, s.alertDistance));
        }

        // --- 1. Compuerta de precisión ------------------------------------------
        const accuracyLimit = Math.min(ACCURACY_HARD_LIMIT_M, s.alertDistance + ACCURACY_MARGIN_M);
        const reliable = position.accuracy <= accuracyLimit;
        setAlertsPaused(!reliable);

        if (!reliable) {
            // Las confirmaciones solo cuentan con lecturas fiables
            tracksRef.current.forEach((track) => {
                track.hits = 0;
            });
            const hazardNearby = withDistance.some((d) => d.distance <= WEAK_SIGNAL_NOTICE_RADIUS_M);
            if (hazardNearby && now - weakNoticeAtRef.current > WEAK_SIGNAL_NOTICE_INTERVAL_MS) {
                weakNoticeAtRef.current = now;
                speak(WEAK_SIGNAL_MESSAGE);
            }
        } else {
            // --- 3 y 4. Radio de aviso adaptativo + histéresis ---------------------
            const rearmDistance = s.alertDistance + REARM_MARGIN_M;
            let candidate: { alert: ActiveAlert; distance: number; track: AlertTrack } | null = null;

            for (const { alert, distance } of withDistance) {
                const track =
                    tracksRef.current.get(alert.id) ?? { hits: 0, armed: true, lastSpokenAt: 0, history: [] };

                // Velocidad de acercamiento (m/s) en los últimos segundos, entre 0 y 2
                track.history.push({ t: now, d: distance });
                while (track.history.length && now - track.history[0].t > APPROACH_WINDOW_S * 1000) {
                    track.history.shift();
                }
                const oldest = track.history[0];
                const elapsed = (now - oldest.t) / 1000;
                const approachSpeed =
                    track.history.length > 2 && elapsed >= 1
                        ? Math.min(2, Math.max(0, (oldest.d - distance) / elapsed))
                        : 0;

                const triggerDistance = Math.min(
                    s.alertDistance + MAX_EARLY_MARGIN_M,
                    s.alertDistance + position.accuracy * UNCERTAINTY_FACTOR + approachSpeed * APPROACH_LEAD_S
                );

                if (distance <= triggerDistance) {
                    track.hits += 1;
                } else {
                    track.hits = 0;
                    if (distance > rearmDistance) track.armed = true;
                }
                tracksRef.current.set(alert.id, track);

                if (track.hits >= REQUIRED_CONFIRMATIONS) {
                    const due = track.armed || (s.autoRepeat && now - track.lastSpokenAt > REPEAT_INTERVAL_MS);
                    if (due && (!candidate || distance < candidate.distance)) {
                        candidate = { alert, distance, track };
                    }
                }
            }

            // --- 5. Anunciar la más cercana --------------------------------------
            if (candidate) {
                candidate.track.armed = false;
                candidate.track.lastSpokenAt = now;
                speak(alertMessage(candidate.alert, candidate.distance), { priority: 'alert' });
                vibrate();
                createNotificationService({ alert_id: candidate.alert.id }).catch(() => undefined);
            }
        }

        // --- Zonas del campus (edificios, baños, rampas...) -----------------------
        if (position.accuracy <= ZONE_ACCURACY_LIMIT_M) {
            const zoneState = zoneStateRef.current;
            const found = findZoneAt(locationsRef.current, position.lat, position.lng);
            const foundId = found?.id ?? null;
            const currentId = zoneState.current?.id ?? null;

            if (foundId === currentId) {
                zoneState.candidateId = undefined;
                zoneState.candidateHits = 0;
                if (!zoneState.initialized) zoneState.initialized = true;
            } else {
                if (zoneState.candidateId === foundId) {
                    zoneState.candidateHits += 1;
                } else {
                    zoneState.candidateId = foundId;
                    zoneState.candidateHits = 1;
                }

                if (zoneState.candidateHits >= ZONE_CONFIRMATIONS) {
                    const previous = zoneState.current;
                    const isFirst = !zoneState.initialized;
                    zoneState.current = found;
                    zoneState.initialized = true;
                    zoneState.candidateId = undefined;
                    zoneState.candidateHits = 0;
                    setCurrentZone(found);

                    // "Solo riesgo" = solo obstáculos; "Todas" = también lugares
                    if (s.alertType === 'Todas') {
                        if (found) speak(zoneEnterMessage(found, isFirst));
                        else if (previous) speak(zoneExitMessage(previous));
                    }
                }
            }
        }
    }, [position, enabled, vibrate]);

    // Frases fijas de la navegación, precargadas al iniciar
    useEffect(() => {
        if (enabled) prefetchSpeech([WEAK_SIGNAL_MESSAGE, 'Navegación detenida.', 'No hay peligros reportados cerca.']);
    }, [enabled]);

    /** Resumen hablado para el botón "Repetir información". */
    const describeSurroundings = useCallback(() => {
        const parts: string[] = [];

        if (!position) {
            parts.push(geo.errorMessage ?? 'Buscando tu ubicación.');
        } else {
            if (currentZone) parts.push(`Estás en ${currentZone.name}.`);

            if (nearestAlert && nearestAlert.distance <= 150) {
                parts.push(
                    `Peligro más cercano: ${problemLabel(nearestAlert.alert)} a ${spokenDistance(nearestAlert.distance)}.`
                );
            } else {
                parts.push('No hay peligros reportados cerca.');
            }

            const accuracy = Math.round(position.accuracy);
            parts.push(
                alertsPaused
                    ? `Señal GPS débil, precisión de ${accuracy} metros. Las alertas están en pausa.`
                    : `Precisión del GPS: ${accuracy} metros.`
            );
        }
        return parts.join(' ');
    }, [position, geo.errorMessage, currentZone, nearestAlert, alertsPaused]);

    const describeNearestAlert = useCallback(
        () => (nearestAlert ? alertDetailMessage(nearestAlert.alert, nearestAlert.distance) : 'No hay peligros reportados cerca.'),
        [nearestAlert]
    );

    return {
        ...geo,
        nearestAlert,
        currentZone,
        alertsPaused,
        describeSurroundings,
        describeNearestAlert,
    };
};
