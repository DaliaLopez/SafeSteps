import { Router } from 'express';
import {
    getLocationsController,
    createLocationController,
    checkLocationController,
    deleteLocationController,
} from './locations.controller';
import { requireRole } from '../../middlewares/authMiddleware';

export const locationsRouter = Router();

locationsRouter.get('/', getLocationsController);
locationsRouter.post('/check', checkLocationController);

// Solo el administrador gestiona zonas
locationsRouter.post('/', requireRole('admin'), createLocationController);
locationsRouter.delete('/:id', requireRole('admin'), deleteLocationController);
