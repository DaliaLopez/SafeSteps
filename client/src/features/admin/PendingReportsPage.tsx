import { useEffect, useState, useCallback } from 'react'
import { CheckCircle, XCircle, PartyPopper } from 'lucide-react'
import { ReportCard } from '../../components/student/report/ReportCard'
import { getPendingReportsService, updateReportStatusService } from '../../services/admin.service'
import { ReportStatus } from '../../types/admin.types'
import type { ReportDTO } from '../../types/admin.types'
import useSupabase from '../../hooks/useSupabase'
import { getErrorMessage } from '../../utils/errors'
import { useFeedback } from '../../hooks/useFeedback'
import { Page, PageContent, PageHeader } from '../../components/ui/Page'
import { EmptyState, LoadingCards } from '../../components/ui/Feedback'
import { Button } from '../../components/ui/Button'

const LEAVE_ANIMATION_MS = 280

export default function PendingReportsPage() {
  const { toast } = useFeedback()
  const [reports, setReports] = useState<ReportDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  const [leaving, setLeaving] = useState<string | null>(null)
  const supabase = useSupabase()

  const fetchPendingReports = useCallback(() => {
    getPendingReportsService()
      .then(setReports)
      .catch((err: unknown) => console.error('Error cargando reportes:', err))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    fetchPendingReports()
    const channel = supabase
      .channel('admin-pending-reports')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, fetchPendingReports)
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [fetchPendingReports, supabase])

  const handleStatus = async (id: string, status: ReportStatus.APPROVED | ReportStatus.REJECTED) => {
    setUpdating(id)
    try {
      await updateReportStatusService({ id, status })
      setLeaving(id)
      window.setTimeout(() => {
        setReports((prev) => prev.filter((r) => r.id !== id))
        setLeaving(null)
      }, LEAVE_ANIMATION_MS)
      toast(status === ReportStatus.APPROVED ? 'Reporte aprobado: la alerta ya está en el mapa' : 'Reporte rechazado', status === ReportStatus.APPROVED ? 'success' : 'info')
    } catch (err) {
      console.error('Error actualizando reporte:', err)
      toast(getErrorMessage(err, 'No se pudo actualizar el reporte.'), 'error')
    } finally {
      setUpdating(null)
    }
  }

  return (
    <Page>
      <PageHeader
        className="lg:max-w-5xl"
        title="Reportes pendientes"
        subtitle={loading ? undefined : reports.length === 1 ? '1 por revisar' : `${reports.length} por revisar`}
        backTo="/admin/dashboard"
      />
      <PageContent className="lg:max-w-5xl">
        {loading ? (
          <LoadingCards />
        ) : reports.length === 0 ? (
          <EmptyState tone="success" icon={<PartyPopper size={44} />} title="Todo al día" description="Todos los reportes han sido revisados." />
        ) : (
          <div className="grid gap-4 stagger lg:grid-cols-2 lg:items-start">
            {reports.map((report) => (
              <ReportCard
                key={report.id}
                report={report}
                leaving={leaving === report.id}
                actions={
                  <div className="grid grid-cols-2 gap-3">
                    <Button
                      variant="success"
                      icon={<CheckCircle size={18} />}
                      loading={updating === report.id}
                      disabled={updating !== null}
                      onClick={() => handleStatus(report.id, ReportStatus.APPROVED)}
                    >
                      Aprobar
                    </Button>
                    <Button
                      variant="danger"
                      icon={<XCircle size={18} />}
                      disabled={updating !== null}
                      onClick={() => handleStatus(report.id, ReportStatus.REJECTED)}
                    >
                      Rechazar
                    </Button>
                  </div>
                }
              />
            ))}
          </div>
        )}
      </PageContent>
    </Page>
  )
}
