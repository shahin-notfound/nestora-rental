import { z } from 'zod/v4';

export const sendOtpSchema = z.object({
  type: z.enum(['email', 'phone']),
});

export const verifyOtpSchema = z.object({
  type: z.enum(['email', 'phone']),
  code: z.string().length(6, 'Code must be 6 digits'),
});

export const adminVerifyPropertySchema = z.object({
  action: z.enum(['approve', 'reject']),
});

export const adminVerifyIdSchema = z.object({
  action: z.enum(['approve', 'reject']),
  note: z.string().optional(),
});
