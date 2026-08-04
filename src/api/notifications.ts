import api from './client';
import type { NotificationResponse } from '@/types/notification';
import type { ApiListResponse } from '@/types/api';

export const notificationsApi = {
  list: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<NotificationResponse>>('/notifications/', { params })
      .then((r) => r.data),

  markAsRead: (id: string) =>
    api.put(`/notifications/${id}/read`),

  markAllAsRead: () =>
    api.post('/notifications/read-all'),
};
