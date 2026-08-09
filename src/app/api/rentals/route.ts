import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError, requireAuth } from '@/lib/api-utils';
import { getMonthsSpanned } from '@/lib/utils';

// GET /api/rentals — rented properties, role-aware. A booking counts as rented
// once it is confirmed (tenancy running) or completed (tenancy finished);
// cancelled and pending bookings are not rentals.
// Owner  -> properties they rent out, with the tenant.
// Renter -> properties they rent, with the owner.
// Admin  -> every rental.
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);

    const rented = { status: { in: ['confirmed', 'completed'] } };
    const where =
      user.role === 'admin'
        ? rented
        : user.role === 'owner'
          ? { ...rented, property: { ownerId: user.id } }
          : { ...rented, userId: user.id };

    const rentals = await prisma.booking.findMany({
      where,
      include: {
        property: {
          select: {
            id: true,
            title: true,
            address: true,
            price: true,
            type: true,
            bedrooms: true,
            bathrooms: true,
            images: { select: { imageUrl: true, isPrimary: true } },
            owner: { select: { id: true, name: true, phone: true, avatarUrl: true } },
          },
        },
        user: { select: { id: true, name: true, phone: true, avatarUrl: true } },
      },
      orderBy: { startDate: 'asc' },
    });

    return success(
      rentals.map((b) => {
        const primary = b.property.images.find((i) => i.isPrimary) ?? b.property.images[0];
        return {
          id: b.id,
          status: b.status,
          property_id: b.property.id,
          property_title: b.property.title,
          property_address: b.property.address,
          property_type: b.property.type,
          property_image: primary?.imageUrl ?? null,
          bedrooms: b.property.bedrooms,
          bathrooms: b.property.bathrooms,
          price_per_month: Number(b.property.price),
          months: getMonthsSpanned(b.startDate, b.endDate),
          start_date: b.startDate.toISOString(),
          end_date: b.endDate.toISOString(),
          total_price: Number(b.totalPrice),
          confirmed_at: b.confirmedAt?.toISOString() ?? null,
          owner_id: b.property.owner.id,
          owner_name: b.property.owner.name,
          owner_phone: b.property.owner.phone,
          owner_avatar: b.property.owner.avatarUrl,
          renter_id: b.user.id,
          renter_name: b.user.name,
          renter_phone: b.user.phone,
          renter_avatar: b.user.avatarUrl,
        };
      }),
    );
  } catch (err) {
    return handleError(err);
  }
}
