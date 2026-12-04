import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Plus } from 'lucide-react';
import { StatusFilters } from '../../components/student/report/StatusFilters';
import { ReportCard } from '../../components/student/report/ReportCard';
import type { ReportDTO } from '../../types/student.types';
import { ReportStatus } from '../../types/student.types';
import { getMyReportsService } from '../../services/student.service';
import { useAuth } from '../../context/AuthContext';
import useSupabase from '../../hooks/useSupabase';
import { Page, PageContent, PageHeader } from '../../components/ui/Page';
import { EmptyState, LoadingCards } from '../../components/ui/Feedback';
import { Button } from '../../components/ui/Button';

export default function Reports() {
  const navigate = useNavigate();
  const [reports, setReports] = useState<ReportDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ReportStatus>(ReportStatus.PENDING);
  const supabase = useSupabase();
  const { user } = useAuth();

  useEffect(() => {
    if (!user?.id) return;

    const fetchReports = () =>
      getMyReportsService(user.id)
        .then(setReports)
        .catch((error) => console.error('Error cargando reportes', error))
        .finally(() => setLoading(false));

    fetchReports();

    const channel = supabase
      .channel(`user-reports-realtime-${user.id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'reports', filter: `user_id=eq.${user.id}` }, fetchReports)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, user?.id]);

  const filteredReports = reports.filter((r) => r.status === activeTab);

  return (
    <Page>
      <PageHeader
        className="lg:max-w-5xl"
        title="Mis reportes"
        subtitle={loading ? undefined : `${reports.length} en total`}
        backTo="/student/dashboard"
        action={
          <button
            type="button"
            onClick={() => navigate('/student/reports/create')}
            aria-label="Nuevo reporte"
            className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-500 text-white shadow-brand transition-transform duration-200 hover:rotate-90 active:scale-90"
          >
            <Plus size={22} />
          </button>
        }
      />

      <PageContent className="lg:max-w-5xl">
        <div className="lg:max-w-md">
          <StatusFilters activeTab={activeTab} onTabChange={setActiveTab} />
        </div>

        {loading ? (
          <LoadingCards label="Sincronizando reportes…" />
        ) : filteredReports.length > 0 ? (
          <div key={activeTab} className="grid gap-4 stagger lg:grid-cols-2 lg:items-start">
            {filteredReports.map((report) => (
              <ReportCard key={report.id} report={report} />
            ))}
          </div>
        ) : (
          <div key={activeTab} className="mx-auto max-w-md">
            <EmptyState
              icon={<FileText size={44} strokeWidth={1.5} />}
              title="Sin reportes aquí"
              description={
                <>
                  No tienes reportes <span className="font-semibold text-brand-500">{activeTab.toLowerCase()}s</span> en este momento.
                </>
              }
            />
            {activeTab === ReportStatus.PENDING && (
              <Button fullWidth icon={<Plus size={18} />} onClick={() => navigate('/student/reports/create')}>
                Crear un reporte
              </Button>
            )}
          </div>
        )}
      </PageContent>
    </Page>
  );
}
