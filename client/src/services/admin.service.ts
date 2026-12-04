import api from './api'
import { ReportStatus } from '../types/admin.types'
import type { ReportDTO } from '../types/admin.types'

export interface UpdateReportStatusPayload {
  id: string
  status: ReportStatus
}

export const getApprovedReportsService = async (): Promise<ReportDTO[]> => {
  const { data } = await api.get<ReportDTO[]>('/reports', {
    params: { status: ReportStatus.APPROVED },
  })
  return data
}

export const getReportsByStatusService = async (status: ReportStatus): Promise<ReportDTO[]> => {
  const { data } = await api.get<ReportDTO[]>('/reports', { params: { status } })
  return data
}

export const getPendingReportsService = async (): Promise<ReportDTO[]> => {
  const { data } = await api.get<ReportDTO[]>('/reports/pending')
  return data
}

/** Aprobar crea la alerta en el mapa; rechazar la apaga. */
export const updateReportStatusService = async (
  payload: UpdateReportStatusPayload
): Promise<ReportDTO> => {
  const { data } = await api.put<ReportDTO>('/reports/status', {
    id: payload.id,
    status: payload.status,
  })
  return data
}

export const resolveReportService = async (reportId: string): Promise<void> => {
  await api.post(`/reports/${reportId}/resolve`)
}
