import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError, requireAuth, ApiError } from '@/lib/api-utils';

// POST /api/verification/id-document — Upload ID document for verification
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);

    if (user.role !== 'owner') {
      throw new ApiError('Only property owners can submit ID verification');
    }

    const formData = await req.formData();
    const file = formData.get('document') as File | null;
    if (!file) throw new ApiError('Document file is required');

    if (file.size > 5 * 1024 * 1024) {
      throw new ApiError('File size must be less than 5MB');
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      throw new ApiError('File must be JPEG, PNG, WebP, or PDF');
    }

    // Convert to base64
    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString('base64');
    const dataUrl = `data:${file.type};base64,${base64}`;

    await prisma.user.update({
      where: { id: user.id },
      data: {
        idDocumentUrl: dataUrl,
        idStatus: 'pending',
        idVerified: false,
        idRejectionNote: null,
      },
    });

    return success({ message: 'ID document submitted for verification' });
  } catch (err) {
    return handleError(err);
  }
}
