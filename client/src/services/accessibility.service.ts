import api from './api';
import type { NotificationDTO } from '../types/accessibility.types';
import type { AuthUser } from '../types/auth.types';

// El usuario se toma del token en el backend
export const createNotificationService = async (notificationData: { alert_id: string }): Promise<NotificationDTO> => {
    const { data } = await api.post<NotificationDTO>('/notifications', notificationData);
    return data;
};

export const markNotificationDeliveredService = async (id: string): Promise<NotificationDTO> => {
    const { data } = await api.patch<NotificationDTO>(`/notifications/${id}/delivered`);
    return data;
};

export const getMyNotificationHistoryService = async (): Promise<NotificationDTO[]> => {
    const { data } = await api.get<NotificationDTO[]>('/notifications/me');
    return data;
};

export const updateUserService = async (
    userId: string,
    userData: {
        name?: string;
        email?: string;
        password?: string;
    }
): Promise<AuthUser> => {
    const { data } = await api.put<AuthUser>(`/users/${userId}`, userData);
    return data;
};
