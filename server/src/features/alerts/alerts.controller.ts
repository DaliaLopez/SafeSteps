import type { Request, Response, NextFunction } from 'express';
import Boom from '@hapi/boom';
import {
    createAlertService,
    getAlertByLocationService,
    getAlertsForAccessibilityService,
    deactivateAlertService,
} from './alerts.service';

// Crear alerta manual (SOLO ADMIN)
export const createAlertController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { location_id, message, latitude, longitude } = req.body ?? {};

        if (typeof message !== 'string' || !message.trim()) {
            throw Boom.badRequest('El mensaje es obligatorio');
        }

        const lat = latitude === undefined ? undefined : Number(latitude);
        const lng = longitude === undefined ? undefined : Number(longitude);
        if ((lat !== undefined && !Number.isFinite(lat)) || (lng !== undefined && !Number.isFinite(lng))) {
            throw Boom.badRequest('Coordenadas inválidas');
        }
        if (!location_id && (lat === undefined || lng === undefined)) {
            throw Boom.badRequest('Indica una zona (location_id) o coordenadas (latitude, longitude)');
        }

        const alert = await createAlertService({
            location_id,
            message: message.trim(),
            latitude: lat,
            longitude: lng,
        });

        res.status(201).json(alert);
    } catch (error) {
        next(error);
    }
};

// Obtener la alerta activa más reciente de una zona
export const getAlertByLocationController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { location_id } = req.params;

        if (!location_id) throw Boom.badRequest('Location id is required');

        const alert = await getAlertByLocationService(location_id as string);

        res.json(alert);
    } catch (error) {
        next(error);
    }
};

// Lista general de alertas activas
export const getAlertsForAccessibilityController = async (
    _req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const alerts = await getAlertsForAccessibilityService();
        res.json(alerts);
    } catch (error) {
        next(error);
    }
};

// Desactivar una alerta concreta
export const deactivateAlertController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { id } = req.params;

        if (!id) throw Boom.badRequest('Alert id is required');

        const result = await deactivateAlertService(id as string);

        res.json(result);
    } catch (error) {
        next(error);
    }
};
