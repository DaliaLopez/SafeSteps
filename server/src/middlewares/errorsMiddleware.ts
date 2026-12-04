import type { Request, Response, NextFunction } from 'express';
import Boom from '@hapi/boom';
import { NODE_ENV } from '../config';

type ErrorWithStatus = Error & { status?: number; statusCode?: number };

export const errorsMiddleware = (
  error: ErrorWithStatus,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  // Errores de Express/body-parser (JSON mal formado, payload muy grande...)
  // traen su propio status; se respeta en lugar de convertirlos en 500.
  const status = error.status ?? error.statusCode;
  const boomError = Boom.isBoom(error)
    ? error
    : Boom.boomify(error, { statusCode: status && status >= 400 ? status : 500 });

  const statusCode = boomError.output.statusCode;

  if (statusCode >= 500) {
    console.error(error);
  }

  // En producción no se exponen detalles internos (consultas SQL, hosts, etc.).
  const message =
    statusCode >= 500 && NODE_ENV === 'production'
      ? 'Error interno del servidor'
      : boomError.message;

  return res.status(statusCode).json({
    ...boomError.output.payload,
    message,
  });
};
