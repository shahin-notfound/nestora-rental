import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError, requireAdmin, validate, ApiError, logActivity } from '@/lib/api-utils';
import { adminVerifyIdSchema } from '@/server/validations/verification.schema';

// PATCH /api/admin/verify-id/[id] — Approve or reject ID verification
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const admin = await requireAdmin(req);
    const body = await req.json();
    const validation = validate(adminVerifyIdSchema, body);
    if (!validation.success) return validation.response;

    const { action, note } = validation.data;

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new ApiError('User not found', 404);
    if (user.idStatus !== 'pending') throw new ApiError('No pending ID verification for this user');

    if (action === 'approve') {
      await prisma.user.update({
        where: { id },
        data: {
          idVerified: true,
          idStatus: 'approved',
          idVerifiedAt: new Date(),
          idVerifiedBy: admin.id,
          idRejectionNote: null,
        },
      });

      await prisma.notification.create({
        data: {
          userId: id,
          title: 'ID Verified',
          message: 'Your identity has been verified. You now have a verified badge.',
          type: 'system',
        },
      });
    } else {
      await prisma.user.update({
        where: { id },
        data: {
          idVerified: false,
          idStatus: 'rejected',
          idRejectionNote: note || 'Document did not meet verification requirements',
        },
      });

      await prisma.notification.create({
        data: {
          userId: id,
          title: 'ID Verification Rejected',
          message: note || 'Your ID document did not meet verification requirements. Please resubmit.',
          type: 'system',
        },
      });
    }

    await logActivity(admin.id, 'update', 'verification', `${action === 'approve' ? 'Approved' : 'Rejected'} ID for user "${user.name}"`);

    return success({ message: `ID verification ${action === 'approve' ? 'approved' : 'rejected'}` });
  } catch (err) {
    return handleError(err);
  }
}
