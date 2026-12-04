import { useState, useEffect } from 'react';
import { ShieldAlert, MapPinned } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { speak } from '../../services/speech';
import { Page, PageContent, PageHeader, SectionTitle } from '../../components/ui/Page';
import { OptionList, type ChoiceOption } from '../../components/ui/Choice';
import { InlineAlert } from '../../components/ui/Feedback';
import {
  getAccessibilitySettingsService,
  updateAccessibilitySettingsService
} from '../../services/accessibility-settings.service';

const DISTANCE_OPTIONS: ChoiceOption<string>[] = [
  { value: '5 metros', label: '5 metros', description: 'Puede avisar tarde si el GPS es impreciso.' },
  { value: '10 metros', label: '10 metros', badge: 'Recomendado', description: 'Buen equilibrio para caminar.' },
  { value: '15 metros', label: '15 metros', description: 'Más tiempo para reaccionar.' },
  { value: '20 metros', label: '20 metros', description: 'Aviso con mucha antelación.' },
];

const TYPE_OPTIONS: ChoiceOption<string>[] = [
  { value: 'Solo riesgo', label: 'Solo peligros', description: 'Obstáculos y peligros reportados.', icon: <ShieldAlert size={20} /> },
  { value: 'Todas', label: 'Peligros y lugares', description: 'También edificios, baños, rampas y ascensores.', icon: <MapPinned size={20} /> },
];

export default function NavegationSettings() {
  const { user } = useAuth();

  const [distance, setDistance] = useState('10 metros');
  const [alertType, setAlertType] = useState('Solo riesgo');

  useEffect(() => {
    speak('Opciones de navegación: distancia y tipo de alerta.');
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    getAccessibilitySettingsService(user.id)
      .then((settings) => {
        setDistance(settings.alert_distance);
        setAlertType(settings.alert_type);
      })
      .catch(console.error);
  }, [user]);

  const handleDistanceChange = async (val: string) => {
    setDistance(val);
    speak(`Te avisaré a ${val}.`);
    if (user?.id) {
      await updateAccessibilitySettingsService(user.id, { alert_distance: val }).catch(console.error);
    }
  };

  const handleTypeChange = async (val: string) => {
    setAlertType(val);
    speak(val === 'Todas' ? 'Avisos de peligros y lugares.' : 'Solo avisos de peligros.');
    if (user?.id) {
      await updateAccessibilitySettingsService(user.id, { alert_type: val }).catch(console.error);
    }
  };

  return (
    <Page>
      <PageHeader title="Navegación" backTo="/accessibility/profile" />
      <PageContent>
        <section className="space-y-3">
          <SectionTitle hint="El GPS del celular tiene un margen de error de 5 a 10 metros, así que distancias muy cortas pueden avisar tarde.">
            Avisarme antes de llegar a
          </SectionTitle>
          <OptionList
            label="Distancia de alerta"
            options={DISTANCE_OPTIONS}
            value={distance}
            onChange={handleDistanceChange}
            onOptionFocus={(o) => speak(o.label)}
          />
        </section>

        <section className="space-y-3">
          <SectionTitle>Tipo de alerta</SectionTitle>
          <OptionList
            label="Tipo de alerta"
            options={TYPE_OPTIONS}
            value={alertType}
            onChange={handleTypeChange}
            onOptionFocus={(o) => speak(o.label)}
          />
        </section>

        <InlineAlert tone="info">
          Si la señal GPS es débil, las alertas se pausan para no avisarte cuando estás lejos del obstáculo.
        </InlineAlert>
      </PageContent>
    </Page>
  );
}
