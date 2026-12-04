import type { Request, Response, NextFunction } from 'express';
import Boom from '@hapi/boom';
import { authenticateUserService, createUserService, refreshSessionService } from './auth.service';
import { UserRole, isPublicSignupRole } from './auth.types';

export const authenticateUserController = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) throw Boom.badRequest('Email and password are required');

        const result = await authenticateUserService({ email, password });
        res.json(result);
    } catch (error) {
        next(error);
    }
};

export const refreshSessionController = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { refresh_token } = req.body ?? {};
        if (!refresh_token || typeof refresh_token !== 'string') {
            throw Boom.badRequest('refresh_token is required');
        }

        const session = await refreshSessionService(refresh_token);
        res.json({ session });
    } catch (error) {
        next(error);
    }
};

export const createUserController = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email, name, password, role } = req.body;

        if (!email || !name || !password || !role) throw Boom.badRequest('Faltan campos obligatorios');

        if (role === UserRole.ADMIN) {
            throw Boom.forbidden('No es posible registrarse como administrador');
        }
        if (!isPublicSignupRole(role)) {
            throw Boom.badRequest('Rol inválido: elige estudiante o persona con discapacidad');
        }
        if (typeof password !== 'string' || password.length < 6) {
            throw Boom.badRequest('La contraseña debe tener al menos 6 caracteres');
        }

        const user = await createUserService({
            email: String(email).trim(),
            name: String(name).trim(),
            password,
            role,
        });
        res.status(201).json(user);
    } catch (error) {
        next(error);
    }
};
