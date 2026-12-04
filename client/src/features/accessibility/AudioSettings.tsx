import { useState, useEffect } from 'react';
import { Repeat, Volume1, Volume2 } from 'lucide-react';
import { VoiceSelector } from '../../components/accessibility/audio/VoiceSelector';
import { useAuth } from '../../context/AuthContext';
import { applyAccessibilitySettings, speak } from '../../services/speech';
import { Page, PageContent, PageHeader, SectionTitle } from '../../components/ui/Page';
import { Card } from '../../components/ui/Card';
import { SegmentedControl } from '../../components/ui/Choice';
import { ToggleRow } from '../../components/ui/Toggle';
import {
  getAccessibilitySettingsService,
  updateAccessibilitySettingsService
} from '../../services/accessibility-settings.service';

const SPEEDS = [
  { value: 'Lenta', label: 'Lenta' },
  { value: 'Normal', label: 'Normal' },
  { value: 'Rápida', label: 'Rápida' },
];

export default function AudioSettings() {
  const { user } = useAuth();

  const [volume, setVolume] = useState(50);
  const [speed, setSpeed] = useState('Normal');
  const [autoRepeat, setAutoRepeat] = useState(true);

  useEffect(() => {
    speak('Audio y voz.');
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    getAccessibilitySettingsService(user.id)
      .then((settings) => {
        setVolume(settings.volume);
        setSpeed(settings.voice_speed);
        setAutoRepeat(settings.auto_repeat);
        applyAccessibilitySettings(settings);
      })
      .catch(console.error);
  }, [user]);

  const save = async (changes: Parameters<typeof updateAccessibilitySettingsService>[1]) => {
    if (!user?.id) return;
    try {
      await updateAccessibilitySettingsService(user.id, changes);
    } catch (error) {
      console.error(error);
      speak('No se pudo guardar el cambio.');
    }
  };

  const handleSpeedChange = async (newSpeed: string) => {
    setSpeed(newSpeed);
    applyAccessibilitySettings({ voice_speed: newSpeed });
    speak(`Velocidad ${newSpeed.toLowerCase()}.`);
    await save({ voice_speed: newSpeed });
  };

  const commitVolume = async () => {
    applyAccessibilitySettings({ volume });
    speak(`Volumen al ${volume} por ciento.`);
    await save({ volume });
  };

  const handleToggleRepeat = async () => {
    const newState = !autoRepeat;
    setAutoRepeat(newState);
    speak(newState ? 'Repetición automática activada.' : 'Repetición automática desactivada.');
    await save({ auto_repeat: newState });
  };

  return (
    <Page>
      <PageHeader title="Audio y voz" backTo="/accessibility/profile" />
      <PageContent>
        <Card className="space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label htmlFor="volume" className="ml-1 font-semibold text-ink">Volumen</label>
              <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold tabular-nums text-brand-600">{volume}%</span>
            </div>
            <div className="flex items-center gap-3">
              <Volume1 size={20} className="shrink-0 text-muted" aria-hidden="true" />
              <input
                id="volume"
                type="range"
                min="0"
                max="100"
                step="5"
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                onMouseUp={commitVolume}
                onTouchEnd={commitVolume}
                onKeyUp={commitVolume}
                aria-valuetext={`${volume} por ciento`}
                className="h-2 w-full cursor-pointer appearance-none rounded-full accent-brand-500"
                style={{ background: `linear-gradient(to right, var(--color-brand-500) ${volume}%, #E2E8F0 ${volume}%)` }}
              />
              <Volume2 size={20} className="shrink-0 text-brand-500" aria-hidden="true" />
            </div>
          </div>

          <div className="space-y-3">
            <p className="ml-1 font-semibold text-ink">Velocidad de voz</p>
            <SegmentedControl label="Velocidad de voz" options={SPEEDS} value={speed} onChange={handleSpeedChange} />
          </div>
        </Card>

        <section className="space-y-3">
          <SectionTitle hint="Toca el botón de reproducir para escuchar cómo suena cada voz.">Voz de los avisos</SectionTitle>
          <Card>
            <VoiceSelector />
          </Card>
        </section>

        <ToggleRow
          label="Repetir alertas"
          description="Si sigues cerca del peligro, la alerta se repite cada minuto."
          icon={<Repeat size={20} />}
          checked={autoRepeat}
          onChange={handleToggleRepeat}
        />

        <p className="px-4 text-center text-xs text-muted">La voz elegida se guarda en este dispositivo.</p>
      </PageContent>
    </Page>
  );
}
