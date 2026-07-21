import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError, requireAuth, logActivity, ApiError, validate } from '@/lib/api-utils';
import { createVisitSchema } from '@/server/validations/visit.schema';

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);

    const where = user.role === 'admin'
      ? {}
      : user.role === 'owner'
        ? { property: { ownerId: user.id } }
        : { userId: user.id };

    const visits = await prisma.visit.findMany({
      where,
      include: {
        property: { select: { id: true, title: true, address: true } },
        user: { select: { id: true, name: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return success(visits.map((v: any) => ({
      id: v.id,
      property_id: v.propertyId,
      property_title: v.property.title,
      property_address: v.property.address,
      user_id: v.userId,
      user_name: v.user.name,
      user_phone: v.user.phone,
      proposed_date: v.proposedDate.toISOString(),
      status: v.status,
      note: v.note,
      owner_note: v.ownerNote,
      rescheduled_date: v.rescheduledDate?.toISOString() ?? null,
      created_at: v.createdAt.toISOString(),
    })));
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const body = await req.json();
    const validation = validate(createVisitSchema, body);
    if (!validation.success) return validation.response;

    const { property_id, proposed_date, note } = validation.data;

    const property = await prisma.property.findUnique({ where: { id: property_id } });
    if (!property) throw new ApiError('Property not found', 404);
    if (!property.isAvailable) throw new ApiError('Property is not available');

    const date = new Date(proposed_date);
    if (isNaN(date.getTime())) throw new ApiError('Invalid date format');
    if (date < new Date()) throw new ApiError('Visit date must be in the future');

    // Check for existing pending/accepted visit from this user for this property
    const existing = await prisma.visit.findFirst({
      where: {
        propertyId: property_id,
        userId: user.id,
        status: { in: ['pending', 'accepted'] },
      },
    });
    if (existing) throw new ApiError('You already have an active visit request for this property', 409);

    const visit = await prisma.visit.create({
      data: {
        propertyId: property_id,
        userId: user.id,
        proposedDate: date,
        note,
      },
    });

    await logActivity(user.id, 'add', 'visit', `Requested visit for "${property.title}"`);

    await prisma.notification.create({
      data: {
        userId: property.ownerId,
        title: 'New Visit Request',
        message: `${user.name} wants to visit "${property.title}" on ${date.toLocaleDateString()}`,
        type: 'booking',
        link: '/bookings',
      },
    });

    return success({
      id: visit.id,
      property_id: visit.propertyId,
      proposed_date: visit.proposedDate.toISOString(),
      status: visit.status,
      created_at: visit.createdAt.toISOString(),
    }, 201);
  } catch (err) {
    return handleError(err);
  }
}
