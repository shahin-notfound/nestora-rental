'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { visitService } from '@/services/visit.service';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/utils';
import type { VisitPayload } from '@/types';

export function useVisits() {
  return useQuery({
    queryKey: ['visits'],
    queryFn: () => visitService.getAll(),
  });
}

export function useCreateVisit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: VisitPayload) => visitService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['visits'] });
      toast.success('Visit request sent');
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'Failed to request visit'));
    },
  });
}

export function useUpdateVisitStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string; status: string; owner_note?: string; rescheduled_date?: string }) =>
      visitService.updateStatus(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['visits'] });
      toast.success('Visit updated');
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'Failed to update visit'));
    },
  });
}
