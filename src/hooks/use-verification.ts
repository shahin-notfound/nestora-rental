import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { verificationService } from '@/services/verification.service';

export function useVerificationQueue() {
  return useQuery({
    queryKey: ['verification-queue'],
    queryFn: verificationService.getVerificationQueue,
    staleTime: 30_000,
  });
}

export function useSendOtp() {
  return useMutation({
    mutationFn: (type: 'email' | 'phone') => verificationService.sendOtp(type),
  });
}

export function useVerifyOtp() {
  return useMutation({
    mutationFn: ({ type, code }: { type: 'email' | 'phone'; code: string }) =>
      verificationService.verifyOtp(type, code),
  });
}

export function useUploadIdDocument() {
  return useMutation({
    mutationFn: (file: File) => verificationService.uploadIdDocument(file),
  });
}

export function useAdminVerifyId() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, action, note }: { userId: string; action: 'approve' | 'reject'; note?: string }) =>
      verificationService.verifyId(userId, action, note),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['verification-queue'] }),
  });
}

export function useAdminVerifyProperty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ propertyId, action }: { propertyId: string; action: 'approve' | 'reject' }) =>
      verificationService.verifyProperty(propertyId, action),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['verification-queue'] });
      qc.invalidateQueries({ queryKey: ['properties'] });
    },
  });
}
