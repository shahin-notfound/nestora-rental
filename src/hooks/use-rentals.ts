'use client';

import { useQuery } from '@tanstack/react-query';
import { rentalService } from '@/services/rental.service';

export function useRentals() {
  return useQuery({
    queryKey: ['rentals'],
    queryFn: () => rentalService.getAll(),
  });
}
