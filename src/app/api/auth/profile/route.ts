import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, success, handleError, validate } from '@/lib/api-utils';
import { updateProfileSchema } from '@/server/validations/auth.schema';

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const body = await req.json();
    const validation = validate(updateProfileSchema, body);
    if (!validation.success) return validation.response;

    const { name, phone } = validation.data;

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(name && { name }),
        ...(phone !== undefined && { phone }),
      },
      select: { id: true, name: true, email: true, phone: true, avatarUrl: true, role: true, isActive: true, createdAt: true },
    });

    return success({
      id: updated.id, name: updated.name, email: updated.email, phone: updated.phone,
      avatar_url: updated.avatarUrl, role: updated.role, is_active: updated.isActive,
      created_at: updated.createdAt.toISOString(),
    });
  } catch (err) {
    return handleError(err);
  }
}
