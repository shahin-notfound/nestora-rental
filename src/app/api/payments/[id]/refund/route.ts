import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError, requireAuth, logActivity, ApiError, validate } from '@/lib/api-utils';
import { refundPaymentSchema } from '@/server/validations/payment.schema';

// POST /api/payments/[id]/refund — Refund a completed payment (owner/admin)
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireAuth(req);
    const body = await req.json();
    const validation = validate(refundPaymentSchema, body);
    if (!validation.success) return validation.response;

    const { reason } = validation.data;

    const payment = await prisma.payment.findUnique({
      where: { id },
      include: {
        booking: {
          select: { property: { select: { ownerId: true, title: true } }, userId: true },
        },
      },
    });

    if (!payment) throw new ApiError('Payment not found', 404);
    if (payment.status !== 'completed') throw new ApiError('Only completed payments can be refunded');

    const isOwner = payment.booking.property.ownerId === user.id;
    if (!isOwner && user.role !== 'admin') {
      throw new ApiError('Only the property owner or admin can issue refunds', 403);
    }

    await prisma.payment.update({
      where: { id },
      data: {
        status: 'refunded',
        refundedAt: new Date(),
        refundReason: reason,
      },
    });

    await logActivity(user.id, 'update', 'payment', `Refunded ৳${Number(payment.amount)} for "${payment.booking.property.title}": ${reason}`);

    await prisma.notification.create({
      data: {
        userId: payment.booking.userId,
        title: 'Payment Refunded',
        message: `Your payment of ৳${Number(payment.amount)} for "${payment.booking.property.title}" has been refunded. Reason: ${reason}`,
        type: 'booking',
        link: '/payments',
      },
    });

    return success({ message: 'Payment refunded' });
  } catch (err) {
    return handleError(err);
  }
}
