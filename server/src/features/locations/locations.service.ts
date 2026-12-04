import { pool } from '../../config/database';
import Boom from '@hapi/boom';
import type { CreateLocationDTO, CheckLocationDTO } from './locations.types';

const LOCATION_COLUMNS = `
    id,
    name,
    type,
    description,
    ST_AsGeoJSON(boundary::geometry) AS boundary,
    ST_Y(ST_Centroid(boundary::geometry)) AS latitude,
    ST_X(ST_Centroid(boundary::geometry)) AS longitude
`;

export const getLocationsService = async () => {
    const result = await pool.query(
        `SELECT ${LOCATION_COLUMNS}
        FROM locations
        WHERE is_deleted = false
        ORDER BY name ASC`
    );

    return result.rows;
};

/**
 * Crea una zona a partir de un polígono en formato WKT:
 *   POLYGON((lng lat, lng lat, ..., lng lat))
 * (el primer y el último punto deben coincidir).
 */
export const createLocationService = async (location: CreateLocationDTO) => {
    // 1. Validar el polígono antes de insertarlo para devolver un mensaje claro.
    let validation;
    try {
        validation = await pool.query<{
            valid: boolean;
            reason: string;
            geom_type: string;
            area: number;
        }>(
            `SELECT
                ST_IsValid(g) AS valid,
                ST_IsValidReason(g) AS reason,
                GeometryType(g) AS geom_type,
                ST_Area(g::geography) AS area
            FROM (SELECT ST_GeomFromText($1, 4326) AS g) AS t`,
            [location.boundary]
        );
    } catch {
        throw Boom.badRequest('El formato del polígono es inválido');
    }

    const check = validation.rows[0];
    if (check.geom_type !== 'POLYGON') {
        throw Boom.badRequest('La zona debe ser un polígono');
    }
    if (!check.valid) {
        throw Boom.badRequest(
            'El polígono es inválido (los bordes se cruzan entre sí). Dibuja los puntos en orden alrededor de la zona.'
        );
    }
    if (check.area < 1) {
        throw Boom.badRequest('La zona dibujada es demasiado pequeña');
    }

    // 2. Insertar. Se guarda también el centroide para consultas rápidas.
    const result = await pool.query(
        `WITH g AS (SELECT ST_GeomFromText($2, 4326) AS geom)
        INSERT INTO locations (name, boundary, type, description, latitude, longitude)
        SELECT
            $1,
            geom::geography,
            $3,
            $4,
            ST_Y(ST_Centroid(geom)),
            ST_X(ST_Centroid(geom))
        FROM g
        RETURNING ${LOCATION_COLUMNS}`,
        [
            location.name,
            location.boundary,
            location.type,
            location.description || null,
        ]
    );

    return result.rows[0];
};

/**
 * Devuelve la zona en la que está el punto. Si hay varias que se solapan
 * (p. ej. una rampa dentro de un edificio) devuelve la más específica
 * (la de menor área).
 */
export const checkIfUserIsInsideService = async (coords: CheckLocationDTO) => {
    const result = await pool.query(
        `SELECT id, name, description, type
        FROM locations
        WHERE is_deleted = false
        AND ST_Intersects(
            boundary,
            ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
        )
        ORDER BY ST_Area(boundary) ASC
        LIMIT 1`,
        [coords.longitude, coords.latitude]
    );

    return result.rows[0] ?? null;
};

export const deleteLocationService = async (id: string) => {
    const result = await pool.query(
        `UPDATE locations
        SET is_deleted = true
        WHERE id = $1 AND is_deleted = false
        RETURNING id, name, type, description`,
        [id]
    );

    if (result.rows.length === 0) {
        throw Boom.notFound('La zona no existe o ya fue eliminada');
    }

    return result.rows[0];
};
