import type { Request, Response, NextFunction } from 'express';
import Boom from '@hapi/boom';
import { getUserId } from '../../middlewares/authMiddleware';
import {
    TTS_MAX_RATE,
    TTS_MAX_TEXT_LENGTH,
    TTS_MIN_RATE,
    getTtsStatus,
    synthesizeSpeechService,
} from './tts.service';

// Límite por usuario para proteger la cuota del proveedor
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 300;
const usage = new Map<string, { count: number; resetAt: number }>();

const checkRateLimit = (userId: string) => {
    const now = Date.now();
    const entry = usage.get(userId);
    if (!entry || entry.resetAt <= now) {
        usage.set(userId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
        if (usage.size > 5000) {
            for (const [id, e] of usage) if (e.resetAt <= now) usage.delete(id);
        }
        return;
    }
    entry.count += 1;
    if (entry.count > RATE_LIMIT_MAX) {
        throw Boom.tooManyRequests('Demasiadas solicitudes de voz, intenta en unos minutos');
    }
};

export const getTtsStatusController = (_req: Request, res: Response) => {
    res.json(getTtsStatus());
};

export const synthesizeSpeechController = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { text, rate } = req.body ?? {};

        if (typeof text !== 'string' || !text.trim()) throw Boom.badRequest('text es obligatorio');
        const cleanText = text.replace(/\s+/g, ' ').trim();
        if (cleanText.length > TTS_MAX_TEXT_LENGTH) {
            throw Boom.badRequest(`El texto no puede superar ${TTS_MAX_TEXT_LENGTH} caracteres`);
        }

        const numericRate = rate === undefined ? 1 : Number(rate);
        if (!Number.isFinite(numericRate) || numericRate < TTS_MIN_RATE || numericRate > TTS_MAX_RATE) {
            throw Boom.badRequest(`rate debe estar entre ${TTS_MIN_RATE} y ${TTS_MAX_RATE}`);
        }

        checkRateLimit(getUserId(req));

        const audio = await synthesizeSpeechService(cleanText, Math.round(numericRate * 100) / 100);
        res.set({
            'Content-Type': 'audio/mpeg',
            'Content-Length': String(audio.length),
            'Cache-Control': 'private, max-age=604800',
        });
        res.send(audio);
    } catch (error) {
        next(error);
    }
};
