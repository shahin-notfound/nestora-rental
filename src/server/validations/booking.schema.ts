import { z } from 'zod/v4';

export const createBookingSchema = z.object({
  property_id: z.string().uuid('Invalid property ID'),
  start_date: z.string().min(1, 'Start date is required'),
  end_date: z.string().min(1, 'End date is required'),
  note: z.string().max(500).optional(),
});

export const updateBookingStatusSchema = z.object({
  status: z.enum(['confirmed', 'cancelled', 'completed'], {
    message: 'Status must be confirmed, cancelled, or completed',
  }),
  cancellation_reason: z.string().max(500).optional(),
});
