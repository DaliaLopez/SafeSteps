import type { ActiveAlert, ZoneLocation } from '../types/navigation.types';
import { spokenDistance } from './geo';
import { ZONE_LABELS } from './zones';

/** Nombres cortos para que el mensaje se entienda en 2–3 segundos. */
export const PROBLEM_SHORT: Record<string, string> = {
    obstacle: 'obstáculo',
    damaged_stairs: 'escalera dañada',
    slippery_ramp: 'rampa resbalosa',
    broken_elevator: 'ascensor fuera de servicio',
    blocked_path: 'camino bloqueado',
};

const LEVEL_PREFIX: Record<string, string> = {
    high: '¡Peligro!',
    medium: 'Cuidado.',
    low: 'Atención.',
};

export const LEVEL_LABEL: Record<string, string> = {
    high: 'alto',
    medium: 'medio',
    low: 'bajo',
};

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export const problemLabel = (alert: Pick<ActiveAlert, 'problem_type'>) =>
    PROBLEM_SHORT[alert.problem_type] ?? 'obstáculo';

/**
 * Mensaje de alerta automática. Corto a propósito:
 *   "¡Peligro! Escalera dañada a 8 metros."
 *   "Cuidado. Obstáculo muy cerca."
 */
export const alertMessage = (alert: ActiveAlert, distance: number) => {
    const prefix = LEVEL_PREFIX[alert.danger_level] ?? LEVEL_PREFIX.medium;
    const problem = capitalize(problemLabel(alert));
    const where = distance < 2 ? 'muy cerca' : `a ${spokenDistance(distance)}`;
    return `${prefix} ${problem} ${where}.`;
};

/** Versión detallada, solo cuando el usuario pide "Repetir información". */
export const alertDetailMessage = (alert: ActiveAlert, distance: number | null) => {
    const parts = [capitalize(problemLabel(alert))];
    if (distance !== null) parts[0] += distance < 2 ? ' muy cerca' : ` a ${spokenDistance(distance)}`;
    parts.push(`Riesgo ${LEVEL_LABEL[alert.danger_level] ?? 'medio'}`);
    if (alert.description?.trim()) parts.push(alert.description.trim());
    return parts.join('. ') + '.';
};

export const zoneEnterMessage = (zone: ZoneLocation, isFirst: boolean) => {
    if (zone.type === 'building') {
        return isFirst ? `Estás en ${zone.name}.` : `Entraste a ${zone.name}.`;
    }
    const label = ZONE_LABELS[zone.type] ?? 'Zona';
    return `${label}: ${zone.name}.`;
};

export const zoneExitMessage = (zone: ZoneLocation) => `Saliste de ${zone.name}.`;
