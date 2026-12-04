import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Send } from 'lucide-react';
import { LocationSelector } from '../../components/student/create_report/LocationSelector';
import { ProblemTypeSelector } from '../../components/student/create_report/ProblemTypeSelector';
import { DangerLevelSelector } from '../../components/student/create_report/DangerLevelSelector';
import { DescriptionInput } from '../../components/student/create_report/DescriptionInput';
import { createReportService } from '../../services/student.service';
import { Problem, DangerLevel } from '../../types/student.types';
import { getErrorMessage } from '../../utils/errors';
import { useFeedback } from '../../hooks/useFeedback';
import { Page, PageContent, PageHeader } from '../../components/ui/Page';
import { Button } from '../../components/ui/Button';

export default function CreateReport() {
  const navigate = useNavigate();
  const { toast } = useFeedback();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    problemType: Problem.OBSTACLE,
    dangerLevel: DangerLevel.HIGH,
    description: '',
    location_name: '',
    location: null as { lat: number; lng: number } | null
  });

  const missing = !formData.location ? 'Marca en el mapa dónde está el problema.' : !formData.description.trim() ? 'Describe brevemente el problema.' : null;

  const handleSend = async () => {
    if (missing || !formData.location) {
      toast(missing ?? 'Completa el formulario', 'error');
      return;
    }

    setLoading(true);
    try {
      await createReportService({
        description: formData.description.trim(),
        problem_type: formData.problemType,
        danger_level: formData.dangerLevel,
        latitude: formData.location.lat,
        longitude: formData.location.lng,
        location_name: formData.location_name
      });
      toast('¡Reporte enviado! Un administrador lo revisará.');
      navigate('/student/reports');
    } catch (error) {
      console.error("Error en el envío:", error);
      toast(getErrorMessage(error, "Error al enviar el reporte. Inténtalo de nuevo."), 'error');
    } finally {
      setLoading(false);
    }
  };

  const submit = (
    <>
      {missing && <p className="mb-2 text-center text-xs text-muted animate-fade-in">{missing}</p>}
      <Button size="lg" fullWidth loading={loading} disabled={!!missing} icon={<Send size={20} />} onClick={handleSend}>
        {loading ? 'Enviando…' : 'Enviar reporte'}
      </Button>
    </>
  );

  return (
    <Page className="pb-32 lg:pb-12">
      <PageHeader className="lg:max-w-5xl" title="Nuevo reporte" subtitle="Ayuda a que el campus sea más seguro" backTo="/student/dashboard" />

      <PageContent className="stagger lg:grid lg:max-w-5xl lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0">
        <div className="lg:sticky lg:top-6 lg:space-y-5">
          <LocationSelector
            onSelect={(loc) => setFormData((prev) => ({ ...prev, location: loc }))}
            locationName={formData.location_name}
            onLocationNameChange={(val) => setFormData((prev) => ({ ...prev, location_name: val }))}
          />
          <div className="hidden lg:block">{submit}</div>
        </div>

        <div className="space-y-6">
          <ProblemTypeSelector
            value={formData.problemType}
            onChange={(val: Problem) => setFormData((prev) => ({ ...prev, problemType: val }))}
          />

          <DangerLevelSelector
            value={formData.dangerLevel}
            onChange={(val: DangerLevel) => setFormData((prev) => ({ ...prev, dangerLevel: val }))}
          />

          <DescriptionInput
            value={formData.description}
            onChange={(val: string) => setFormData((prev) => ({ ...prev, description: val }))}
          />
        </div>
      </PageContent>

      {/* Celular/tablet: botón fijo abajo. En computador va en la columna del mapa. */}
      <div className="fixed inset-x-0 bottom-0 z-50 bg-linear-to-t from-surface via-surface/90 to-transparent px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="mx-auto max-w-md">{submit}</div>
      </div>
    </Page>
  );
}
