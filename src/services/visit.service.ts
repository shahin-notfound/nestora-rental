import api from './api';
import type { ApiResponse, Visit, VisitPayload } from '@/types';

export const visitService = {
  getAll: () =>
    api.get<ApiResponse<Visit[]>>('/visits').then((r) => r.data.data),

  create: (data: VisitPayload) =>
    api.post<ApiResponse<Visit>>('/visits', data).then((r) => r.data.data),

  updateStatus: (id: string, data: { status: string; owner_note?: string; rescheduled_date?: string }) =>
    api.patch<ApiResponse<Visit>>(`/visits/${id}`, data).then((r) => r.data.data),
};
