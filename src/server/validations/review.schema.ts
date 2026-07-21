import { z } from 'zod/v4';

export const createReviewSchema = z.object({
  property_id: z.string().min(1, 'Property ID is required'),
  rating: z.number().int().min(1, 'Rating must be at least 1').max(5, 'Rating must be at most 5'),
  comment: z.string().max(2000).optional(),
});

export const ownerResponseSchema = z.object({
  response: z.string().min(1, 'Response is required').max(1000),
});
