import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError, requireOwnerOrAdmin, logActivity, ApiError, validate } from '@/lib/api-utils';
import { updatePropertySchema } from '@/server/validations/property.schema';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const property = await prisma.property.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true, email: true, avatarUrl: true, phone: true, idVerified: true } },
        region: { select: { id: true, name: true } },
        areaRel: {
          select: {
            id: true, name: true,
            upazila: {
              select: {
                id: true, name: true,
                district: {
                  select: {
                    id: true, name: true,
                    division: { select: { id: true, name: true } },
                  },
                },
              },
            },
          },
        },
        images: { orderBy: { isPrimary: 'desc' } },
        reviews: {
          include: { user: { select: { id: true, name: true, avatarUrl: true } } },
          orderBy: { createdAt: 'desc' },
        },
        _count: { select: { reviews: true, wishlists: true } },
      },
    });

    if (!property) throw new ApiError('Property not found', 404);

    // Increment view count (fire and forget)
    prisma.property.update({
      where: { id },
      data: { viewCount: { increment: 1 } },
    }).catch(() => {});

    return success({
      id: property.id, title: property.title, description: property.description,
      price: Number(property.price), address: property.address, type: property.type,
      bedrooms: property.bedrooms, bathrooms: property.bathrooms,
      area: property.area ? Number(property.area) : null,
      floor: property.floor, total_floors: property.totalFloors,
      is_available: property.isAvailable, is_verified: property.isVerified,
      view_count: property.viewCount,
      // Preferences
      is_furnished: property.isFurnished,
      family_friendly: property.familyFriendly,
      bachelor_friendly: property.bachelorFriendly,
      female_friendly: property.femaleFriendly,
      pet_friendly: property.petFriendly,
      // Amenities
      has_parking: property.hasParking,
      has_lift: property.hasLift,
      has_balcony: property.hasBalcony,
      has_generator: property.hasGenerator,
      has_internet: property.hasInternet,
      has_gas: property.hasGas,
      has_security: property.hasSecurity,
      has_cctv: property.hasCCTV,
      has_ac: property.hasAC,
      has_geyser: property.hasGeyser,
      // Relations
      owner_id: property.ownerId,
      owner_name: property.owner.name,
      owner_email: property.owner.email,
      owner_avatar: property.owner.avatarUrl,
      owner_phone: property.owner.phone,
      owner_verified: property.owner.idVerified,
      region_id: property.regionId,
      region_name: property.region?.name ?? null,
      area_id: property.areaId,
      location: property.areaRel ? {
        area: property.areaRel.name,
        upazila: property.areaRel.upazila.name,
        district: property.areaRel.upazila.district.name,
        division: property.areaRel.upazila.district.division.name,
      } : null,
      review_count: property._count.reviews,
      wishlist_count: property._count.wishlists,
      images: property.images.map((i: any) => ({
        id: i.id, property_id: i.propertyId, image_url: i.imageUrl,
        is_primary: i.isPrimary, created_at: i.createdAt.toISOString(),
      })),
      reviews: property.reviews.map((r: any) => ({
        id: r.id, property_id: r.propertyId, user_id: r.userId,
        user_name: r.user.name, user_avatar: r.user.avatarUrl,
        rating: r.rating, comment: r.comment,
        created_at: r.createdAt.toISOString(),
      })),
      created_at: property.createdAt.toISOString(),
      updated_at: property.updatedAt.toISOString(),
    });
  } catch (err) {
    return handleError(err);
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireOwnerOrAdmin(req);
    const body = await req.json();
    const validation = validate(updatePropertySchema, body);
    if (!validation.success) return validation.response;

    const data = validation.data;

    const property = await prisma.property.findUnique({ where: { id } });
    if (!property) throw new ApiError('Property not found', 404);
    if (property.ownerId !== user.id && user.role !== 'admin') {
      throw new ApiError('Not authorized', 403);
    }

    const fieldMap: Record<string, string> = {
      title: 'title', description: 'description', price: 'price', address: 'address',
      type: 'type', bedrooms: 'bedrooms', bathrooms: 'bathrooms', area: 'area',
      floor: 'floor', total_floors: 'totalFloors',
      region_id: 'regionId', area_id: 'areaId', is_available: 'isAvailable',
      is_furnished: 'isFurnished', family_friendly: 'familyFriendly',
      bachelor_friendly: 'bachelorFriendly', female_friendly: 'femaleFriendly',
      pet_friendly: 'petFriendly', has_parking: 'hasParking', has_lift: 'hasLift',
      has_balcony: 'hasBalcony', has_generator: 'hasGenerator', has_internet: 'hasInternet',
      has_gas: 'hasGas', has_security: 'hasSecurity', has_cctv: 'hasCCTV',
      has_ac: 'hasAC', has_geyser: 'hasGeyser',
    };

    const updateData: Record<string, unknown> = {};
    for (const [apiKey, prismaKey] of Object.entries(fieldMap)) {
      if ((data as any)[apiKey] !== undefined) {
        updateData[prismaKey] = (data as any)[apiKey];
      }
    }

    const updated = await prisma.property.update({ where: { id }, data: updateData });
    await logActivity(user.id, 'update', 'property', `Updated property "${updated.title}"`);

    return success({ id: updated.id, message: 'Property updated' });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireOwnerOrAdmin(req);

    const property = await prisma.property.findUnique({ where: { id } });
    if (!property) throw new ApiError('Property not found', 404);
    if (property.ownerId !== user.id && user.role !== 'admin') {
      throw new ApiError('Not authorized', 403);
    }

    await prisma.property.delete({ where: { id } });
    await logActivity(user.id, 'delete', 'property', `Deleted property "${property.title}"`);

    return success({ message: 'Property deleted' });
  } catch (err) {
    return handleError(err);
  }
}
