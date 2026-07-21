import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError, requireAuth, ApiError, validate } from '@/lib/api-utils';
import { ownerResponseSchema } from '@/server/validations/review.schema';

// Owner responds to a review
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireAuth(req);
    const body = await req.json();
    const validation = validate(ownerResponseSchema, body);
    if (!validation.success) return validation.response;

    const review = await prisma.review.findUnique({
      where: { id },
      include: { property: { select: { ownerId: true, title: true } } },
    });

    if (!review) throw new ApiError('Review not found', 404);
    if (review.property.ownerId !== user.id && user.role !== 'admin') {
      throw new ApiError('Only the property owner can respond to reviews', 403);
    }
    if (review.ownerResponse) throw new ApiError('Already responded to this review', 409);

    const updated = await prisma.review.update({
      where: { id },
      data: {
        ownerResponse: validation.data.response,
        respondedAt: new Date(),
      },
    });

    // Notify the reviewer
    await prisma.notification.create({
      data: {
        userId: review.userId,
        title: 'Owner Response',
        message: `The owner responded to your review on "${review.property.title}"`,
        type: 'system',
        link: `/properties/${review.propertyId}`,
      },
    });

    return success({
      id: updated.id,
      owner_response: updated.ownerResponse,
      responded_at: updated.respondedAt?.toISOString(),
    });
  } catch (err) {
    return handleError(err);
  }
}
