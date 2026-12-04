import type { Request, Response, NextFunction } from 'express';
import Boom from '@hapi/boom';
import {
    getUsersService,
    getUserByIdService,
    updateUserService,
    deleteUserService,
} from './users.service';
import { supabase } from '../../config/supabase';
import { assertSelfOrAdmin, getAuthUser } from '../../middlewares/authMiddleware';

export const getUsersController = async (_req: Request, res: Response, next: NextFunction) => {
    try {
        const users = await getUsersService();
        res.json(users);
    } catch (error) {
        next(error);
    }
};

export const getUserByIdController = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = req.params.id as string;
        if (!id) throw Boom.badRequest('Id is required');
        assertSelfOrAdmin(req, id);

        const user = await getUserByIdService(id);
        res.json(user);
    } catch (error) {
        next(error);
    }
};

export const updateUserController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const id = req.params.id as string;
        const { name, email, password } = req.body ?? {};

        // Solo el propio usuario puede cambiar sus datos (o un admin).
        assertSelfOrAdmin(req, id);
        // La contraseña solo la puede cambiar su dueño.
        if (password && getAuthUser(req).id !== id) {
            throw Boom.forbidden('Solo puedes cambiar tu propia contraseña');
        }

        if (!name && !email && !password) {
            throw Boom.badRequest('No data to update');
        }

        if (password !== undefined && (typeof password !== 'string' || password.length < 6)) {
            throw Boom.badRequest('La contraseña debe tener al menos 6 caracteres');
        }

        // Actualizar en Supabase Auth
        if (password || email) {
            const updateData: { password?: string; email?: string } = {};

            if (password) updateData.password = password;
            if (email) updateData.email = email;

            const { error } = await supabase.auth.admin.updateUserById(id, updateData);

            if (error) {
                throw Boom.badRequest(error.message);
            }
        }

        // Actualizar PostgreSQL
        const updatedUser = await updateUserService({ id, name, email });

        res.json(updatedUser);
    } catch (error) {
        next(error);
    }
};

export const deleteUserController = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = req.params.id as string;
        const user = await deleteUserService(id);
        res.json(user);
    } catch (error) {
        next(error);
    }
};
