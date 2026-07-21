import { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/db';
import { success, handleError, setTokenCookie, ApiError, validate } from '@/lib/api-utils';
import { loginSchema } from '@/server/validations/auth.schema';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validation = validate(loginSchema, body);
    if (!validation.success) return validation.response;

    const { email, password } = validation.data;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw new ApiError('Invalid credentials', 401);

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) throw new ApiError('Invalid credentials', 401);

    if (!user.isActive) throw new ApiError('Account is disabled', 403);

    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET!, { expiresIn: '7d' });

    const response = success({
      user: {
        id: user.id, name: user.name, email: user.email, phone: user.phone,
        avatar_url: user.avatarUrl, role: user.role, is_active: user.isActive,
        email_verified: user.emailVerified, phone_verified: user.phoneVerified,
        id_verified: user.idVerified, id_status: user.idStatus,
        created_at: user.createdAt.toISOString(),
      },
      token,
    });

    return setTokenCookie(response, token);
  } catch (err) {
    return handleError(err);
  }
}
