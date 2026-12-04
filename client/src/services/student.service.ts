import api from './api';
import type { CreateReportDTO, ReportDTO } from '../types/student.types';
import type { ActiveAlert } from '../types/navigation.types';
import type { AuthUser } from '../types/auth.types';

export const createReportService = async (reportDTO: CreateReportDTO): Promise<ReportDTO> => {
    const { data } = await api.post<ReportDTO>('/reports', reportDTO);
    return data;
};

export const getMyReportsService = async (userId: string): Promise<ReportDTO[]> => {
    const { data } = await api.get<ReportDTO[]>(`/reports/user/${userId}`);
    return data;
};

export const getAlertsForAccessibilityService = async (): Promise<ActiveAlert[]> => {
    const { data } = await api.get<ActiveAlert[]>('/alerts/accessibility');
    return data;
};

export interface UserReportStats {
    aprobados: number;
    pendientes: number;
    rechazados: number;
    resueltos: number;
}

export const getUserReportStatsService = async (userId: string): Promise<UserReportStats> => {
    const { data } = await api.get<UserReportStats>(`/reports/user/${userId}/stats`);
    return data;
};

export const updateProfileService = async (
    userId: string,
    formData: { name?: string; email?: string; password?: string }
): Promise<AuthUser> => {
    const { data } = await api.put<AuthUser>(`/users/${userId}`, formData);
    return data;
};
