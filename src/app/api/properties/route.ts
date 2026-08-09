import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, successPaginated, handleError, requireOwnerOrAdmin, getAuthUser, logActivity, validate } from '@/lib/api-utils';
import { createPropertySchema, propertyQuerySchema } from '@/server/validations/property.schema';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const params = Object.fromEntries(searchParams.entries());

    const validation = validate(propertyQuerySchema, params);
    if (!validation.success) return validation.response;

    const q = validation.data;
    const skip = (q.page - 1) * q.limit;

    // Build where clause
    const where: any = {};

    // Admins audit the whole catalogue, so rented properties stay visible to
    // them. Everyone else browses available listings only.
    const viewer = await getAuthUser(req);
    const isAdmin = viewer?.role === 'admin';

    if (q.owner_id) {
      where.ownerId = q.owner_id;
    } else if (!isAdmin) {
      where.isAvailable = true;
    }

    // Text search
    if (q.search) {
      where.OR = [
        { title: { contains: q.search } },
        { address: { contains: q.search } },
        { description: { contains: q.search } },
      ];
    }

    // Location filters
    if (q.area_id) {
      where.areaId = q.area_id;
    } else if (q.upazila_id) {
      where.areaRel = { upazilaId: q.upazila_id };
    } else if (q.district_id) {
      where.areaRel = { upazila: { districtId: q.district_id } };
    } else if (q.division_id) {
      where.areaRel = { upazila: { district: { divisionId: q.division_id } } };
    }

    if (q.region_id) where.regionId = q.region_id;
    if (q.type) where.type = q.type;

    // Price range
    if (q.min_price !== undefined || q.max_price !== undefined) {
      where.price = {};
      if (q.min_price !== undefined) where.price.gte = q.min_price;
      if (q.max_price !== undefined) where.price.lte = q.max_price;
    }

    // Bedrooms/bathrooms (minimum)
    if (q.bedrooms !== undefined) where.bedrooms = { gte: q.bedrooms };
    if (q.bathrooms !== undefined) where.bathrooms = { gte: q.bathrooms };

    // Boolean amenity/preference filters
    const booleanFilters = [
      'is_furnished', 'family_friendly', 'bachelor_friendly', 'female_friendly', 'pet_friendly',
      'has_parking', 'has_lift', 'has_balcony', 'has_generator', 'has_internet',
      'has_gas', 'has_security', 'has_cctv', 'has_ac', 'has_geyser',
    ] as const;

    const fieldMap: Record<string, string> = {
      is_furnished: 'isFurnished',
      family_friendly: 'familyFriendly',
      bachelor_friendly: 'bachelorFriendly',
      female_friendly: 'femaleFriendly',
      pet_friendly: 'petFriendly',
      has_parking: 'hasParking',
      has_lift: 'hasLift',
      has_balcony: 'hasBalcony',
      has_generator: 'hasGenerator',
      has_internet: 'hasInternet',
      has_gas: 'hasGas',
      has_security: 'hasSecurity',
      has_cctv: 'hasCCTV',
      has_ac: 'hasAC',
      has_geyser: 'hasGeyser',
    };

    for (const key of booleanFilters) {
      const val = q[key];
      if (val === 'true') where[fieldMap[key]] = true;
      if (val === 'false') where[fieldMap[key]] = false;
    }

    // Sort
    const orderBy: any =
      q.sort === 'price_asc' ? { price: 'asc' } :
      q.sort === 'price_desc' ? { price: 'desc' } :
      q.sort === 'popular' ? { viewCount: 'desc' } :
      { createdAt: 'desc' };

    const [properties, total] = await Promise.all([
      prisma.property.findMany({
        where,
        include: {
          owner: { select: { id: true, name: true, email: true, phone: true, idVerified: true } },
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
          images: true,
          // Used to tell a rented property apart from one the owner simply
          // switched off, so the listing badge can say which it is.
          bookings: {
            where: { status: { in: ['confirmed', 'completed'] } },
            select: { status: true },
          },
          _count: { select: { reviews: true } },
        },
        orderBy,
        skip,
        take: q.limit,
      }),
      prisma.property.count({ where }),
    ]);

    const data = properties.map((p: any) => ({
      id: p.id, title: p.title, description: p.description,
      price: Number(p.price), address: p.address, type: p.type,
      bedrooms: p.bedrooms, bathrooms: p.bathrooms,
      area: p.area ? Number(p.area) : null,
      floor: p.floor, total_floors: p.totalFloors,
      is_available: p.isAvailable, is_verified: p.isVerified, view_count: p.viewCount,
      // Amenities
      is_furnished: p.isFurnished,
      family_friendly: p.familyFriendly,
      bachelor_friendly: p.bachelorFriendly,
      female_friendly: p.femaleFriendly,
      pet_friendly: p.petFriendly,
      has_parking: p.hasParking,
      has_lift: p.hasLift,
      has_balcony: p.hasBalcony,
      has_generator: p.hasGenerator,
      has_internet: p.hasInternet,
      has_gas: p.hasGas,
      has_security: p.hasSecurity,
      has_cctv: p.hasCCTV,
      has_ac: p.hasAC,
      has_geyser: p.hasGeyser,
      // Relations
      owner_id: p.ownerId, owner_name: p.owner.name, owner_email: p.owner.email, owner_phone: p.owner.phone, owner_verified: p.owner.idVerified,
      region_id: p.regionId, region_name: p.region?.name ?? null,
      area_id: p.areaId,
      location: p.areaRel ? {
        area: p.areaRel.name,
        upazila: p.areaRel.upazila.name,
        district: p.areaRel.upazila.district.name,
        division: p.areaRel.upazila.district.division.name,
      } : null,
      review_count: p._count.reviews,
      // 'confirmed' = tenancy running, 'completed' = tenancy finished,
      // null = never rented (so an unavailable one was switched off by hand).
      rental_status: p.bookings.some((b: { status: string }) => b.status === 'confirmed')
        ? 'confirmed'
        : p.bookings.length
          ? 'completed'
          : null,
      images: p.images.map((i: any) => ({
        id: i.id, property_id: i.propertyId, image_url: i.imageUrl,
        is_primary: i.isPrimary, created_at: i.createdAt.toISOString(),
      })),
      created_at: p.createdAt.toISOString(), updated_at: p.updatedAt.toISOString(),
    }));

    return successPaginated(data, { page: q.page, limit: q.limit, total });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireOwnerOrAdmin(req);
    const body = await req.json();
    const validation = validate(createPropertySchema, body);
    if (!validation.success) return validation.response;

    const d = validation.data;

    const property = await prisma.property.create({
      data: {
        title: d.title,
        description: d.description,
        price: d.price,
        address: d.address,
        type: d.type || 'apartment',
        bedrooms: d.bedrooms || 0,
        bathrooms: d.bathrooms || 0,
        area: d.area,
        floor: d.floor,
        totalFloors: d.total_floors,
        regionId: d.region_id,
        areaId: d.area_id,
        ownerId: user.id,
        // Preferences
        isFurnished: d.is_furnished ?? false,
        familyFriendly: d.family_friendly ?? true,
        bachelorFriendly: d.bachelor_friendly ?? false,
        femaleFriendly: d.female_friendly ?? false,
        petFriendly: d.pet_friendly ?? false,
        // Amenities
        hasParking: d.has_parking ?? false,
        hasLift: d.has_lift ?? false,
        hasBalcony: d.has_balcony ?? false,
        hasGenerator: d.has_generator ?? false,
        hasInternet: d.has_internet ?? false,
        hasGas: d.has_gas ?? false,
        hasSecurity: d.has_security ?? false,
        hasCCTV: d.has_cctv ?? false,
        hasAC: d.has_ac ?? false,
        hasGeyser: d.has_geyser ?? false,
      },
    });

    await logActivity(user.id, 'add', 'property', `Created property "${d.title}"`);

    return success({
      id: property.id, title: property.title,
      created_at: property.createdAt.toISOString(),
    }, 201);
  } catch (err) {
    return handleError(err);
  }
}
