import api from './api';
import type { ApiResponse, LocationItem } from '@/types';

export const locationService = {
  getDivisions: () =>
    api.get<ApiResponse<LocationItem[]>>('/locations/divisions').then((r) => r.data.data),

  getDistricts: (divisionId?: string) =>
    api.get<ApiResponse<LocationItem[]>>('/locations/districts', {
      params: divisionId ? { division_id: divisionId } : {},
    }).then((r) => r.data.data),

  getUpazilas: (districtId?: string) =>
    api.get<ApiResponse<LocationItem[]>>('/locations/upazilas', {
      params: districtId ? { district_id: districtId } : {},
    }).then((r) => r.data.data),

  getAreas: (upazilaId?: string) =>
    api.get<ApiResponse<LocationItem[]>>('/locations/areas', {
      params: upazilaId ? { upazila_id: upazilaId } : {},
    }).then((r) => r.data.data),
};
