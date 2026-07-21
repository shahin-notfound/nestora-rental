'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { reviewService } from '@/services/review.service';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/utils';

export function usePropertyReviews(propertyId: string) {
  return useQuery({
    queryKey: ['reviews', propertyId],
    queryFn: () => reviewService.getByProperty(propertyId),
    enabled: !!propertyId,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { property_id: string; rating: number; comment?: string }) =>
      reviewService.create(data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['reviews', variables.property_id] });
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      toast.success('Review submitted');
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'Failed to submit review'));
    },
  });
}

export function useRespondToReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ reviewId, response }: { reviewId: string; response: string }) =>
      reviewService.respond(reviewId, response),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      toast.success('Response submitted');
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'Failed to respond'));
    },
  });
}
