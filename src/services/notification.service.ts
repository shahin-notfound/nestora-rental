import api from './api';
import type { ApiResponse } from '@/types';

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  link?: string;
  created_at: string;
}

export interface NotificationsResponse {
  notifications: Notification[];
  unread_count: number;
}

export const notificationService = {
  getAll: () =>
    api.get<ApiResponse<NotificationsResponse>>('/notifications').then((r) => r.data.data),

  markAllRead: () =>
    api.patch('/notifications').then((r) => r.data),

  markRead: (id: string) =>
    api.patch(`/notifications/${id}`).then((r) => r.data),
};
