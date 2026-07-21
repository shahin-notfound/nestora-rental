import api from './api';
import type { ApiResponse, PaginatedResponse, Property, PropertyPayload, PropertyFilters } from '@/types';

export const propertyService = {
  getAll: (params?: PropertyFilters) =>
    api.get<PaginatedResponse<Property>>('/properties', { params }).then((r) => r.data),

  getById: (id: string) =>
    api.get<ApiResponse<Property>>(`/properties/${id}`).then((r) => r.data.data),

  create: (data: PropertyPayload) =>
    api.post<ApiResponse<Property>>('/properties', data).then((r) => r.data.data),

  update: (id: string, data: Partial<PropertyPayload>) =>
    api.patch<ApiResponse<Property>>(`/properties/${id}`, data).then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/properties/${id}`).then((r) => r.data),

  uploadImages: (id: string, files: File[]) => {
    const formData = new FormData();
    files.forEach((file) => formData.append('images', file));
    return api.post<ApiResponse<Property>>(`/properties/${id}/images`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data.data);
  },

  deleteImage: (propertyId: string, imageId: string) =>
    api.delete(`/properties/${propertyId}/images?imageId=${imageId}`).then((r) => r.data),
};
