import { z } from 'zod/v4';

export const startConversationSchema = z.object({
  property_id: z.string().min(1, 'Property ID is required'),
  message: z.string().min(1, 'Message is required').max(2000),
});

export const sendMessageSchema = z.object({
  content: z.string().min(1, 'Message is required').max(2000),
});
