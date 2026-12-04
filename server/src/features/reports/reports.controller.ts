import type { Request, Response, NextFunction } from 'express';
import Boom from '@hapi/boom';
import {
    getReportsService,
    getReportByIdService,
    getPendingReportsService,
    createReportService,
    updateReportStatusService,
    resolveReportService,
    getReportsByUserService,
    getUserReportStatsService,
} from './reports.service';

import {
    ProblemType,
    DangerLevel,
    ReportStatus,
} from './reports.types';
import { assertSelfOrAdmin, getAuthUser, getUserId } from '../../middlewares/authMiddleware';

const isEnumValue = <T extends Record<string, string>>(enumObj: T, value: unknown): value is T[keyof T] =>
    typeof value === 'string' && (Object.values(enumObj) as string[]).includes(value);

// Obtener reportes (opcional ?status=Aprobado)
export const getReportsController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { status } = req.query;

        if (status !== undefined && !isEnumValue(ReportStatus, status)) {
            throw Boom.badRequest('Invalid status');
        }

        // Solo el admin ve reportes pendientes, rechazados o resueltos de otros;
        // los demás usuarios solo ven los aprobados (los que están en el mapa).
        const isAdmin = getAuthUser(req).role === 'admin';
        const effectiveStatus = isAdmin ? (status as ReportStatus | undefined) : ReportStatus.APPROVED;

        const reports = await getReportsService(effectiveStatus);
        res.json(reports);
    } catch (error) {
        next(error);
    }
};

// Obtener un reporte por su id
export const getReportByIdController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { id } = req.params;

        if (!id) throw Boom.badRequest('Id is required');

        const report = await getReportByIdService(id as string);
        res.json(report);
    } catch (error) {
        next(error);
    }
};

// Reportes pendientes (para admin)
export const getPendingReportsController = async (
    _req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const reports = await getPendingReportsService();
        res.json(reports);
    } catch (error) {
        next(error);
    }
};

// Crear reporte (el autor se toma del token, no del body)
export const createReportController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const {
            description,
            problem_type,
            danger_level,
            latitude,
            longitude,
            location_name,
        } = req.body ?? {};

        if (typeof description !== 'string' || !description.trim()) {
            throw Boom.badRequest('La descripción es obligatoria');
        }
        if (!isEnumValue(ProblemType, problem_type)) {
            throw Boom.badRequest('Tipo de problema inválido');
        }
        if (!isEnumValue(DangerLevel, danger_level)) {
            throw Boom.badRequest('Nivel de peligro inválido');
        }

        const lat = Number(latitude);
        const lng = Number(longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
            throw Boom.badRequest('Ubicación inválida');
        }

        const report = await createReportService({
            user_id: getUserId(req),
            description: description.trim(),
            problem_type,
            danger_level,
            latitude: lat,
            longitude: lng,
            location_name: typeof location_name === 'string' ? location_name : undefined,
        });

        res.status(201).json(report);
    } catch (error) {
        next(error);
    }
};

// Cambiar estado (admin). Aprobar crea la alerta; rechazar/resolver la apaga.
export const updateReportStatusController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { id, status } = req.body ?? {};

        if (!id || !status) {
            throw Boom.badRequest('Missing data');
        }

        if (!isEnumValue(ReportStatus, status)) {
            throw Boom.badRequest('Invalid status');
        }

        const report = await updateReportStatusService({ id, status });
        res.json(report);
    } catch (error) {
        next(error);
    }
};

// Resolver reporte (apaga alerta)
export const resolveReportController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { id } = req.params;

        if (!id) throw Boom.badRequest('Id is required');

        const result = await resolveReportService(id as string);

        res.json(result);
    } catch (error) {
        next(error);
    }
};

export const getReportsByUserController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.params.userId as string;
        if (!userId) throw Boom.badRequest('User ID is required');
        assertSelfOrAdmin(req, userId);

        const reports = await getReportsByUserService(userId);
        res.json(reports);
    } catch (error) {
        next(error);
    }
};

export const getUserReportStatsController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = req.params.userId as string;
        if (!userId) throw Boom.badRequest('User ID is required');
        assertSelfOrAdmin(req, userId);

        const stats = await getUserReportStatsService(userId);
        res.json(stats);
    } catch (error) {
        next(error);
    }
};
