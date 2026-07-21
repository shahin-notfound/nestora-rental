import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError, requireAuth, logActivity, ApiError, validate } from '@/lib/api-utils';
import { createPaymentSchema } from '@/server/validations/payment.schema';

function generateInvoiceNumber(): string {
  const date = new Date();
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `INV-${y}${m}${d}-${rand}`;
}

// GET /api/payments — List user's payments
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);

    const where = user.role === 'admin'
      ? {}
      : user.role === 'owner'
        ? { booking: { property: { ownerId: user.id } } }
        : { userId: user.id };

    const payments = await prisma.payment.findMany({
      where,
      include: {
        booking: {
          select: {
            id: true, startDate: true, endDate: true,
            property: { select: { title: true } },
          },
        },
        user: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return success(payments.map((p: any) => ({
      id: p.id,
      booking_id: p.bookingId,
      user_id: p.userId,
      user_name: p.user.name,
      amount: Number(p.amount),
      method: p.method,
      status: p.status,
      transaction_id: p.transactionId,
      paid_at: p.paidAt?.toISOString() ?? null,
      refunded_at: p.refundedAt?.toISOString() ?? null,
      refund_reason: p.refundReason,
      invoice_number: p.invoiceNumber,
      property_title: p.booking.property.title,
      start_date: p.booking.startDate.toISOString(),
      end_date: p.booking.endDate.toISOString(),
      created_at: p.createdAt.toISOString(),
    })));
  } catch (err) {
    return handleError(err);
  }
}

// POST /api/payments — Create a payment for a confirmed booking
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const body = await req.json();
    const validation = validate(createPaymentSchema, body);
    if (!validation.success) return validation.response;

    const { booking_id, method, transaction_id } = validation.data;

    const booking = await prisma.booking.findUnique({
      where: { id: booking_id },
      include: { property: { select: { title: true, ownerId: true } } },
    });

    if (!booking) throw new ApiError('Booking not found', 404);
    if (booking.userId !== user.id && user.role !== 'admin') {
      throw new ApiError('Not authorized', 403);
    }
    if (booking.status !== 'confirmed') {
      throw new ApiError('Payment can only be made for confirmed bookings');
    }

    // Check if payment already exists
    const existingPayment = await prisma.payment.findFirst({
      where: { bookingId: booking_id, status: { in: ['completed', 'pending'] } },
    });
    if (existingPayment) throw new ApiError('Payment already exists for this booking');

    const invoiceNumber = generateInvoiceNumber();

    // For bKash/Nagad/Rocket with transaction_id, auto-complete
    // For SSLCommerz, would redirect to gateway (simulated here)
    // For cash, stays pending until owner confirms
    const autoComplete = ['bkash', 'nagad', 'rocket', 'sslcommerz'].includes(method) && transaction_id;

    const payment = await prisma.payment.create({
      data: {
        bookingId: booking_id,
        userId: user.id,
        amount: booking.totalPrice,
        method,
        transactionId: transaction_id,
        invoiceNumber,
        status: autoComplete ? 'completed' : 'pending',
        paidAt: autoComplete ? new Date() : null,
      },
    });

    await logActivity(user.id, 'add', 'payment', `Payment of ৳${Number(booking.totalPrice)} via ${method} for "${booking.property.title}"`);

    // Notify owner
    await prisma.notification.create({
      data: {
        userId: booking.property.ownerId,
        title: 'Payment Received',
        message: `${user.name} paid ৳${Number(booking.totalPrice)} via ${method} for "${booking.property.title}"`,
        type: 'booking',
        link: '/payments',
      },
    });

    return success({
      id: payment.id,
      booking_id: payment.bookingId,
      amount: Number(payment.amount),
      method: payment.method,
      status: payment.status,
      transaction_id: payment.transactionId,
      invoice_number: payment.invoiceNumber,
      paid_at: payment.paidAt?.toISOString() ?? null,
      created_at: payment.createdAt.toISOString(),
    }, 201);
  } catch (err) {
    return handleError(err);
  }
}
