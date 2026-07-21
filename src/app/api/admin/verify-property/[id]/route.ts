import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError, requireAdmin, validate, ApiError, logActivity } from '@/lib/api-utils';
import { adminVerifyPropertySchema } from '@/server/validations/verification.schema';

// PATCH /api/admin/verify-property/[id] — Approve or reject property verification
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const admin = await requireAdmin(req);
    const body = await req.json();
    const validation = validate(adminVerifyPropertySchema, body);
    if (!validation.success) return validation.response;

    const { action } = validation.data;

    const property = await prisma.property.findUnique({
      where: { id },
      include: { owner: { select: { id: true, name: true } } },
    });
    if (!property) throw new ApiError('Property not found', 404);

    if (action === 'approve') {
      await prisma.property.update({
        where: { id },
        data: {
          isVerified: true,
          verifiedAt: new Date(),
          verifiedBy: admin.id,
        },
      });

      await prisma.notification.create({
        data: {
          userId: property.ownerId,
          title: 'Property Verified',
          message: `Your property "${property.title}" has been verified and now displays a verified badge.`,
          type: 'system',
          link: `/properties/${id}`,
        },
      });
    } else {
      await prisma.property.update({
        where: { id },
        data: { isVerified: false, verifiedAt: null, verifiedBy: null },
      });

      await prisma.notification.create({
        data: {
          userId: property.ownerId,
          title: 'Property Verification Rejected',
          message: `Your property "${property.title}" did not pass verification. Please review and update the listing.`,
          type: 'system',
          link: `/properties/${id}`,
        },
      });
    }

    await logActivity(admin.id, 'update', 'verification', `${action === 'approve' ? 'Verified' : 'Rejected'} property "${property.title}"`);

    return success({ message: `Property ${action === 'approve' ? 'verified' : 'rejected'}` });
  } catch (err) {
    return handleError(err);
  }
}
