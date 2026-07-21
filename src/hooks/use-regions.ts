'use client';

import { useQuery } from '@tanstack/react-query';
import { regionService } from '@/services/region.service';

export function useRegions() {
  return useQuery({
    queryKey: ['regions'],
    queryFn: () => regionService.getAll(),
  });
}
