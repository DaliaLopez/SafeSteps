import { Router } from 'express';
import {
    getReportsController,
    getReportByIdController,
    getPendingReportsController,
    createReportController,
    updateReportStatusController,
    resolveReportController,
    getReportsByUserController,
    getUserReportStatsController,
} from './reports.controller';
import { requireRole } from '../../middlewares/authMiddleware';

export const reportsRouter = Router();

// Rutas fijas antes de '/:id' para que no las capture el parámetro
reportsRouter.get('/', getReportsController);
reportsRouter.get('/pending', requireRole('admin'), getPendingReportsController);
reportsRouter.get('/user/:userId/stats', getUserReportStatsController);
reportsRouter.get('/user/:userId', getReportsByUserController);
reportsRouter.get('/:id', getReportByIdController);

reportsRouter.post('/', createReportController);

reportsRouter.put('/status', requireRole('admin'), updateReportStatusController);
reportsRouter.post('/:id/resolve', requireRole('admin'), resolveReportController);
