import type {
    Request,
    Response,
    NextFunction
} from 'express';
import Boom from '@hapi/boom';

import {
    getAccessibilitySettingsService,
    updateAccessibilitySettingsService
} from './accessibility-settings.service';
import { assertSelfOrAdmin } from '../../middlewares/authMiddleware';

const VOICE_SPEEDS = ['Lenta', 'Normal', 'Rápida'];
const VIBRATION_INTENSITIES = ['Suave', 'Media', 'Fuerte'];
const ALERT_TYPES = ['Solo riesgo', 'Todas'];
const ALERT_DISTANCE_REGEX = /^\d{1,3} metros$/;

// Obtener configuración
export const getAccessibilitySettingsController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.params.userId as string;
        assertSelfOrAdmin(req, userId);

        const settings = await getAccessibilitySettingsService(userId);

        res.json(settings);
    } catch (error) {
        next(error);
    }
};

// Actualizar configuración (solo los campos conocidos y con valores válidos)
export const updateAccessibilitySettingsController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.params.userId as string;
        assertSelfOrAdmin(req, userId);

        const {
            volume,
            voice_speed,
            auto_repeat,
            vibration_active,
            vibration_intensity,
            alert_distance,
            alert_type,
        } = req.body ?? {};

        if (volume !== undefined && (!Number.isInteger(volume) || volume < 0 || volume > 100)) {
            throw Boom.badRequest('volume debe ser un entero entre 0 y 100');
        }
        if (voice_speed !== undefined && !VOICE_SPEEDS.includes(voice_speed)) {
            throw Boom.badRequest('voice_speed inválido');
        }
        if (auto_repeat !== undefined && typeof auto_repeat !== 'boolean') {
            throw Boom.badRequest('auto_repeat debe ser booleano');
        }
        if (vibration_active !== undefined && typeof vibration_active !== 'boolean') {
            throw Boom.badRequest('vibration_active debe ser booleano');
        }
        if (vibration_intensity !== undefined && !VIBRATION_INTENSITIES.includes(vibration_intensity)) {
            throw Boom.badRequest('vibration_intensity inválido');
        }
        if (alert_distance !== undefined && !ALERT_DISTANCE_REGEX.test(alert_distance)) {
            throw Boom.badRequest('alert_distance inválido');
        }
        if (alert_type !== undefined && !ALERT_TYPES.includes(alert_type)) {
            throw Boom.badRequest('alert_type inválido');
        }

        const updated = await updateAccessibilitySettingsService({
            user_id: userId,
            volume,
            voice_speed,
            auto_repeat,
            vibration_active,
            vibration_intensity,
            alert_distance,
            alert_type,
        });

        res.json(updated);
    } catch (error) {
        next(error);
    }
};
