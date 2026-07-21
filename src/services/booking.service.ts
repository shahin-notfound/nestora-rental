import api from './api';
import type { ApiResponse, Booking, BookingPayload } from '@/types';

export const bookingService = {
  getAll: () =>
    api.get<ApiResponse<Booking[]>>('/bookings').then((r) => r.data.data),

  getById: (id: string) =>
    api.get<ApiResponse<Booking>>(`/bookings/${id}`).then((r) => r.data.data),

  create: (data: BookingPayload) =>
    api.post<ApiResponse<Booking>>('/bookings', data).then((r) => r.data.data),

  updateStatus: (id: string, status: string, cancellation_reason?: string) =>
    api.patch<ApiResponse<Booking>>(`/bookings/${id}`, { status, cancellation_reason }).then((r) => r.data.data),

  cancel: (id: string, reason?: string) =>
    api.patch<ApiResponse<Booking>>(`/bookings/${id}`, { status: 'cancelled', cancellation_reason: reason }).then((r) => r.data.data),

  getBlockedDates: (propertyId: string) =>
    api.get<ApiResponse<{ blocked: any[]; booked: any[] }>>(`/properties/${propertyId}/blocked-dates`).then((r) => r.data.data),

  blockDates: (propertyId: string, data: { start_date: string; end_date: string; reason?: string }) =>
    api.post(`/properties/${propertyId}/blocked-dates`, data).then((r) => r.data),

  unblockDate: (propertyId: string, blockedId: string) =>
    api.delete(`/properties/${propertyId}/blocked-dates?blockedId=${blockedId}`).then((r) => r.data),
};
