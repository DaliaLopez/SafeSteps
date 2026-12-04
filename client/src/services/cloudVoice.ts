import api from './api';
import { getAccessToken } from './session';

/**
 * Voz en la nube: el backend genera el audio con una voz neuronal (Azure o
 * Google), así suena igual y natural en todos los celulares.
 *
 * - Los audios se guardan en memoria y en Cache Storage del navegador: los
 *   mensajes se repiten mucho y después se reproducen al instante, incluso
 *   con mala conexión.
 * - Se reproduce con un único <audio> que se "desbloquea" con el primer toque
 *   del usuario (requisito de iPhone para reproducir audio sin gesto).
 * - Si algo falla, speech.ts usa la voz del dispositivo como respaldo.
 */

export interface CloudVoiceStatus {
    enabled: boolean;
    provider: string | null;
    voice: string | null;
    voiceId: string | null;
}

const STATUS_RETRY_MS = 60_000;
const MEMORY_CACHE_MAX = 150;
const PERSISTENT_CACHE_NAME = 'safesteps-tts-v1';
const PERSISTENT_CACHE_MAX = 600;
const PREFETCH_CONCURRENCY = 3;
/** Texto máximo por petición (el servidor acepta hasta 400). */
export const CLOUD_MAX_CHUNK_LENGTH = 300;

let status: CloudVoiceStatus | null = null;
let statusCheckedAt = 0;
let statusPromise: Promise<CloudVoiceStatus | null> | null = null;
const statusListeners = new Set<() => void>();

export const subscribeCloudStatus = (listener: () => void) => {
    statusListeners.add(listener);
    return () => {
        statusListeners.delete(listener);
    };
};

export const getCloudStatus = () => status;

/** Pregunta al backend si la voz en la nube está configurada. */
export const refreshCloudStatus = (): Promise<CloudVoiceStatus | null> => {
    if (!getAccessToken()) return Promise.resolve(status);
    if (statusPromise) return statusPromise;

    statusCheckedAt = Date.now();
    statusPromise = api
        .get<CloudVoiceStatus>('/tts/status', { timeout: 8000 })
        .then(({ data }) => {
            status = data;
            return status;
        })
        .catch(() => status)
        .finally(() => {
            statusPromise = null;
            statusListeners.forEach((listener) => listener());
        });
    return statusPromise;
};

/** Pide el estado si aún no se conoce (con reintentos espaciados). */
export const ensureCloudStatus = () => {
    if (status || statusPromise) return statusPromise;
    if (Date.now() - statusCheckedAt < STATUS_RETRY_MS) return null;
    return refreshCloudStatus();
};

export const getPendingCloudStatus = () => statusPromise;

export const isCloudVoiceReady = () =>
    !!status?.enabled && !!getAccessToken() && (typeof navigator === 'undefined' || navigator.onLine !== false);

// --- Caché de audios ------------------------------------------------------------

const memoryCache = new Map<string, Blob>();
const inFlight = new Map<string, Promise<Blob>>();
let persistentPruned = false;

const clipKey = (text: string, rate: number) => `${status?.voiceId ?? 'none'}|${rate.toFixed(2)}|${text}`;
const clipUrl = (key: string) => `https://tts.safesteps.local/${encodeURIComponent(key)}`;
const hasCacheStorage = () => typeof caches !== 'undefined';

const rememberClip = (key: string, blob: Blob) => {
    memoryCache.delete(key);
    memoryCache.set(key, blob);
    while (memoryCache.size > MEMORY_CACHE_MAX) {
        const oldest = memoryCache.keys().next().value as string | undefined;
        if (oldest === undefined) break;
        memoryCache.delete(oldest);
    }
};

const prunePersistentCache = async (cache: Cache) => {
    if (persistentPruned) return;
    persistentPruned = true;
    const keys = await cache.keys();
    if (keys.length <= PERSISTENT_CACHE_MAX) return;
    await Promise.all(keys.slice(0, keys.length - PERSISTENT_CACHE_MAX / 2).map((request) => cache.delete(request)));
};

export const hasCachedClip = (text: string, rate: number) => memoryCache.has(clipKey(text, rate));

/** Devuelve el MP3 del texto: memoria → Cache Storage → backend. */
export const fetchClip = (text: string, rate: number): Promise<Blob> => {
    const key = clipKey(text, rate);
    const cached = memoryCache.get(key);
    if (cached) {
        rememberClip(key, cached);
        return Promise.resolve(cached);
    }

    const pending = inFlight.get(key);
    if (pending) return pending;

    const request = (async () => {
        if (hasCacheStorage()) {
            try {
                const cache = await caches.open(PERSISTENT_CACHE_NAME);
                const hit = await cache.match(clipUrl(key));
                if (hit) {
                    const blob = await hit.blob();
                    rememberClip(key, blob);
                    return blob;
                }
            } catch {
                // Cache Storage no disponible (modo privado): se sigue sin ella
            }
        }

        const { data } = await api.post<Blob>('/tts', { text, rate }, { responseType: 'blob', timeout: 12000 });
        const blob = data.type === 'audio/mpeg' ? data : new Blob([data], { type: 'audio/mpeg' });
        rememberClip(key, blob);

        if (hasCacheStorage()) {
            caches
                .open(PERSISTENT_CACHE_NAME)
                .then(async (cache) => {
                    await cache.put(clipUrl(key), new Response(blob, { headers: { 'Content-Type': 'audio/mpeg' } }));
                    await prunePersistentCache(cache);
                })
                .catch(() => undefined);
        }
        return blob;
    })().finally(() => inFlight.delete(key));

    inFlight.set(key, request);
    return request;
};

// --- Precarga ------------------------------------------------------------------

const prefetchQueue: { text: string; rate: number }[] = [];
const queuedKeys = new Set<string>();
let activePrefetches = 0;

const pumpPrefetch = () => {
    while (activePrefetches < PREFETCH_CONCURRENCY && prefetchQueue.length) {
        const job = prefetchQueue.shift()!;
        activePrefetches += 1;
        fetchClip(job.text, job.rate)
            .catch(() => undefined)
            .finally(() => {
                activePrefetches -= 1;
                queuedKeys.delete(clipKey(job.text, job.rate));
                pumpPrefetch();
            });
    }
};

/** Genera por adelantado audios que probablemente se van a necesitar. */
export const prefetchClips = (texts: string[], rate: number) => {
    if (!isCloudVoiceReady()) return;
    for (const text of texts) {
        const key = clipKey(text, rate);
        if (memoryCache.has(key) || queuedKeys.has(key) || inFlight.has(key)) continue;
        queuedKeys.add(key);
        prefetchQueue.push({ text, rate });
    }
    pumpPrefetch();
};

// --- Reproducción ---------------------------------------------------------------

const SILENT_WAV =
    'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';

let audio: HTMLAudioElement | null = null;
let currentUrl: string | null = null;
let stopCurrentClip: (() => void) | null = null;
let unlocked = false;

const getAudio = () => {
    if (!audio && typeof Audio !== 'undefined') {
        audio = new Audio();
        audio.preload = 'auto';
    }
    return audio;
};

const unlockAudio = () => {
    if (unlocked) return;
    const element = getAudio();
    if (!element) return;
    if (!element.paused) {
        unlocked = true;
        return;
    }
    element.src = SILENT_WAV;
    element
        .play()
        .then(() => {
            unlocked = true;
            UNLOCK_EVENTS.forEach((type) => window.removeEventListener(type, unlockAudio, true));
        })
        .catch(() => undefined);
};

const UNLOCK_EVENTS = ['pointerdown', 'touchend', 'keydown'] as const;

if (typeof window !== 'undefined') {
    UNLOCK_EVENTS.forEach((type) => window.addEventListener(type, unlockAudio, { capture: true, passive: true }));
    // Safari 17+: que el audio suene aunque el iPhone esté en modo silencio
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) {
        try {
            session.type = 'playback';
        } catch {
            // no soportado
        }
    }
}

/** Reproduce un clip. Resuelve 'ended' al terminar o 'stopped' si se interrumpe. */
export const playClip = (blob: Blob, volume: number): Promise<'ended' | 'stopped'> =>
    new Promise((resolve, reject) => {
        const element = getAudio();
        if (!element) {
            reject(new Error('Audio no disponible'));
            return;
        }

        stopCurrentClip?.();
        if (currentUrl) URL.revokeObjectURL(currentUrl);
        currentUrl = URL.createObjectURL(blob);

        const cleanup = () => {
            element.onended = null;
            element.onerror = null;
            if (stopCurrentClip === stop) stopCurrentClip = null;
        };
        const stop = () => {
            cleanup();
            resolve('stopped');
        };

        stopCurrentClip = stop;
        element.onended = () => {
            cleanup();
            resolve('ended');
        };
        element.onerror = () => {
            cleanup();
            reject(new Error('No se pudo reproducir el audio'));
        };
        element.src = currentUrl;
        element.volume = Math.min(1, Math.max(0, volume));
        element.play().catch((error) => {
            cleanup();
            reject(error);
        });
    });

export const stopClip = () => {
    audio?.pause();
    stopCurrentClip?.();
    stopCurrentClip = null;
};
