import api from './api';
import type { ApiResponse, Region } from '@/types';

export const regionService = {
  getAll: () =>
    api.get<ApiResponse<Region[]>>('/regions').then((r) => r.data.data),
};
