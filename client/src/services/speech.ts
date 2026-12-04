import {
    CLOUD_MAX_CHUNK_LENGTH,
    ensureCloudStatus,
    fetchClip,
    getCloudStatus,
    getPendingCloudStatus,
    isCloudVoiceReady,
    playClip,
    prefetchClips,
    stopClip,
    subscribeCloudStatus,
} from './cloudVoice';

/**
 * Motor de voz único de la app.
 *
 * Dos motores:
 *  - 'cloud'  (predeterminado): voz neuronal generada por el backend. Suena
 *    igual y natural en todos los celulares.
 *  - 'device': voces del propio celular (Web Speech API). Es el respaldo
 *    automático cuando no hay internet, el backend no tiene voz configurada o
 *    el audio tarda demasiado: una alerta de peligro NUNCA se queda sin decir.
 *
 * Reglas:
 *  - Las alertas de peligro interrumpen cualquier otro mensaje y no pueden
 *    ser interrumpidas por mensajes informativos (esos esperan su turno).
 *  - Si el audio de una alerta no está listo en 1,5 s, se dice con la voz del
 *    dispositivo para no avisar tarde. (El audio sigue descargándose y queda
 *    en caché para la próxima vez.)
 *  - Textos largos se dividen en frases.
 */

export type SpeechPriority = 'alert' | 'normal';
export type SpeechEngine = 'cloud' | 'device';

export interface SpeakOptions {
    priority?: SpeechPriority;
    onEnd?: () => void;
    /** Forzar un motor (p. ej. para probar una voz concreta). */
    engine?: SpeechEngine;
    /** Voz del dispositivo a usar solo en este mensaje. */
    voiceURI?: string;
}

export interface SpeechPrefs {
    engine: SpeechEngine;
    voiceURI: string | null;
    rate: number;
    volume: number; // 0..1
}

const STORAGE_KEY = 'safesteps.speech';
const SPEED_TO_RATE: Record<string, number> = { Lenta: 0.85, Normal: 1, Rápida: 1.25 };
const DEVICE_MAX_CHUNK_LENGTH = 180;
/** Tiempo máximo esperando el audio de la nube antes de usar la voz del dispositivo. */
const CLOUD_DEADLINE_MS: Record<SpeechPriority, number> = { alert: 1500, normal: 3500 };
/** Espera máxima para saber si la voz en la nube está disponible (primer mensaje). */
const STATUS_WAIT_MS = 1200;

const synth: SpeechSynthesis | null =
    typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;

const loadPrefs = (): SpeechPrefs => {
    const defaults: SpeechPrefs = { engine: 'cloud', voiceURI: null, rate: 1, volume: 1 };
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        return saved ? { ...defaults, ...JSON.parse(saved) } : defaults;
    } catch {
        return defaults;
    }
};

let prefs: SpeechPrefs = loadPrefs();
let voices: SpeechSynthesisVoice[] = [];

// Cada mensaje nuevo (o stopSpeaking) incrementa `generation`; los eventos
// tardíos de mensajes anteriores se ignoran comparando su generación.
let generation = 0;
let alertInProgress = false;
let pendingAfterAlert: { text: string; options: SpeakOptions } | null = null;

const listeners = new Set<() => void>();
// Chrome puede descartar por recolección de basura un utterance que aún habla
// (y entonces nunca dispara onend). Se guardan referencias hasta que terminen.
const liveUtterances = new Set<SpeechSynthesisUtterance>();

const notify = () => listeners.forEach((listener) => listener());

const refreshVoices = () => {
    if (!synth) return;
    voices = synth.getVoices();
    notify();
};

if (synth) {
    refreshVoices();
    synth.addEventListener?.('voiceschanged', refreshVoices);
}
subscribeCloudStatus(notify);

// --- Voces del dispositivo ------------------------------------------------------

/** Puntaje de "naturalidad" de una voz en español. */
const scoreVoice = (voice: SpeechSynthesisVoice) => {
    const name = voice.name.toLowerCase();
    const lang = voice.lang.toLowerCase().replace('_', '-');
    let score = 0;

    if (/natural|neural|online/.test(name)) score += 40;   // Edge (voces neuronales)
    if (/google/.test(name)) score += 30;                    // Chrome / Android
    if (/enhanced|premium|mejorad|siri/.test(name)) score += 25; // iOS / macOS
    if (/(paulina|m[oó]nica|marisol|jorge|dalia|salom[eé]|gonzalo)/.test(name)) score += 8;

    if (lang === 'es-co') score += 15;                       // Colombia
    else if (['es-mx', 'es-us', 'es-419'].includes(lang)) score += 12;
    else if (lang === 'es-es') score += 5;

    if (!voice.localService) score += 3;
    if (/espeak|compact|eloquence|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley/.test(name)) {
        score -= 30;                                         // voces muy robóticas o de novedad
    }
    return score;
};

export const getSpanishVoices = (): SpeechSynthesisVoice[] =>
    voices
        .filter((voice) => voice.lang.toLowerCase().startsWith('es'))
        .sort((a, b) => scoreVoice(b) - scoreVoice(a));

export const getRecommendedVoice = (): SpeechSynthesisVoice | null => getSpanishVoices()[0] ?? null;

const findVoice = (voiceURI: string | null | undefined) =>
    voiceURI ? voices.find((voice) => voice.voiceURI === voiceURI) ?? null : null;

export const getActiveVoice = (): SpeechSynthesisVoice | null => findVoice(prefs.voiceURI) ?? getRecommendedVoice();

/** Nombre amigable: "Salomé (Colombia)" en lugar de "Microsoft Salome Online (Natural) - Spanish (Colombia)". */
export const describeVoice = (voice: SpeechSynthesisVoice) => {
    const countries: Record<string, string> = {
        'es-co': 'Colombia', 'es-mx': 'México', 'es-us': 'Estados Unidos', 'es-es': 'España',
        'es-ar': 'Argentina', 'es-cl': 'Chile', 'es-pe': 'Perú', 'es-ve': 'Venezuela', 'es-419': 'Latinoamérica',
    };
    const country = countries[voice.lang.toLowerCase().replace('_', '-')] ?? voice.lang;
    const name = voice.name
        .replace(/^(Microsoft|Google|Apple)\s+/i, '')
        .replace(/\s*Online\s*\(Natural\)/i, '')
        .replace(/\s*-\s*Spanish.*$/i, '')
        .replace(/\s*\(.*?\)\s*/g, ' ')
        .trim();
    const natural = /natural|neural|enhanced|premium|mejorad/i.test(voice.name) ? ' · natural' : '';
    return `${name || voice.name} (${country})${natural}`;
};

// --- Voz en la nube --------------------------------------------------------------

/** La voz en la nube está configurada en el servidor y hay conexión. */
export const isCloudVoiceAvailable = () => isCloudVoiceReady();

export const getCloudVoiceInfo = () => getCloudStatus();

/** Motor que se usará realmente para el próximo mensaje. */
export const getEffectiveEngine = (): SpeechEngine =>
    prefs.engine === 'cloud' && isCloudVoiceReady() ? 'cloud' : 'device';

/** Precarga audios que probablemente se van a decir pronto (p. ej. alertas cercanas). */
export const prefetchSpeech = (texts: string[]) => {
    ensureCloudStatus();
    if (getEffectiveEngine() !== 'cloud') return;
    prefetchClips(texts.map(normalize).filter(Boolean), prefs.rate);
};

// --- Preferencias ------------------------------------------------------------------

export const getSpeechPrefs = () => prefs;

export const setSpeechPrefs = (partial: Partial<SpeechPrefs>) => {
    prefs = { ...prefs, ...partial };
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
        // almacenamiento no disponible (modo privado): se mantiene en memoria
    }
    notify();
};

/** Aplica volumen y velocidad guardados en la configuración de accesibilidad. */
export const applyAccessibilitySettings = (settings: { volume?: number; voice_speed?: string }) => {
    const partial: Partial<SpeechPrefs> = {};
    if (typeof settings.volume === 'number') partial.volume = Math.min(1, Math.max(0, settings.volume / 100));
    if (settings.voice_speed && SPEED_TO_RATE[settings.voice_speed]) partial.rate = SPEED_TO_RATE[settings.voice_speed];
    setSpeechPrefs(partial);
};

export const subscribeSpeech = (listener: () => void) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};

// --- Reproducción ------------------------------------------------------------------

const normalize = (text: string) => text.replace(/\s+/g, ' ').trim();

const splitIntoChunks = (text: string, maxLength: number) => {
    const sentences = normalize(text).match(/[^.!?;]+[.!?;]*/g) ?? [text];
    const chunks: string[] = [];
    let current = '';
    for (const sentence of sentences) {
        if ((current + sentence).length > maxLength && current) {
            chunks.push(current.trim());
            current = '';
        }
        current += sentence;
    }
    if (current.trim()) chunks.push(current.trim());
    // Una sola "frase" más larga que el máximo se corta por palabras
    return chunks.flatMap((chunk) => {
        if (chunk.length <= maxLength) return [chunk];
        const parts: string[] = [];
        let part = '';
        for (const word of chunk.split(' ')) {
            if ((part + ' ' + word).trim().length > maxLength && part) {
                parts.push(part.trim());
                part = '';
            }
            part += ' ' + word;
        }
        if (part.trim()) parts.push(part.trim());
        return parts;
    });
};

const wait = (ms: number) => new Promise<null>((resolve) => window.setTimeout(() => resolve(null), ms));

/** Termina un mensaje (solo si no fue reemplazado por otro). */
const finishUtterance = (gen: number, options: SpeakOptions) => {
    if (gen !== generation) return;
    const wasAlert = alertInProgress;
    alertInProgress = false;
    if (wasAlert && pendingAfterAlert) {
        const pending = pendingAfterAlert;
        pendingAfterAlert = null;
        speak(pending.text, pending.options);
    }
    options.onEnd?.();
};

const haltOutput = () => {
    synth?.cancel();
    stopClip();
};

const speakWithDevice = (text: string, options: SpeakOptions, gen: number) => {
    if (gen !== generation) return;
    if (!synth) {
        finishUtterance(gen, options);
        return;
    }

    const voice = findVoice(options.voiceURI) ?? getActiveVoice();
    const chunks = splitIntoChunks(text, DEVICE_MAX_CHUNK_LENGTH);

    // En Android a veces queda en pausa tras ir a segundo plano
    synth.resume();

    chunks.forEach((chunk, index) => {
        const utterance = new SpeechSynthesisUtterance(chunk);
        if (voice) {
            utterance.voice = voice;
            utterance.lang = voice.lang;
        } else {
            utterance.lang = 'es-CO';
        }
        utterance.rate = prefs.rate;
        utterance.volume = prefs.volume;
        utterance.pitch = 1;

        liveUtterances.add(utterance);
        const isLast = index === chunks.length - 1;
        utterance.onend = () => {
            liveUtterances.delete(utterance);
            if (isLast) finishUtterance(gen, options);
        };
        utterance.onerror = (event) => {
            liveUtterances.delete(utterance);
            // "interrupted"/"canceled" = otro mensaje lo reemplazó
            if (event.error === 'interrupted' || event.error === 'canceled') return;
            if (isLast) finishUtterance(gen, options);
        };

        synth.speak(utterance);
    });
};

const speakWithCloud = async (text: string, options: SpeakOptions, gen: number) => {
    const priority = options.priority ?? 'normal';
    const rate = prefs.rate;
    const chunks = splitIntoChunks(text, CLOUD_MAX_CHUNK_LENGTH);
    const clips = chunks.map((chunk) => fetchClip(chunk, rate));
    clips.forEach((clip) => clip.catch(() => undefined));

    const first = await Promise.race([clips[0].catch(() => null), wait(CLOUD_DEADLINE_MS[priority])]);
    if (gen !== generation) return;
    if (!first) {
        speakWithDevice(text, options, gen);
        return;
    }

    for (let i = 0; i < clips.length; i++) {
        let blob: Blob;
        try {
            blob = i === 0 ? first : await clips[i];
        } catch {
            if (gen === generation) speakWithDevice(chunks.slice(i).join(' '), options, gen);
            return;
        }
        if (gen !== generation) return;

        try {
            const result = await playClip(blob, prefs.volume);
            if (result === 'stopped' || gen !== generation) return;
        } catch {
            // Reproducción bloqueada (sin gesto previo) o audio dañado
            if (gen === generation) speakWithDevice(chunks.slice(i).join(' '), options, gen);
            return;
        }
    }
    finishUtterance(gen, options);
};

const dispatch = async (text: string, options: SpeakOptions, gen: number) => {
    const wantsCloud = (options.engine ?? prefs.engine) === 'cloud';

    if (wantsCloud && !isCloudVoiceReady()) {
        // Primer mensaje de la sesión: esperar un momento a saber si hay voz en la nube
        const pending = getPendingCloudStatus() ?? ensureCloudStatus();
        if (pending) await Promise.race([pending, wait(STATUS_WAIT_MS)]);
        if (gen !== generation) return;
    }

    if (wantsCloud && isCloudVoiceReady()) {
        speakWithCloud(text, options, gen).catch(() => speakWithDevice(text, options, gen));
    } else {
        speakWithDevice(text, options, gen);
    }
};

/**
 * Lee un texto en voz alta.
 * - priority 'alert': interrumpe lo que se esté diciendo.
 * - priority 'normal': interrumpe otros mensajes normales, pero si se está
 *   leyendo una alerta espera a que termine.
 */
export const speak = (text: string, options: SpeakOptions = {}) => {
    const clean = normalize(text);
    if (!clean) return;
    const priority = options.priority ?? 'normal';

    if (priority === 'normal' && alertInProgress) {
        pendingAfterAlert = { text: clean, options };
        return;
    }

    const gen = ++generation;
    alertInProgress = priority === 'alert';
    pendingAfterAlert = null;
    haltOutput();
    dispatch(clean, { ...options, priority }, gen);
};

export const stopSpeaking = () => {
    generation += 1;
    alertInProgress = false;
    pendingAfterAlert = null;
    haltOutput();
};

export const isSpeechSupported = () => synth !== null || getEffectiveEngine() === 'cloud';

/**
 * Lee un texto y luego ejecuta `callback`. Si el final de la voz no se
 * detecta (pasa en algunos dispositivos), el callback se ejecuta igual tras
 * un tiempo prudente para no dejar al usuario atascado.
 */
export const speakThen = (text: string, callback: () => void) => {
    let done = false;
    const run = () => {
        if (done) return;
        done = true;
        window.clearTimeout(fallback);
        callback();
    };
    const extra = getEffectiveEngine() === 'cloud' ? 2000 : 0;
    const fallback = window.setTimeout(run, Math.max(2000, text.length * 90) + extra);
    speak(text, { onEnd: run });
};
