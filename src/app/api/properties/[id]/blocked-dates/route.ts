import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError, requireAuth, requireOwnerOrAdmin, ApiError, validate } from '@/lib/api-utils';
import { createBlockedDateSchema } from '@/server/validations/visit.schema';

// Get blocked dates + booked dates for a property
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;

    const [blockedDates, bookings] = await Promise.all([
      prisma.blockedDate.findMany({
        where: { propertyId: id },
        orderBy: { startDate: 'asc' },
      }),
      prisma.booking.findMany({
        where: {
          propertyId: id,
          status: { in: ['pending', 'confirmed'] },
        },
        select: { startDate: true, endDate: true, status: true },
        orderBy: { startDate: 'asc' },
      }),
    ]);

    return success({
      blocked: blockedDates.map((d) => ({
        id: d.id,
        start_date: d.startDate.toISOString(),
        end_date: d.endDate.toISOString(),
        reason: d.reason,
      })),
      booked: bookings.map((b) => ({
        start_date: b.startDate.toISOString(),
        end_date: b.endDate.toISOString(),
        status: b.status,
      })),
    });
  } catch (err) {
    return handleError(err);
  }
}

// Owner blocks dates
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireOwnerOrAdmin(req);
    const body = await req.json();
    const validation = validate(createBlockedDateSchema, body);
    if (!validation.success) return validation.response;

    const property = await prisma.property.findUnique({ where: { id } });
    if (!property) throw new ApiError('Property not found', 404);
    if (property.ownerId !== user.id && user.role !== 'admin') {
      throw new ApiError('Not authorized', 403);
    }

    const start = new Date(validation.data.start_date);
    const end = new Date(validation.data.end_date);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) throw new ApiError('Invalid date format');
    if (end <= start) throw new ApiError('End date must be after start date');

    const blocked = await prisma.blockedDate.create({
      data: {
        propertyId: id,
        startDate: start,
        endDate: end,
        reason: validation.data.reason,
      },
    });

    return success({
      id: blocked.id,
      start_date: blocked.startDate.toISOString(),
      end_date: blocked.endDate.toISOString(),
      reason: blocked.reason,
    }, 201);
  } catch (err) {
    return handleError(err);
  }
}

// Delete a blocked date
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: propertyId } = await params;
    const user = await requireOwnerOrAdmin(req);
    const { searchParams } = new URL(req.url);
    const blockedId = searchParams.get('blockedId');
    if (!blockedId) throw new ApiError('blockedId query parameter required', 400);

    const blocked = await prisma.blockedDate.findUnique({
      where: { id: blockedId },
      include: { property: { select: { ownerId: true } } },
    });

    if (!blocked || blocked.propertyId !== propertyId) throw new ApiError('Blocked date not found', 404);
    if (blocked.property.ownerId !== user.id && user.role !== 'admin') {
      throw new ApiError('Not authorized', 403);
    }

    await prisma.blockedDate.delete({ where: { id: blockedId } });
    return success({ message: 'Blocked date removed' });
  } catch (err) {
    return handleError(err);
  }
}
