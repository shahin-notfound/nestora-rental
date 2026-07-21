'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { propertyService } from '@/services/property.service';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/utils';
import type { PropertyPayload, PropertyFilters } from '@/types';

export function useProperties(params?: PropertyFilters) {
  return useQuery({
    queryKey: ['properties', params],
    queryFn: () => propertyService.getAll(params),
    staleTime: 5 * 60 * 1000,
  });
}

export function useProperty(id: string) {
  return useQuery({
    queryKey: ['properties', id],
    queryFn: () => propertyService.getById(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateProperty() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: PropertyPayload) => propertyService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      toast.success('Property created');
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'Failed to create property'));
    },
  });
}

export function useUpdateProperty() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<PropertyPayload> }) =>
      propertyService.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      toast.success('Property updated');
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'Failed to update property'));
    },
  });
}

export function useDeleteProperty() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => propertyService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      toast.success('Property deleted');
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'Failed to delete property'));
    },
  });
}

export function useUploadPropertyImages() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, files }: { id: string; files: File[] }) =>
      propertyService.uploadImages(id, files),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['properties', variables.id] });
      toast.success('Images uploaded');
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'Failed to upload images'));
    },
  });
}

export function useDeletePropertyImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ propertyId, imageId }: { propertyId: string; imageId: string }) =>
      propertyService.deleteImage(propertyId, imageId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      toast.success('Image deleted');
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'Failed to delete image'));
    },
  });
}
