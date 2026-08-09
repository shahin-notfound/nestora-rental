import api from './api';
import type { ApiResponse, Rental } from '@/types';

export const rentalService = {
  getAll: () =>
    api.get<ApiResponse<Rental[]>>('/rentals').then((r) => r.data.data),
};
