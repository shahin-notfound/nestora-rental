import { z } from 'zod/v4';

export const createPaymentSchema = z.object({
  booking_id: z.string().uuid('Invalid booking ID'),
  method: z.enum(['bkash', 'nagad', 'rocket', 'sslcommerz', 'cash'], {
    message: 'Invalid payment method',
  }),
  transaction_id: z.string().max(100).optional(),
});

export const refundPaymentSchema = z.object({
  reason: z.string().min(1, 'Reason is required').max(500),
});
