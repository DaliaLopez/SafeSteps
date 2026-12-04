import type { Request, Response, NextFunction } from 'express';
import Boom from '@hapi/boom';
import {
    getLocationsService,
    createLocationService,
    checkIfUserIsInsideService,
    deleteLocationService,
} from './locations.service';
import { LocationType } from './locations.types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const getLocationsController = async (
    _req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const locations = await getLocationsService();
        res.json(locations);
    } catch (error) {
        next(error);
    }
};

export const createLocationController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { name, boundary, type, description } = req.body ?? {};

        if (typeof name !== 'string' || !name.trim()) {
            throw Boom.badRequest('El nombre de la zona es obligatorio');
        }

        if (typeof boundary !== 'string' || !/^\s*POLYGON\s*\(\(/i.test(boundary)) {
            throw Boom.badRequest('El polígono debe enviarse en formato WKT: POLYGON((lng lat, ...))');
        }

        if (!Object.values(LocationType).includes(type)) {
            throw Boom.badRequest('Tipo de zona inválido');
        }

        const location = await createLocationService({
            name: name.trim(),
            boundary,
            type,
            description: typeof description === 'string' ? description.trim() : undefined,
        });

        res.status(201).json(location);
    } catch (error) {
        next(error);
    }
};

export const checkLocationController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const latitude = Number(req.body?.latitude);
        const longitude = Number(req.body?.longitude);

        if (
            !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
            Math.abs(latitude) > 90 || Math.abs(longitude) > 180
        ) {
            throw Boom.badRequest('latitude y longitude válidas son obligatorias');
        }

        const result = await checkIfUserIsInsideService({ latitude, longitude });

        res.json(result);
    } catch (error) {
        next(error);
    }
};

export const deleteLocationController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const id = String(req.params.id ?? '');

        if (!UUID_REGEX.test(id)) throw Boom.badRequest('Id inválido');

        const location = await deleteLocationService(id);
        res.json(location);
    } catch (error) {
        next(error);
    }
};
