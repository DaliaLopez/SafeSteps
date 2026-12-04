import { useEffect, useState } from 'react';
import { CheckCircle, Clock, XCircle, AlertCircle, Archive } from 'lucide-react';
import { getPendingReportsService, getReportsByStatusService } from '../../services/admin.service';
import { ReportStatus, type ReportDTO } from '../../types/admin.types';
import { Page, PageContent, PageHeader } from '../../components/ui/Page';
import { SegmentedControl } from '../../components/ui/Choice';
import { EmptyState, LoadingCards } from '../../components/ui/Feedback';
import { Card } from '../../components/ui/Card';
import { cn } from '../../utils/cn';

type Range = 'Hoy' | 'Semana' | 'Mes';

const RANGES: { value: Range; label: string }[] = [
    { value: 'Hoy', label: 'Hoy' },
    { value: 'Semana', label: 'Semana' },
    { value: 'Mes', label: 'Mes' },
];

const RANGE_DAYS: Record<Range, number> = { Hoy: 1, Semana: 7, Mes: 30 };

const STATUS_STYLES: Record<string, { icon: typeof Clock; cls: string; label: string }> = {
    Aprobado: { icon: CheckCircle, cls: 'bg-emerald-50 text-emerald-500', label: 'Reporte aprobado' },
    Pendiente: { icon: Clock, cls: 'bg-violet-50 text-violet-500', label: 'Reporte por revisar' },
    Rechazado: { icon: XCircle, cls: 'bg-red-50 text-red-500', label: 'Reporte rechazado' },
    Resuelto: { icon: Archive, cls: 'bg-slate-100 text-slate-500', label: 'Alerta solucionada' },
};

export default function ActivityHistoryPage() {
    const [range, setRange] = useState<Range>('Hoy');
    const [activities, setActivities] = useState<ReportDTO[]>([]);
    const [loading, setLoading] = useState(true);
    // Momento de la carga: referencia fija para filtrar por periodo
    const [loadedAt, setLoadedAt] = useState(0);

    useEffect(() => {
        Promise.all([
            getPendingReportsService(),
            getReportsByStatusService(ReportStatus.APPROVED),
            getReportsByStatusService(ReportStatus.REJECTED),
            getReportsByStatusService(ReportStatus.RESOLVED),
        ])
            .then((lists) => {
                setActivities(
                    lists.flat().sort((a, b) => new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime())
                );
                setLoadedAt(Date.now());
            })
            .catch((error) => console.error('Error al cargar actividad:', error))
            .finally(() => setLoading(false));
    }, []);

    const since = loadedAt - RANGE_DAYS[range] * 24 * 60 * 60 * 1000;
    const filtered = activities.filter((a) => a.created_at && new Date(a.created_at).getTime() >= since);

    return (
        <Page>
            <PageHeader title="Actividad reciente" backTo="/admin/profile" />
            <PageContent>
                <SegmentedControl label="Periodo" options={RANGES} value={range} onChange={setRange} />

                {loading ? (
                    <LoadingCards count={2} label="Cargando historial…" />
                ) : filtered.length === 0 ? (
                    <EmptyState icon={<AlertCircle size={44} strokeWidth={1.5} />} title="Sin actividad" description="No hay reportes en este periodo." />
                ) : (
                    <Card key={range} padded={false} className="p-2">
                        <ol className="stagger">
                            {filtered.map((item) => {
                                const style = STATUS_STYLES[item.status] ?? { icon: AlertCircle, cls: 'bg-slate-100 text-slate-500', label: 'Actividad registrada' };
                                const date = new Date(item.created_at || '');
                                return (
                                    <li key={item.id} className="relative flex items-start gap-4 rounded-2xl p-4 transition-colors hover:bg-slate-50">
                                        <span className={cn('grid size-11 shrink-0 place-items-center rounded-2xl', style.cls)} aria-hidden="true">
                                            <style.icon size={20} />
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-bold text-ink">{style.label}</p>
                                            <p className="mt-0.5 line-clamp-2 text-xs text-muted">{item.description || 'Sin descripción'}</p>
                                            <p className="mt-2 text-[11px] font-medium text-brand-500">
                                                {date.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })} ·{' '}
                                                {date.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
                                            </p>
                                        </div>
                                    </li>
                                );
                            })}
                        </ol>
                    </Card>
                )}
            </PageContent>
        </Page>
    );
}
