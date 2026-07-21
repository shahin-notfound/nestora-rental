import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError, requireAuth } from '@/lib/api-utils';

// Check if property is wishlisted
export async function GET(req: NextRequest, { params }: { params: Promise<{ propertyId: string }> }) {
  try {
    const user = await requireAuth(req);
    const { propertyId } = await params;

    const wishlist = await prisma.wishlist.findUnique({
      where: { userId_propertyId: { userId: user.id, propertyId } },
    });

    return success({ wishlisted: !!wishlist });
  } catch (err) {
    return handleError(err);
  }
}

// Toggle wishlist
export async function POST(req: NextRequest, { params }: { params: Promise<{ propertyId: string }> }) {
  try {
    const user = await requireAuth(req);
    const { propertyId } = await params;

    const existing = await prisma.wishlist.findUnique({
      where: { userId_propertyId: { userId: user.id, propertyId } },
    });

    if (existing) {
      await prisma.wishlist.delete({
        where: { userId_propertyId: { userId: user.id, propertyId } },
      });
      return success({ wishlisted: false, message: 'Removed from wishlist' });
    }

    await prisma.wishlist.create({
      data: { userId: user.id, propertyId },
    });

    return success({ wishlisted: true, message: 'Added to wishlist' }, 201);
  } catch (err) {
    return handleError(err);
  }
}
