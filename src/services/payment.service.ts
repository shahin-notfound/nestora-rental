import api from './api';
import type { ApiResponse, Payment, CreatePaymentPayload } from '@/types';

export const paymentService = {
  getAll: () =>
    api.get<ApiResponse<Payment[]>>('/payments').then((r) => r.data.data),

  getById: (id: string) =>
    api.get<ApiResponse<Payment>>(`/payments/${id}`).then((r) => r.data.data),

  create: (data: CreatePaymentPayload) =>
    api.post<ApiResponse<Payment>>('/payments', data).then((r) => r.data.data),

  confirmCash: (id: string) =>
    api.patch<ApiResponse<{ message: string }>>(`/payments/${id}`).then((r) => r.data.data),

  refund: (id: string, reason: string) =>
    api.post<ApiResponse<{ message: string }>>(`/payments/${id}/refund`, { reason }).then((r) => r.data.data),

  getInvoice: (id: string) =>
    api.get<ApiResponse<any>>(`/payments/${id}/invoice`).then((r) => r.data.data),
};
