import { useEffect, useState } from 'react';
import { Check, Cloud, Play, Smartphone } from 'lucide-react';
import {
    describeVoice,
    getActiveVoice,
    getCloudVoiceInfo,
    getEffectiveEngine,
    getRecommendedVoice,
    getSpanishVoices,
    getSpeechPrefs,
    isCloudVoiceAvailable,
    setSpeechPrefs,
    speak,
    subscribeSpeech,
} from '../../../services/speech';
import { cn } from '../../../utils/cn';

const SAMPLE_TEXT = '¡Peligro! Escalera dañada a 8 metros.';

const CLOUD_VOICE_NAMES: Record<string, string> = {
    'es-CO-SalomeNeural': 'Salomé (Colombia)',
    'es-CO-GonzaloNeural': 'Gonzalo (Colombia)',
};

interface VoiceRowProps {
    selected: boolean;
    title: string;
    subtitle?: string;
    badge?: string;
    icon: React.ReactNode;
    onSelect: () => void;
    onPreview: () => void;
    disabled?: boolean;
}

const VoiceRow = ({ selected, title, subtitle, badge, icon, onSelect, onPreview, disabled }: VoiceRowProps) => (
    <div
        className={cn(
            'flex items-center gap-3 rounded-2xl border-2 px-3 py-3 transition-all duration-200',
            selected ? 'border-brand-500 bg-brand-500 text-white shadow-brand' : 'border-transparent bg-slate-50 text-ink',
            disabled && 'opacity-50'
        )}
    >
        <button
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={onSelect}
            className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
            <span
                className={cn('grid size-10 shrink-0 place-items-center rounded-xl', selected ? 'bg-white/20' : 'bg-white text-brand-500 shadow-soft')}
                aria-hidden="true"
            >
                {selected ? <Check size={18} strokeWidth={3} className="animate-pop" /> : icon}
            </span>
            <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    {title}
                    {badge && (
                        <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide', selected ? 'bg-white/20' : 'bg-brand-100 text-brand-600')}>
                            {badge}
                        </span>
                    )}
                </span>
                {subtitle && <span className={cn('block text-xs', selected ? 'text-blue-100' : 'text-muted')}>{subtitle}</span>}
            </span>
        </button>
        <button
            type="button"
            onClick={onPreview}
            disabled={disabled}
            aria-label={`Probar la voz ${title}`}
            className={cn(
                'grid size-10 shrink-0 place-items-center rounded-xl transition-transform hover:scale-105 active:scale-95',
                selected ? 'bg-white/20' : 'bg-white text-brand-500 shadow-soft'
            )}
        >
            <Play size={16} fill="currentColor" aria-hidden="true" />
        </button>
    </div>
);

/** Selección de voz: la voz natural en la nube (igual en todos los celulares) o una del dispositivo. */
export const VoiceSelector = () => {
    const [, forceUpdate] = useState(0);

    // Las voces del dispositivo y el estado de la voz en la nube llegan de forma asíncrona
    useEffect(() => subscribeSpeech(() => forceUpdate((n) => n + 1)), []);

    const prefs = getSpeechPrefs();
    const cloudAvailable = isCloudVoiceAvailable();
    const cloudInfo = getCloudVoiceInfo();
    const usingCloud = getEffectiveEngine() === 'cloud';
    const voices = getSpanishVoices();
    const active = getActiveVoice();
    const recommended = getRecommendedVoice();
    const cloudName = (cloudInfo?.voice && CLOUD_VOICE_NAMES[cloudInfo.voice]) || 'Voz natural SafeSteps';

    return (
        <div className="space-y-4" role="radiogroup" aria-label="Voz de los avisos">
            <div className="space-y-2">
                <p className="ml-1 text-xs font-semibold uppercase tracking-wide text-muted">Recomendada</p>
                <VoiceRow
                    selected={usingCloud}
                    disabled={!cloudAvailable}
                    title={cloudName}
                    subtitle={
                        cloudAvailable
                            ? 'Voz natural, igual en todos los celulares. Necesita internet (si no hay, se usa la del celular).'
                            : 'No disponible: el servidor no tiene configurada la voz en la nube o no hay conexión.'
                    }
                    badge="Natural"
                    icon={<Cloud size={18} />}
                    onSelect={() => {
                        setSpeechPrefs({ engine: 'cloud' });
                        speak(SAMPLE_TEXT, { engine: 'cloud' });
                    }}
                    onPreview={() => speak(SAMPLE_TEXT, { engine: 'cloud' })}
                />
            </div>

            <div className="space-y-2">
                <p className="ml-1 text-xs font-semibold uppercase tracking-wide text-muted">Voces de este celular</p>
                {voices.length === 0 ? (
                    <p className="ml-1 text-xs text-muted">
                        No se encontraron voces en español. Instala una en la configuración de texto a voz del celular.
                    </p>
                ) : (
                    <ul className="max-h-80 space-y-2 overflow-y-auto pr-1">
                        {voices.map((voice) => {
                            const selected = !usingCloud && active?.voiceURI === voice.voiceURI;
                            const label = describeVoice(voice);
                            return (
                                <li key={voice.voiceURI}>
                                    <VoiceRow
                                        selected={selected}
                                        title={label}
                                        badge={recommended?.voiceURI === voice.voiceURI ? 'Mejor del celular' : undefined}
                                        icon={<Smartphone size={18} />}
                                        onSelect={() => {
                                            setSpeechPrefs({ engine: 'device', voiceURI: voice.voiceURI });
                                            speak(SAMPLE_TEXT, { engine: 'device', voiceURI: voice.voiceURI });
                                        }}
                                        onPreview={() => speak(SAMPLE_TEXT, { engine: 'device', voiceURI: voice.voiceURI })}
                                    />
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>

            {prefs.engine === 'device' && (
                <details className="ml-1 text-xs text-muted">
                    <summary className="cursor-pointer font-semibold text-ink-soft">¿Las voces del celular suenan robóticas?</summary>
                    <ul className="mt-2 ml-4 list-disc space-y-1">
                        <li>Android: instala o actualiza “Servicios de voz de Google” y descarga la voz en español de alta calidad.</li>
                        <li>iPhone: Ajustes › Accesibilidad › Contenido leído › Voces › Español, y descarga una voz “Mejorada” o “Premium”.</li>
                        <li>Computador: Microsoft Edge incluye voces naturales (por ejemplo, Salomé de Colombia).</li>
                    </ul>
                </details>
            )}
        </div>
    );
};
