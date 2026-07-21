import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, success, handleError } from '@/lib/api-utils';

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const formData = await req.formData();
    const file = formData.get('avatar') as File;

    if (!file) {
      return success({ message: 'No file provided' }, 400);
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64 = `data:${file.type};base64,${buffer.toString('base64')}`;

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { avatarUrl: base64 },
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
