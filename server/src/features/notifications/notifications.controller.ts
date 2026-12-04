import type { Request, Response, NextFunction } from 'express';
import Boom from '@hapi/boom';
import {
    createNotificationService,
    markNotificationDeliveredService,
    getUserNotificationHistoryService,
} from './notifications.service';
import { getUserId } from '../../middlewares/authMiddleware';

// Crear notificación (el usuario se toma del token)
export const createNotificationController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = getUserId(req);
        const { alert_id } = req.body ?? {};

        if (!alert_id) {
            throw Boom.badRequest('Missing fields');
        }

        const notification = await createNotificationService({
            user_id: userId,
            alert_id,
        });

        res.status(201).json(notification);
    } catch (error) {
        next(error);
    }
};

// Marcar como entregada (solo notificaciones propias)
export const markNotificationDeliveredController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { id } = req.params;

        if (!id) throw Boom.badRequest('Id is required');

        const notification = await markNotificationDeliveredService(id as string, getUserId(req));

        res.json(notification);
    } catch (error) {
        next(error);
    }
};

// Historial del usuario autenticado
export const getUserNotificationHistoryController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const history = await getUserNotificationHistoryService(getUserId(req));
        res.json(history);
    } catch (error) {
        next(error);
    }
};
