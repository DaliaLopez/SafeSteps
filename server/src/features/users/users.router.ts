import { Router } from 'express';
import {
    getUsersController,
    getUserByIdController,
    updateUserController,
    deleteUserController,
} from './users.controller';
import { requireRole } from '../../middlewares/authMiddleware';

export const usersRouter = Router();

usersRouter.get('/', requireRole('admin'), getUsersController);
usersRouter.get('/:id', getUserByIdController);

usersRouter.put('/:id', updateUserController);

usersRouter.delete('/:id', requireRole('admin'), deleteUserController);
