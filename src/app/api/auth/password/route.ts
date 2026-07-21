import { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { requireAuth, success, handleError, ApiError, validate } from '@/lib/api-utils';
import { changePasswordSchema } from '@/server/validations/auth.schema';

export async function PATCH(req: NextRequest) {
  try {
    const authUser = await requireAuth(req);
    const body = await req.json();
    const validation = validate(changePasswordSchema, body);
    if (!validation.success) return validation.response;

    const { currentPassword, newPassword } = validation.data;

    const user = await prisma.user.findUnique({ where: { id: authUser.id } });
    if (!user) throw new ApiError('User not found', 404);

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) throw new ApiError('Current password is incorrect');

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: authUser.id },
      data: { password: hashedPassword },
    });

    return success({ message: 'Password changed successfully' });
  } catch (err) {
    return handleError(err);
  }
}
