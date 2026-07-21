'use client';

import { useQuery } from '@tanstack/react-query';
import { locationService } from '@/services/location.service';

export function useDivisions() {
  return useQuery({
    queryKey: ['locations', 'divisions'],
    queryFn: () => locationService.getDivisions(),
    staleTime: 24 * 60 * 60 * 1000, // 24 hours - rarely changes
  });
}

export function useDistricts(divisionId?: string) {
  return useQuery({
    queryKey: ['locations', 'districts', divisionId],
    queryFn: () => locationService.getDistricts(divisionId),
    enabled: !!divisionId,
    staleTime: 24 * 60 * 60 * 1000,
  });
}

export function useUpazilas(districtId?: string) {
  return useQuery({
    queryKey: ['locations', 'upazilas', districtId],
    queryFn: () => locationService.getUpazilas(districtId),
    enabled: !!districtId,
    staleTime: 24 * 60 * 60 * 1000,
  });
}

export function useAreas(upazilaId?: string) {
  return useQuery({
    queryKey: ['locations', 'areas', upazilaId],
    queryFn: () => locationService.getAreas(upazilaId),
    enabled: !!upazilaId,
    staleTime: 24 * 60 * 60 * 1000,
  });
}
