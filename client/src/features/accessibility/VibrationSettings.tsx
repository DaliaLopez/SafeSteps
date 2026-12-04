import { useState, useEffect } from 'react';
import { Vibrate } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { speak } from '../../services/speech';
import { Page, PageContent, PageHeader, SectionTitle } from '../../components/ui/Page';
import { ToggleRow } from '../../components/ui/Toggle';
import { OptionList, type ChoiceOption } from '../../components/ui/Choice';
import {
  getAccessibilitySettingsService,
  updateAccessibilitySettingsService
} from '../../services/accessibility-settings.service';

type Intensity = 'Suave' | 'Media' | 'Fuerte';

const PATTERNS: Record<Intensity, number[]> = {
  Suave: [150],
  Media: [250, 120, 250],
  Fuerte: [450, 150, 450, 150, 450],
};

const INTENSITY_OPTIONS: ChoiceOption<Intensity>[] = [
  { value: 'Suave', label: 'Suave', description: 'Un toque corto.' },
  { value: 'Media', label: 'Media', description: 'Dos pulsos.' },
  { value: 'Fuerte', label: 'Fuerte', description: 'Tres pulsos largos, para ambientes con ruido.' },
];

export default function VibrationSettings() {
  const { user } = useAuth();
  const [isActive, setIsActive] = useState(true);
  const [intensity, setIntensity] = useState<Intensity>('Media');

  useEffect(() => {
    speak("Configuración de vibración");
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    getAccessibilitySettingsService(user.id)
      .then((settings) => {
        setIsActive(settings.vibration_active);
        if (settings.vibration_intensity in PATTERNS) setIntensity(settings.vibration_intensity as Intensity);
      })
      .catch(console.error);
  }, [user]);

  const handleToggle = async () => {
    const newState = !isActive;
    setIsActive(newState);
    speak(newState ? "Vibración activada" : "Vibración desactivada");
    if (newState) navigator.vibrate?.(200);
    if (user?.id) {
      await updateAccessibilitySettingsService(user.id, { vibration_active: newState }).catch(console.error);
    }
  };

  const handleIntensityChange = async (newIntensity: Intensity) => {
    setIntensity(newIntensity);
    speak(`Intensidad ${newIntensity.toLowerCase()}`);
    if (isActive) navigator.vibrate?.(PATTERNS[newIntensity]);
    if (user?.id) {
      await updateAccessibilitySettingsService(user.id, { vibration_intensity: newIntensity }).catch(console.error);
    }
  };

  return (
    <Page>
      <PageHeader title="Vibración" backTo="/accessibility/profile" />
      <PageContent>
        <ToggleRow
          label="Activar vibración"
          description="El celular vibra junto con cada alerta."
          icon={<Vibrate size={22} />}
          checked={isActive}
          onChange={handleToggle}
          onFocus={() => speak("Opción activar vibración")}
        />

        <section className={isActive ? 'space-y-3 transition-opacity' : 'pointer-events-none space-y-3 opacity-50 transition-opacity'}>
          <SectionTitle hint="Al elegir una opción, el celular vibra para que la sientas.">Intensidad</SectionTitle>
          <OptionList
            label="Intensidad de vibración"
            options={INTENSITY_OPTIONS}
            value={intensity}
            onChange={handleIntensityChange}
            onOptionFocus={(o) => speak(`Intensidad ${o.label}`)}
          />
        </section>

        <p className="text-center text-xs text-muted">Los cambios se guardan automáticamente.</p>
      </PageContent>
    </Page>
  );
}
