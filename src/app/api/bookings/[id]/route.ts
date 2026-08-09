import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError, requireAuth, logActivity, ApiError, validate } from '@/lib/api-utils';
import { updateBookingStatusSchema } from '@/server/validations/booking.schema';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await requireAuth(req);

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        property: { select: { id: true, title: true, address: true, price: true } },
        user: { select: { id: true, name: true, phone: true } },
      },
    });

    if (!booking) throw new ApiError('Booking not found', 404);

    return success({
      id: booking.id, property_id: booking.propertyId, user_id: booking.userId,
      user_name: booking.user.name, user_phone: booking.user.phone,
      property_title: booking.property.title, property_address: booking.property.address,
      start_date: booking.startDate.toISOString(), end_date: booking.endDate.toISOString(),
      status: booking.status, total_price: Number(booking.totalPrice), note: booking.note,
      cancellation_reason: booking.cancellationReason,
      cancelled_by: booking.cancelledBy,
      confirmed_at: booking.confirmedAt?.toISOString() ?? null,
      cancelled_at: booking.cancelledAt?.toISOString() ?? null,
      completed_at: booking.completedAt?.toISOString() ?? null,
      created_at: booking.createdAt.toISOString(),
    });
  } catch (err) {
    return handleError(err);
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireAuth(req);
    const body = await req.json();
    const validation = validate(updateBookingStatusSchema, body);
    if (!validation.success) return validation.response;

    const { status, cancellation_reason } = validation.data;

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: { property: { select: { ownerId: true, title: true } } },
    });

    if (!booking) throw new ApiError('Booking not found', 404);

    const isOwner = booking.property.ownerId === user.id;
    const isBooker = booking.userId === user.id;
    const isAdmin = user.role === 'admin';

    if (!isOwner && !isBooker && !isAdmin) {
      throw new ApiError('Not authorized', 403);
    }

    // Validate state transitions
    if (booking.status === 'cancelled' || booking.status === 'completed') {
      throw new ApiError(`Cannot update a ${booking.status} booking`);
    }
    if (status === 'confirmed' && !isOwner && !isAdmin) {
      throw new ApiError('Only property owner can confirm bookings', 403);
    }
    if (status === 'completed' && !isOwner && !isAdmin) {
      throw new ApiError('Only property owner can complete bookings', 403);
    }

    const updateData: any = { status };
    if (status === 'confirmed') updateData.confirmedAt = new Date();
    if (status === 'cancelled') {
      updateData.cancelledAt = new Date();
      updateData.cancelledBy = user.id;
      if (cancellation_reason) updateData.cancellationReason = cancellation_reason;
    }
    if (status === 'completed') updateData.completedAt = new Date();

    const updated = await prisma.booking.update({ where: { id }, data: updateData });

    // Keep the property's availability in sync with its tenancy. Once a booking
    // is confirmed or completed the property counts as rented: it drops off the
    // browse listing and appears under Rented instead. Only a cancellation can
    // release it, and then only if no other confirmed/completed booking remains.
    if (status === 'confirmed' || status === 'completed') {
      await prisma.property.update({
        where: { id: booking.propertyId },
        data: { isAvailable: false },
      });
    } else if (status === 'cancelled') {
      const stillRented = await prisma.booking.findFirst({
        where: {
          propertyId: booking.propertyId,
          status: { in: ['confirmed', 'completed'] },
        },
        select: { id: true },
      });
      if (!stillRented) {
        await prisma.property.update({
          where: { id: booking.propertyId },
          data: { isAvailable: true },
        });
      }
    }

    await logActivity(user.id, 'update', 'booking', `Updated booking for "${booking.property.title}" to ${status}`);

    // Notify the other party
    const notifyUserId = isOwner || isAdmin ? booking.userId : booking.property.ownerId;
    const statusLabel = status === 'confirmed' ? 'confirmed' : status === 'cancelled' ? 'cancelled' : 'completed';
    await prisma.notification.create({
      data: {
        userId: notifyUserId,
        title: `Booking ${statusLabel}`,
        message: `Your booking for "${booking.property.title}" has been ${statusLabel}${cancellation_reason ? `. Reason: ${cancellation_reason}` : ''}`,
        type: 'booking',
        link: '/bookings',
      },
    });

    return success({
      id: updated.id, status: updated.status,
    });
  } catch (err) {
    return handleError(err);
  }
}
