import api from './api';
import type { ApiResponse, User } from '@/types';

export const verificationService = {
  sendOtp: (type: 'email' | 'phone') =>
    api.post<ApiResponse<{ message: string; code?: string }>>('/verification', { type }).then((r) => r.data.data),

  verifyOtp: (type: 'email' | 'phone', code: string) =>
    api.patch<ApiResponse<{ message: string; user: User }>>('/verification', { type, code }).then((r) => r.data.data),

  uploadIdDocument: (file: File) => {
    const formData = new FormData();
    formData.append('document', file);
    return api.post<ApiResponse<{ message: string }>>('/verification/id-document', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data.data);
  },

  // Admin
  getVerificationQueue: () =>
    api.get<ApiResponse<{
      pending_ids: any[];
      unverified_properties: any[];
      stats: { pending_id_count: number; unverified_property_count: number };
    }>>('/admin/verification-queue').then((r) => r.data.data),

  verifyId: (userId: string, action: 'approve' | 'reject', note?: string) =>
    api.patch<ApiResponse<{ message: string }>>(`/admin/verify-id/${userId}`, { action, note }).then((r) => r.data.data),

  verifyProperty: (propertyId: string, action: 'approve' | 'reject') =>
    api.patch<ApiResponse<{ message: string }>>(`/admin/verify-property/${propertyId}`, { action }).then((r) => r.data.data),
};
