import Boom from '@hapi/boom';
import { pool } from '../../config/database';
import type { CreateNotificationDTO } from './notifications.types';

export const createNotificationService = async (
    data: CreateNotificationDTO
) => {
    // Evita duplicados si el mismo usuario pasa varias veces por la alerta
    const lastNotification = await pool.query(
        `SELECT * FROM notifications
        WHERE user_id = $1
        AND alert_id = $2
        AND created_at > NOW() - INTERVAL '3 minutes'
        ORDER BY created_at DESC
        LIMIT 1`,
        [data.user_id, data.alert_id]
    );

    if (lastNotification.rows.length > 0) {
        return lastNotification.rows[0];
    }

    // Solo se registra si la alerta existe y sigue activa
    const result = await pool.query(
        `INSERT INTO notifications (user_id, alert_id)
        SELECT $1, $2
        WHERE EXISTS (
            SELECT 1 FROM alerts a
            WHERE a.id = $2
            AND a.is_active = true
        )
        RETURNING *`,
        [data.user_id, data.alert_id]
    );

    if (result.rows.length === 0) {
        throw Boom.notFound('La alerta no existe o ya no está activa');
    }

    return result.rows[0];
};

// Marcar como entregada (cuando el celular la recibe)
export const markNotificationDeliveredService = async (id: string, userId: string) => {
    const result = await pool.query(
        `UPDATE notifications
        SET delivered_at = CURRENT_TIMESTAMP, notified = true
        WHERE id = $1 AND user_id = $2
        RETURNING *`,
        [id, userId]
    );

    if (result.rows.length === 0) {
        throw Boom.notFound('Notification not found');
    }

    return result.rows[0];
};

// Historial del usuario, para mostrar "alertas recientes"
export const getUserNotificationHistoryService = async (userId: string) => {
    const result = await pool.query(
        `SELECT n.*, a.message
        FROM notifications n
        JOIN alerts a ON n.alert_id = a.id
        WHERE n.user_id = $1
        ORDER BY n.created_at DESC`,
        [userId]
    );

    return result.rows;
};
