import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError, requireAuth, ApiError } from '@/lib/api-utils';

// GET /api/payments/[id] — Get payment details
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireAuth(req);

    const payment = await prisma.payment.findUnique({
      where: { id },
      include: {
        booking: {
          select: {
            id: true, startDate: true, endDate: true, totalPrice: true, status: true,
            property: { select: { id: true, title: true, address: true, type: true } },
            user: { select: { id: true, name: true, email: true, phone: true } },
          },
        },
        user: { select: { name: true, email: true } },
      },
    });

    if (!payment) throw new ApiError('Payment not found', 404);

    // Authorization check
    const isPayee = payment.userId === user.id;
    const isOwner = payment.booking.property !== undefined; // we check below
    if (!isPayee && user.role !== 'admin') {
      // Check if user is the property owner
      const prop = await prisma.property.findFirst({
        where: { id: payment.booking.property.id, ownerId: user.id },
      });
      if (!prop) throw new ApiError('Not authorized', 403);
    }

    return success({
      id: payment.id,
      booking_id: payment.bookingId,
      user_id: payment.userId,
      user_name: payment.user.name,
      user_email: payment.user.email,
      amount: Number(payment.amount),
      method: payment.method,
      status: payment.status,
      transaction_id: payment.transactionId,
      invoice_number: payment.invoiceNumber,
      paid_at: payment.paidAt?.toISOString() ?? null,
      refunded_at: payment.refundedAt?.toISOString() ?? null,
      refund_reason: payment.refundReason,
      booking: {
        id: payment.booking.id,
        start_date: payment.booking.startDate.toISOString(),
        end_date: payment.booking.endDate.toISOString(),
        total_price: Number(payment.booking.totalPrice),
        status: payment.booking.status,
        property_title: payment.booking.property.title,
        property_address: payment.booking.property.address,
        property_type: payment.booking.property.type,
        renter_name: payment.booking.user.name,
        renter_email: payment.booking.user.email,
        renter_phone: payment.booking.user.phone,
      },
      created_at: payment.createdAt.toISOString(),
    });
  } catch (err) {
    return handleError(err);
  }
}

// PATCH /api/payments/[id] — Owner/admin confirm cash payment
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireAuth(req);

    const payment = await prisma.payment.findUnique({
      where: { id },
      include: {
        booking: {
          select: { property: { select: { ownerId: true, title: true } }, userId: true },
        },
      },
    });

    if (!payment) throw new ApiError('Payment not found', 404);
    if (payment.status !== 'pending') throw new ApiError('Only pending payments can be confirmed');

    const isOwner = payment.booking.property.ownerId === user.id;
    if (!isOwner && user.role !== 'admin') {
      throw new ApiError('Only the property owner or admin can confirm payments', 403);
    }

    await prisma.payment.update({
      where: { id },
      data: { status: 'completed', paidAt: new Date() },
    });

    // Notify the renter
    await prisma.notification.create({
      data: {
        userId: payment.booking.userId,
        title: 'Payment Confirmed',
        message: `Your payment of ৳${Number(payment.amount)} for "${payment.booking.property.title}" has been confirmed.`,
        type: 'booking',
        link: '/payments',
      },
    });

    return success({ message: 'Payment confirmed' });
  } catch (err) {
    return handleError(err);
  }
}
