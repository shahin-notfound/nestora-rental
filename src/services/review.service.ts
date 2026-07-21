import api from './api';
import type { ApiResponse } from '@/types';

export interface ReviewData {
  id: string;
  property_id: string;
  user_id: string;
  user_name: string;
  user_avatar?: string;
  rating: number;
  comment?: string;
  owner_response?: string;
  responded_at?: string;
  created_at: string;
}

export interface ReviewsResponse {
  reviews: ReviewData[];
  average_rating: number;
  total: number;
}

export const reviewService = {
  getByProperty: (propertyId: string) =>
    api.get<ApiResponse<ReviewsResponse>>('/reviews', { params: { property_id: propertyId } }).then((r) => r.data.data),

  create: (data: { property_id: string; rating: number; comment?: string }) =>
    api.post<ApiResponse<any>>('/reviews', data).then((r) => r.data.data),

  respond: (reviewId: string, response: string) =>
    api.post<ApiResponse<any>>(`/reviews/${reviewId}/respond`, { response }).then((r) => r.data.data),
};
