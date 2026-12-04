import { Router } from 'express';
import {
    authenticateUserController,
    createUserController,
    refreshSessionController,
} from './auth.controller';

export const authRouter = Router();

authRouter.post('/login', authenticateUserController);
authRouter.post('/register', createUserController);
authRouter.post('/refresh', refreshSessionController);
