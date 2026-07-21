import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, successPaginated, handleError, requireAuth } from '@/lib/api-utils';

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const { searchParams } = new URL(req.url);
    const page = Number(searchParams.get('page') || '1');
    const limit = Number(searchParams.get('limit') || '12');
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.wishlist.findMany({
        where: { userId: user.id },
        include: {
          property: {
            include: {
              owner: { select: { id: true, name: true } },
              images: { take: 1, orderBy: { isPrimary: 'desc' } },
              areaRel: {
                select: {
                  name: true,
                  upazila: {
                    select: {
                      name: true,
                      district: { select: { name: true, division: { select: { name: true } } } },
                    },
                  },
                },
              },
              _count: { select: { reviews: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.wishlist.count({ where: { userId: user.id } }),
    ]);

    const data = items.map((w: any) => {
      const p = w.property;
      return {
        id: p.id, title: p.title, price: Number(p.price), address: p.address,
        type: p.type, bedrooms: p.bedrooms, bathrooms: p.bathrooms,
        area: p.area ? Number(p.area) : null,
        is_available: p.isAvailable,
        is_furnished: p.isFurnished,
        has_parking: p.hasParking, has_lift: p.hasLift, has_generator: p.hasGenerator,
        owner_id: p.ownerId, owner_name: p.owner.name,
        location: p.areaRel ? {
          area: p.areaRel.name,
          upazila: p.areaRel.upazila.name,
          district: p.areaRel.upazila.district.name,
          division: p.areaRel.upazila.district.division.name,
        } : null,
        review_count: p._count.reviews,
        images: p.images.map((i: any) => ({
          id: i.id, image_url: i.imageUrl, is_primary: i.isPrimary,
        })),
        wishlisted_at: w.createdAt.toISOString(),
      };
    });

    return successPaginated(data, { page, limit, total });
  } catch (err) {
    return handleError(err);
  }
}
