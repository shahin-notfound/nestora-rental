'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { wishlistService } from '@/services/wishlist.service';
import { toast } from 'sonner';

export function useWishlist(params?: { page?: number; limit?: number }) {
  return useQuery({
    queryKey: ['wishlist', params],
    queryFn: () => wishlistService.getAll(params),
    staleTime: 5 * 60 * 1000,
  });
}

export function useWishlistCheck(propertyId: string, enabled = true) {
  return useQuery({
    queryKey: ['wishlist', 'check', propertyId],
    queryFn: () => wishlistService.check(propertyId),
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}

export function useToggleWishlist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (propertyId: string) => wishlistService.toggle(propertyId),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      toast.success(data.wishlisted ? 'Added to wishlist' : 'Removed from wishlist');
    },
  });
}
