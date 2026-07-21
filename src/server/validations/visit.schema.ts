import { z } from 'zod/v4';

export const createVisitSchema = z.object({
  property_id: z.string().uuid('Invalid property ID'),
  proposed_date: z.string().min(1, 'Proposed date is required'),
  note: z.string().max(500).optional(),
});

export const updateVisitSchema = z.object({
  status: z.enum(['accepted', 'rescheduled', 'cancelled', 'completed'], {
    message: 'Invalid status',
  }),
  owner_note: z.string().max(500).optional(),
  rescheduled_date: z.string().optional(),
});

export const createBlockedDateSchema = z.object({
  start_date: z.string().min(1, 'Start date is required'),
  end_date: z.string().min(1, 'End date is required'),
  reason: z.string().max(200).optional(),
});
