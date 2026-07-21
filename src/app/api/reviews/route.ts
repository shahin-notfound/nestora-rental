import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError, requireAuth, ApiError, validate } from '@/lib/api-utils';
import { createReviewSchema } from '@/server/validations/review.schema';

// Get reviews for a property
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const propertyId = searchParams.get('property_id');
    if (!propertyId) throw new ApiError('property_id is required', 400);

    const reviews = await prisma.review.findMany({
      where: { propertyId },
      include: { user: { select: { id: true, name: true, avatarUrl: true } } },
      orderBy: { createdAt: 'desc' },
    });

    // Calculate average rating
    const avgRating = reviews.length
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;

    return success({
      reviews: reviews.map((r) => ({
        id: r.id,
        property_id: r.propertyId,
        user_id: r.userId,
        user_name: r.user.name,
        user_avatar: r.user.avatarUrl,
        rating: r.rating,
        comment: r.comment,
        owner_response: r.ownerResponse,
        responded_at: r.respondedAt?.toISOString() ?? null,
        created_at: r.createdAt.toISOString(),
      })),
      average_rating: Math.round(avgRating * 10) / 10,
      total: reviews.length,
    });
  } catch (err) {
    return handleError(err);
  }
}

// Create a review
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const body = await req.json();
    const validation = validate(createReviewSchema, body);
    if (!validation.success) return validation.response;

    const { property_id, rating, comment } = validation.data;

    const property = await prisma.property.findUnique({ where: { id: property_id } });
    if (!property) throw new ApiError('Property not found', 404);
    if (property.ownerId === user.id) throw new ApiError('Cannot review your own property', 400);

    // Check if user has a completed booking for this property
    const completedBooking = await prisma.booking.findFirst({
      where: {
        propertyId: property_id,
        userId: user.id,
        status: 'completed',
      },
    });
    if (!completedBooking) {
      throw new ApiError('You can only review properties where you have a completed booking', 400);
    }

    // Check for existing review
    const existing = await prisma.review.findUnique({
      where: { propertyId_userId: { propertyId: property_id, userId: user.id } },
    });
    if (existing) throw new ApiError('You have already reviewed this property', 409);

    const review = await prisma.review.create({
      data: { propertyId: property_id, userId: user.id, rating, comment },
    });

    // Notify the owner
    await prisma.notification.create({
      data: {
        userId: property.ownerId,
        title: 'New Review',
        message: `${user.name} left a ${rating}-star review on "${property.title}"`,
        type: 'system',
        link: `/properties/${property_id}`,
      },
    });

    return success({
      id: review.id,
      rating: review.rating,
      comment: review.comment,
      created_at: review.createdAt.toISOString(),
    }, 201);
  } catch (err) {
    return handleError(err);
  }
}
