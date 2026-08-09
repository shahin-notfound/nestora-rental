import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError, requireAuth, logActivity, ApiError, validate } from '@/lib/api-utils';
import { createBookingSchema } from '@/server/validations/booking.schema';
import { getMonthsSpanned } from '@/lib/utils';

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);

    const where = user.role === 'admin'
      ? {}
      : user.role === 'owner'
        ? { property: { ownerId: user.id } }
        : { userId: user.id };

    const bookings = await prisma.booking.findMany({
      where,
      include: {
        property: { select: { id: true, title: true, address: true } },
        user: { select: { id: true, name: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return success(bookings.map((b: any) => ({
      id: b.id, property_id: b.propertyId, user_id: b.userId,
      user_name: b.user.name, user_phone: b.user.phone,
      property_title: b.property.title, property_address: b.property.address,
      start_date: b.startDate.toISOString(), end_date: b.endDate.toISOString(),
      status: b.status, total_price: Number(b.totalPrice), note: b.note,
      cancellation_reason: b.cancellationReason,
      cancelled_by: b.cancelledBy,
      confirmed_at: b.confirmedAt?.toISOString() ?? null,
      cancelled_at: b.cancelledAt?.toISOString() ?? null,
      completed_at: b.completedAt?.toISOString() ?? null,
      created_at: b.createdAt.toISOString(),
    })));
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const body = await req.json();
    const validation = validate(createBookingSchema, body);
    if (!validation.success) return validation.response;

    const { property_id, start_date, end_date, note } = validation.data;

    const property = await prisma.property.findUnique({ where: { id: property_id } });
    if (!property) throw new ApiError('Property not found', 404);
    if (!property.isAvailable) throw new ApiError('Property is not available');

    const start = new Date(start_date);
    const end = new Date(end_date);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) throw new ApiError('Invalid date format');

    if (end.getTime() <= start.getTime()) throw new ApiError('End date must be after start date');

    // Rent is billed per calendar month; a partial month counts as a full month.
    const months = getMonthsSpanned(start, end);

    // Check for overlapping bookings
    const overlap = await prisma.booking.findFirst({
      where: {
        propertyId: property_id,
        status: { in: ['pending', 'confirmed'] },
        startDate: { lt: end },
        endDate: { gt: start },
      },
    });
    if (overlap) throw new ApiError('Selected dates overlap with an existing booking', 409);

    // Check for blocked dates
    const blocked = await prisma.blockedDate.findFirst({
      where: {
        propertyId: property_id,
        startDate: { lt: end },
        endDate: { gt: start },
      },
    });
    if (blocked) throw new ApiError('Selected dates include blocked/unavailable dates', 409);

    const totalPrice = Number(property.price) * months;

    const booking = await prisma.booking.create({
      data: {
        propertyId: property_id, userId: user.id,
        startDate: start, endDate: end,
        totalPrice, note,
      },
    });

    await logActivity(user.id, 'add', 'booking', `Booked "${property.title}"`);

    await prisma.notification.create({
      data: {
        userId: property.ownerId,
        title: 'New Booking Request',
        message: `${user.name} requested to book "${property.title}" from ${start_date} to ${end_date}`,
        type: 'booking',
        link: '/bookings',
      },
    });

    return success({
      id: booking.id, property_id: booking.propertyId, user_id: booking.userId,
      start_date: booking.startDate.toISOString(), end_date: booking.endDate.toISOString(),
      status: booking.status, total_price: Number(booking.totalPrice), note: booking.note,
      created_at: booking.createdAt.toISOString(),
    }, 201);
  } catch (err) {
    return handleError(err);
  }
}
