import Boom from '@hapi/boom';
import { pool } from '../../config/database';
import type { CreateAlertDTO } from './alerts.types';

export const createAlertService = async (alert: CreateAlertDTO) => {
    const result = await pool.query(
        `
        INSERT INTO alerts (location_id, message, latitude, longitude)
        VALUES ($1, $2, $3, $4)
        RETURNING *
        `,
        [
            alert.location_id ?? null,
            alert.message,
            alert.latitude ?? null,
            alert.longitude ?? null,
        ]
    );

    return result.rows[0];
};

export const getAlertByLocationService = async (locationId: string) => {
    const result = await pool.query(
        `SELECT a.id, a.message, l.name AS building_name
        FROM alerts a
        JOIN locations l ON a.location_id = l.id
        WHERE a.location_id = $1
        AND a.is_active = true
        ORDER BY a.created_at DESC
        LIMIT 1`,
        [locationId]
    );

    return result.rows[0] ?? null;
};

/**
 * Alertas activas para el motor de navegación.
 * - El tipo de problema y el nivel de riesgo salen del reporte enlazado.
 * - LEFT JOIN a locations: si la zona se borra, el obstáculo sigue existiendo
 *   físicamente, así que la alerta se sigue mostrando.
 */
export const getAlertsForAccessibilityService = async () => {
    const result = await pool.query(
        `
        SELECT
            a.id,
            a.location_id,
            a.report_id,
            a.message AS description,
            a.latitude,
            a.longitude,
            a.created_at,
            COALESCE(r.location_name, l.name) AS location_name,
            l.type AS location_fixed_type,
            COALESCE(r.problem_type, 'obstacle') AS problem_type,
            COALESCE(r.danger_level, 'medium') AS danger_level
        FROM alerts a
        LEFT JOIN reports r ON r.id = a.report_id
        LEFT JOIN locations l ON l.id = a.location_id AND l.is_deleted = false
        WHERE a.is_active = true
        ORDER BY a.created_at DESC
        `
    );

    return result.rows;
};

export const deactivateAlertService = async (alertId: string) => {
    const result = await pool.query(
        `UPDATE alerts
        SET is_active = false
        WHERE id = $1
        RETURNING *`,
        [alertId]
    );

    if (result.rows.length === 0) {
        throw Boom.notFound('Alert not found');
    }

    return result.rows[0];
};
