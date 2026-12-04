import { Router } from 'express';
import {
    createAlertController,
    getAlertByLocationController,
    getAlertsForAccessibilityController,
    deactivateAlertController,
} from './alerts.controller';
import { requireRole } from '../../middlewares/authMiddleware';

export const alertsRouter = Router();

alertsRouter.get('/accessibility', getAlertsForAccessibilityController);
alertsRouter.get('/location/:location_id', getAlertByLocationController);

alertsRouter.post('/', requireRole('admin'), createAlertController);
alertsRouter.patch('/:id/deactivate', requireRole('admin'), deactivateAlertController);
