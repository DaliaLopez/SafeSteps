import { useEffect, useState } from "react";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { ReportCard } from "../../components/student/report/ReportCard";
import { getApprovedReportsService, resolveReportService } from "../../services/admin.service";
import type { ReportDTO } from "../../types/student.types";
import { useFeedback } from "../../hooks/useFeedback";
import { getErrorMessage } from "../../utils/errors";
import { Page, PageContent, PageHeader } from "../../components/ui/Page";
import { EmptyState, LoadingCards } from "../../components/ui/Feedback";
import { Button } from "../../components/ui/Button";

export default function AlertsPage() {
  const { toast, confirm } = useFeedback();
  const [reports, setReports] = useState<ReportDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [leaving, setLeaving] = useState<string | null>(null);
  const [resolving, setResolving] = useState<string | null>(null);

  useEffect(() => {
    getApprovedReportsService()
      .then(setReports)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleResolveAlert = async (reportId: string) => {
    const ok = await confirm({
      title: "¿Marcar como solucionada?",
      message: "La alerta desaparecerá del mapa y dejará de avisar a las personas con discapacidad visual.",
      confirmLabel: "Sí, solucionada",
      tone: "success",
    });
    if (!ok) return;

    setResolving(reportId);
    try {
      await resolveReportService(reportId);
      setLeaving(reportId);
      window.setTimeout(() => {
        setReports((prev) => prev.filter((report) => report.id !== reportId));
        setLeaving(null);
      }, 280);
      toast("Alerta solucionada correctamente");
    } catch (error) {
      console.error(error);
      toast(getErrorMessage(error, "Error al resolver la alerta"), "error");
    } finally {
      setResolving(null);
    }
  };

  return (
    <Page>
      <PageHeader className="lg:max-w-5xl" title="Alertas activas" subtitle="Gestiona las alertas del mapa" backTo="/admin/dashboard" />
      <PageContent className="lg:max-w-5xl">
        {loading ? (
          <LoadingCards />
        ) : reports.length === 0 ? (
          <EmptyState tone="success" icon={<ShieldCheck size={44} />} title="Sin alertas activas" description="No hay obstáculos reportados en el mapa." />
        ) : (
          <div className="grid gap-4 stagger lg:grid-cols-2 lg:items-start">
            {reports.map((report) => (
              <ReportCard
                key={report.id}
                report={report}
                leaving={leaving === report.id}
                actions={
                  <Button
                    variant="success"
                    fullWidth
                    icon={<CheckCircle2 size={18} />}
                    loading={resolving === report.id}
                    onClick={() => handleResolveAlert(report.id)}
                  >
                    Alerta solucionada
                  </Button>
                }
              />
            ))}
          </div>
        )}
      </PageContent>
    </Page>
  );
}
