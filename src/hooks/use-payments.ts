'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { paymentService } from '@/services/payment.service';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/utils';
import type { CreatePaymentPayload } from '@/types';

export function usePayments() {
  return useQuery({
    queryKey: ['payments'],
    queryFn: () => paymentService.getAll(),
  });
}

export function usePayment(id?: string) {
  return useQuery({
    queryKey: ['payments', id],
    queryFn: () => paymentService.getById(id!),
    enabled: !!id,
  });
}

export function useCreatePayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreatePaymentPayload) => paymentService.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['payments'] });
      qc.invalidateQueries({ queryKey: ['bookings'] });
      toast.success('Payment submitted');
    },
    onError: (err: unknown) => toast.error(getErrorMessage(err, 'Payment failed')),
  });
}

export function useConfirmCashPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => paymentService.confirmCash(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['payments'] });
      toast.success('Payment confirmed');
    },
    onError: (err: unknown) => toast.error(getErrorMessage(err, 'Failed to confirm')),
  });
}

export function useRefundPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => paymentService.refund(id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['payments'] });
      toast.success('Payment refunded');
    },
    onError: (err: unknown) => toast.error(getErrorMessage(err, 'Refund failed')),
  });
}

export function useInvoice(paymentId?: string) {
  return useQuery({
    queryKey: ['invoice', paymentId],
    queryFn: () => paymentService.getInvoice(paymentId!),
    enabled: !!paymentId,
  });
}
