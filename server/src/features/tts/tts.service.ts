import Boom from '@hapi/boom';
import { createHash } from 'node:crypto';
import {
    AZURE_SPEECH_KEY,
    AZURE_SPEECH_REGION,
    GOOGLE_TTS_API_KEY,
    TTS_PROVIDER,
    TTS_VOICE,
} from '../../config';

/**
 * Texto a voz en la nube: la misma voz natural en todos los celulares.
 *
 * Proveedores:
 *  - azure  → Azure AI Speech. Voces neuronales de Colombia
 *             (es-CO-SalomeNeural, es-CO-GonzaloNeural). Capa gratuita:
 *             0,5 millones de caracteres al mes.
 *  - google → Google Cloud Text-to-Speech (es-US-Neural2-A, etc.).
 *
 * Los audios se guardan en memoria: los mensajes de la app se repiten mucho
 * ("¡Peligro! Escalera dañada a 8 metros."), así que casi siempre se
 * responden sin volver a llamar al proveedor.
 */

type Provider = 'azure' | 'google';

const DEFAULT_VOICES: Record<Provider, string> = {
    azure: 'es-CO-SalomeNeural',
    google: 'es-US-Neural2-A',
};

const PROVIDER_TIMEOUT_MS = 8000;
const CACHE_MAX_ENTRIES = 400;
const CACHE_MAX_BYTES = 40 * 1024 * 1024;

export const TTS_MAX_TEXT_LENGTH = 400;
export const TTS_MIN_RATE = 0.5;
export const TTS_MAX_RATE = 2;

const resolveProvider = (): Provider | null => {
    if (TTS_PROVIDER === 'azure' && AZURE_SPEECH_KEY && AZURE_SPEECH_REGION) return 'azure';
    if (TTS_PROVIDER === 'google' && GOOGLE_TTS_API_KEY) return 'google';
    return null;
};

const provider = resolveProvider();
const voice = provider ? TTS_VOICE || DEFAULT_VOICES[provider] : null;

export const getTtsStatus = () => ({
    enabled: provider !== null,
    provider,
    voice,
    // Identifica la voz para que el cliente invalide su caché si cambia
    voiceId: provider ? `${provider}:${voice}` : null,
});

// --- Caché LRU en memoria -----------------------------------------------------

const cache = new Map<string, Buffer>();
let cacheBytes = 0;

const cacheGet = (key: string) => {
    const hit = cache.get(key);
    if (hit) {
        cache.delete(key);
        cache.set(key, hit); // pasa a ser el más reciente
    }
    return hit;
};

const cacheSet = (key: string, audio: Buffer) => {
    if (cache.has(key)) return;
    cache.set(key, audio);
    cacheBytes += audio.length;
    while (cache.size > CACHE_MAX_ENTRIES || cacheBytes > CACHE_MAX_BYTES) {
        const oldest = cache.keys().next().value as string | undefined;
        if (oldest === undefined) break;
        cacheBytes -= cache.get(oldest)?.length ?? 0;
        cache.delete(oldest);
    }
};

// Peticiones idénticas simultáneas comparten la misma llamada al proveedor
const inFlight = new Map<string, Promise<Buffer>>();

// --- Proveedores ---------------------------------------------------------------

const escapeXml = (text: string) =>
    text.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!);

const languageOf = (voiceName: string) => voiceName.split('-').slice(0, 2).join('-') || 'es-CO';

const synthesizeAzure = async (text: string, rate: number): Promise<Buffer> => {
    const percent = Math.round((rate - 1) * 100);
    const ssml =
        `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${languageOf(voice!)}">` +
        `<voice name="${voice}"><prosody rate="${percent >= 0 ? '+' : ''}${percent}%">${escapeXml(text)}</prosody></voice>` +
        `</speak>`;

    const response = await fetch(`https://${AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
        method: 'POST',
        headers: {
            'Ocp-Apim-Subscription-Key': AZURE_SPEECH_KEY,
            'Content-Type': 'application/ssml+xml',
            'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
            'User-Agent': 'safesteps-api',
        },
        body: ssml,
        signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
    });

    if (!response.ok) {
        throw new Error(`Azure TTS respondió ${response.status}: ${(await response.text()).slice(0, 200)}`);
    }
    return Buffer.from(await response.arrayBuffer());
};

const synthesizeGoogle = async (text: string, rate: number): Promise<Buffer> => {
    const response = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': GOOGLE_TTS_API_KEY },
        body: JSON.stringify({
            input: { text },
            voice: { languageCode: languageOf(voice!), name: voice },
            audioConfig: { audioEncoding: 'MP3', speakingRate: rate },
        }),
        signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
    });

    if (!response.ok) {
        throw new Error(`Google TTS respondió ${response.status}: ${(await response.text()).slice(0, 200)}`);
    }
    const data = (await response.json()) as { audioContent?: string };
    if (!data.audioContent) throw new Error('Google TTS no devolvió audio');
    return Buffer.from(data.audioContent, 'base64');
};

/** Devuelve el audio MP3 del texto, desde la caché si ya se generó antes. */
export const synthesizeSpeechService = async (text: string, rate: number): Promise<Buffer> => {
    if (!provider) throw Boom.serverUnavailable('La voz en la nube no está configurada');

    const key = createHash('sha256').update(`${provider}|${voice}|${rate.toFixed(2)}|${text}`).digest('hex');

    const cached = cacheGet(key);
    if (cached) return cached;

    let pending = inFlight.get(key);
    if (!pending) {
        pending = (provider === 'azure' ? synthesizeAzure(text, rate) : synthesizeGoogle(text, rate))
            .then((audio) => {
                cacheSet(key, audio);
                return audio;
            })
            .finally(() => inFlight.delete(key));
        inFlight.set(key, pending);
    }

    try {
        return await pending;
    } catch (error) {
        console.error('[tts]', error instanceof Error ? error.message : error);
        // 503: el cliente usa la voz del dispositivo como respaldo
        throw Boom.serverUnavailable('No se pudo generar la voz en este momento');
    }
};
