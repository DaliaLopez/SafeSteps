import type { Request, Response, NextFunction } from 'express';
import Boom from '@hapi/boom';
import { supabase } from '../config/supabase';
import { pool } from '../config/database';

export type AppRole = 'admin' | 'student' | 'accessibility';

export interface AuthContextUser {
    id: string;
    email?: string;
    role: AppRole;
}

type RequestWithUser = Request & { user?: AuthContextUser };

export const getAuthUser = (req: Request): AuthContextUser => {
    const user = (req as RequestWithUser).user;
    if (!user) {
        throw Boom.unauthorized('Usuario no autenticado');
    }
    return user;
};

export const getUserId = (req: Request): string => getAuthUser(req).id;

/** Lanza 403 si el usuario autenticado no es el dueño del recurso ni admin. */
export const assertSelfOrAdmin = (req: Request, ownerId: string | undefined) => {
    const user = getAuthUser(req);
    if (user.role !== 'admin' && user.id !== ownerId) {
        throw Boom.forbidden('No tienes permiso para acceder a este recurso');
    }
};

export const authMiddleware = async (
    req: Request,
    _res: Response,
    next: NextFunction
) => {
    try {
        const header = req.headers.authorization;
        if (!header) {
            throw Boom.unauthorized('Falta el encabezado Authorization');
        }

        const [scheme, token] = header.split(' ');
        if (scheme !== 'Bearer' || !token) {
            throw Boom.unauthorized('Token inválido');
        }

        const { data, error } = await supabase.auth.getUser(token);
        if (error || !data.user) {
            throw Boom.unauthorized(error?.message ?? 'Token inválido');
        }

        // El rol vive en la tabla users (no en Supabase Auth).
        const result = await pool.query<{ role: AppRole }>(
            `SELECT role FROM users WHERE id = $1`,
            [data.user.id]
        );
        if (result.rows.length === 0) {
            throw Boom.unauthorized('Usuario no registrado en la base de datos');
        }

        (req as RequestWithUser).user = {
            id: data.user.id,
            email: data.user.email,
            role: result.rows[0].role,
        };

        next();
    } catch (error) {
        next(error);
    }
};

export const requireRole =
    (...roles: AppRole[]) =>
    (req: Request, _res: Response, next: NextFunction) => {
        try {
            const user = getAuthUser(req);
            if (!roles.includes(user.role)) {
                throw Boom.forbidden('No tienes permiso para realizar esta acción');
            }
            next();
        } catch (error) {
            next(error);
        }
    };
