import { Router } from 'express';
import { getTtsStatusController, synthesizeSpeechController } from './tts.controller';

export const ttsRouter = Router();

ttsRouter.get('/status', getTtsStatusController);
ttsRouter.post('/', synthesizeSpeechController);
