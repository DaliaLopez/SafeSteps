import { useEffect, useState } from 'react'
import { MapView } from '../../components/map/MapView'
import { MapDashboard } from '../../components/map/MapDashboard'
import { ReportMarkers } from '../../components/student/report/ReportMarkers'
import NavbarAdmin from '../../components/admin/NavbarAdmin'
import Header from '../../components/Header'
import { getApprovedReportsService } from '../../services/admin.service'
import type { ReportDTO } from '../../types/admin.types'
import useSupabase from '../../hooks/useSupabase'
import { CAMPUS_CENTER } from '../../utils/campus'
import { MapLegend } from '../../components/map/MapLegend'

export default function DashboardPage() {
  const [reports, setReports] = useState<ReportDTO[]>([])
  const supabase = useSupabase()

  useEffect(() => {
    const loadReports = () => getApprovedReportsService().then(setReports).catch(console.error)
    loadReports()

    let timer: number | undefined
    const channel = supabase
      .channel('realtime-alerts-admin-map')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'alerts' }, () => {
        window.clearTimeout(timer)
        timer = window.setTimeout(loadReports, 300)
      })
      .subscribe()

    return () => {
      window.clearTimeout(timer)
      supabase.removeChannel(channel)
    }
  }, [supabase])

  return (
    <MapDashboard
      header={<Header />}
      map={
        <MapView center={CAMPUS_CENTER} followMode="off" topInset={72} bottomInset={44}>
          <ReportMarkers reports={reports} />
        </MapView>
      }
      aside={<MapLegend alertCount={reports.length} />}
      nav={<NavbarAdmin />}
    />
  )
}
