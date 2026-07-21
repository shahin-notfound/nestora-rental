import api from './api';
import type { ApiResponse, PaginatedResponse } from '@/types';

export interface WishlistProperty {
  id: string;
  title: string;
  price: number;
  address: string;
  type: string;
  bedrooms: number;
  bathrooms: number;
  area?: number;
  is_available: boolean;
  is_furnished?: boolean;
  has_parking?: boolean;
  has_lift?: boolean;
  has_generator?: boolean;
  owner_id: string;
  owner_name: string;
  owner_verified?: boolean;
  location?: { area: string; upazila: string; district: string; division: string };
  review_count: number;
  images: { id: string; image_url: string; is_primary: boolean }[];
  wishlisted_at: string;
}

export const wishlistService = {
  getAll: (params?: { page?: number; limit?: number }) =>
    api.get<PaginatedResponse<WishlistProperty>>('/wishlist', { params }).then((r) => r.data),

  check: (propertyId: string) =>
    api.get<ApiResponse<{ wishlisted: boolean }>>(`/wishlist/${propertyId}`).then((r) => r.data.data.wishlisted),

  toggle: (propertyId: string) =>
    api.post<ApiResponse<{ wishlisted: boolean }>>(`/wishlist/${propertyId}`).then((r) => r.data.data),
};
