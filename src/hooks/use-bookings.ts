'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bookingService } from '@/services/booking.service';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/utils';
import type { BookingPayload } from '@/types';

export function useBookings() {
  return useQuery({
    queryKey: ['bookings'],
    queryFn: () => bookingService.getAll(),
  });
}

export function useCreateBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: BookingPayload) => bookingService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      toast.success('Booking created');
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'Failed to create booking'));
    },
  });
}

export function useUpdateBookingStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, cancellation_reason }: { id: string; status: string; cancellation_reason?: string }) =>
      bookingService.updateStatus(id, status, cancellation_reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      toast.success('Booking updated');
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'Failed to update booking'));
    },
  });
}

export function useBlockedDates(propertyId?: string) {
  return useQuery({
    queryKey: ['blocked-dates', propertyId],
    queryFn: () => bookingService.getBlockedDates(propertyId!),
    enabled: !!propertyId,
    staleTime: 5 * 60 * 1000,
  });
}
