import type { PoolClient } from 'pg';
import { pool } from '../../config/database';
import Boom from '@hapi/boom';
import type {
    CreateReportDTO,
    UpdateReportStatusDTO,
} from './reports.types';
import { ReportStatus } from './reports.types';

// Columnas que se devuelven al frontend: incluye lat/lng legibles en lugar
// del valor binario de la columna geography.
const REPORT_COLUMNS = `
    r.id,
    r.user_id,
    r.description,
    r.problem_type,
    r.danger_level,
    r.status,
    r.created_at,
    r.location_name,
    ST_Y(r.location::geometry) AS latitude,
    ST_X(r.location::geometry) AS longitude
`;

const withTransaction = async <T>(fn: (client: PoolClient) => Promise<T>): Promise<T> => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const result = await fn(client);
        await client.query('COMMIT');
        return result;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};

// Obtener reportes (opcionalmente filtrados por estado)
export const getReportsService = async (status?: ReportStatus) => {
    const result = await pool.query(
        `SELECT ${REPORT_COLUMNS}
        FROM reports r
        ${status ? 'WHERE r.status = $1' : ''}
        ORDER BY r.created_at DESC`,
        status ? [status] : []
    );
    return result.rows;
};

// Obtener un reporte específico
export const getReportByIdService = async (id: string) => {
    const result = await pool.query(
        `SELECT ${REPORT_COLUMNS} FROM reports r WHERE r.id = $1`,
        [id]
    );

    if (result.rows.length === 0) {
        throw Boom.notFound('Report not found');
    }

    return result.rows[0];
};

export const getPendingReportsService = async () => {
    const result = await pool.query(`
        SELECT ${REPORT_COLUMNS},
            u.name AS reporter_name
        FROM reports r
        JOIN users u ON r.user_id = u.id
        WHERE r.status = 'Pendiente'
        ORDER BY r.created_at ASC
    `);
    return result.rows;
};

export const createReportService = async (report: CreateReportDTO) => {
    const result = await pool.query(
        `WITH p AS (
            SELECT ST_SetSRID(ST_MakePoint($5, $6), 4326)::geography AS pt
        )
        INSERT INTO reports (
            user_id,
            description,
            problem_type,
            danger_level,
            location,
            location_name
        )
        SELECT
            $1, $2, $3, $4,
            p.pt,
            COALESCE(
                NULLIF(TRIM($7), ''),          -- lo que escribió el estudiante
                (
                    SELECT name FROM locations
                    WHERE is_deleted = false
                    AND ST_Intersects(boundary, p.pt)
                    ORDER BY ST_Area(boundary) ASC
                    LIMIT 1
                ),                             -- o la zona que contiene el punto
                'Ubicación externa'
            )
        FROM p
        RETURNING id`,
        [
            report.user_id,
            report.description,
            report.problem_type,
            report.danger_level,
            report.longitude, // $5
            report.latitude,  // $6
            report.location_name ?? null, // $7
        ]
    );

    return getReportByIdService(result.rows[0].id);
};

/**
 * Convierte un reporte aprobado en una alerta activa en el mapa.
 * La alerta queda enlazada al reporte (report_id) para poder apagarla
 * cuando el reporte se resuelva o se rechace.
 */
const promoteReportToAlert = async (client: PoolClient, reportId: string) => {
    const result = await client.query(
        `
        INSERT INTO alerts (location_id, message, latitude, longitude, report_id)
        SELECT
            COALESCE(
                -- 1) la zona más específica que contiene el punto
                (
                    SELECT l.id FROM locations l
                    WHERE l.is_deleted = false
                    AND ST_Intersects(l.boundary, r.location)
                    ORDER BY ST_Area(l.boundary) ASC
                    LIMIT 1
                ),
                -- 2) o la zona activa más cercana. La alerta no depende de la
                --    zona (usa sus propias coordenadas); esto solo mantiene
                --    compatibilidad si alerts.location_id sigue siendo NOT NULL
                --    (migración 001 sin aplicar). Si no hay zonas queda NULL.
                (
                    SELECT l.id FROM locations l
                    WHERE l.is_deleted = false
                    ORDER BY ST_Distance(l.boundary, r.location) ASC
                    LIMIT 1
                )
            ),
            r.description,
            ST_Y(r.location::geometry),
            ST_X(r.location::geometry),
            r.id
        FROM reports r
        WHERE r.id = $1
        AND NOT EXISTS (
            SELECT 1 FROM alerts a WHERE a.report_id = r.id AND a.is_active = true
        )
        RETURNING *
        `,
        [reportId]
    );

    return result.rows[0] ?? null;
};

const deactivateAlertsForReport = async (client: PoolClient, reportId: string) => {
    await client.query(
        `UPDATE alerts SET is_active = false WHERE report_id = $1 AND is_active = true`,
        [reportId]
    );
};

// Cambiar estado del reporte (admin) y sincronizar su alerta
export const updateReportStatusService = async (data: UpdateReportStatusDTO) =>
    withTransaction(async (client) => {
        const result = await client.query(
            `UPDATE reports SET status = $1 WHERE id = $2 RETURNING id`,
            [data.status, data.id]
        );

        if (result.rows.length === 0) {
            throw Boom.notFound('Report not found');
        }

        if (data.status === ReportStatus.APPROVED) {
            await promoteReportToAlert(client, data.id);
        } else {
            // Rechazado, Resuelto o devuelto a Pendiente: la alerta deja de mostrarse
            await deactivateAlertsForReport(client, data.id);
        }

        const report = await client.query(
            `SELECT ${REPORT_COLUMNS} FROM reports r WHERE r.id = $1`,
            [data.id]
        );
        return report.rows[0];
    });

// El problema ya no existe: se marca resuelto y se apaga la alerta
export const resolveReportService = async (reportId: string) =>
    withTransaction(async (client) => {
        const result = await client.query(
            `UPDATE reports SET status = $1 WHERE id = $2 RETURNING id`,
            [ReportStatus.RESOLVED, reportId]
        );

        if (result.rows.length === 0) {
            throw Boom.notFound('Report not found');
        }

        await deactivateAlertsForReport(client, reportId);

        return { message: 'Reporte resuelto y alerta desactivada' };
    });

export const getReportsByUserService = async (userId: string) => {
    const result = await pool.query(
        `SELECT ${REPORT_COLUMNS}
        FROM reports r
        WHERE r.user_id = $1
        ORDER BY r.created_at DESC`,
        [userId]
    );
    return result.rows;
};

export const getUserReportStatsService = async (userId: string) => {
    const result = await pool.query(
        `SELECT
            COUNT(*) FILTER (WHERE status = 'Aprobado') AS aprobados,
            COUNT(*) FILTER (WHERE status = 'Pendiente') AS pendientes,
            COUNT(*) FILTER (WHERE status = 'Rechazado') AS rechazados,
            COUNT(*) FILTER (WHERE status = 'Resuelto') AS resueltos
        FROM reports
        WHERE user_id = $1`,
        [userId]
    );

    const stats = result.rows[0];
    return {
        aprobados: Number(stats.aprobados),
        pendientes: Number(stats.pendientes),
        rechazados: Number(stats.rechazados),
        resueltos: Number(stats.resueltos),
    };
};
