import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError, requireAuth, ApiError } from '@/lib/api-utils';
import { getMonthsSpanned } from '@/lib/utils';

// GET /api/payments/[id]/invoice — Get invoice data for a payment
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireAuth(req);

    const payment = await prisma.payment.findUnique({
      where: { id },
      include: {
        booking: {
          select: {
            id: true, startDate: true, endDate: true, totalPrice: true,
            property: {
              select: {
                id: true, title: true, address: true, type: true, price: true,
                owner: { select: { name: true, email: true, phone: true } },
              },
            },
            user: { select: { id: true, name: true, email: true, phone: true } },
          },
        },
      },
    });

    if (!payment) throw new ApiError('Payment not found', 404);
    if (payment.status !== 'completed' && payment.status !== 'refunded') {
      throw new ApiError('Invoice only available for completed payments');
    }

    // Authorization
    const isPayee = payment.userId === user.id;
    const isOwner = payment.booking.property.owner !== undefined;
    if (!isPayee && user.role !== 'admin') {
      const prop = await prisma.property.findFirst({
        where: { id: payment.booking.property.id, ownerId: user.id },
      });
      if (!prop) throw new ApiError('Not authorized', 403);
    }

    const startDate = payment.booking.startDate;
    const endDate = payment.booking.endDate;
    const months = getMonthsSpanned(startDate, endDate);
    const pricePerMonth = Number(payment.booking.property.price);

    return success({
      invoice_number: payment.invoiceNumber,
      date: payment.paidAt?.toISOString() ?? payment.createdAt.toISOString(),
      status: payment.status,
      payment_method: payment.method,
      transaction_id: payment.transactionId,
      // Renter info
      renter: {
        name: payment.booking.user.name,
        email: payment.booking.user.email,
        phone: payment.booking.user.phone,
      },
      // Owner info
      owner: {
        name: payment.booking.property.owner.name,
        email: payment.booking.property.owner.email,
        phone: payment.booking.property.owner.phone,
      },
      // Property
      property: {
        title: payment.booking.property.title,
        address: payment.booking.property.address,
        type: payment.booking.property.type,
      },
      // Booking details
      booking: {
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString(),
        months,
        price_per_month: pricePerMonth,
      },
      // Amounts
      subtotal: pricePerMonth * months,
      total: Number(payment.amount),
      refunded: payment.status === 'refunded',
      refund_reason: payment.refundReason,
    });
  } catch (err) {
    return handleError(err);
  }
}
