import { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/db';
import { success, handleError, setTokenCookie, ApiError, validate } from '@/lib/api-utils';
import { registerSchema } from '@/server/validations/auth.schema';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validation = validate(registerSchema, body);
    if (!validation.success) return validation.response;

    const { name, email, password, phone, role } = validation.data;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new ApiError('Email already registered');

    const hashedPassword = await bcrypt.hash(password, 12);
    const validRole = role === 'owner' ? 'owner' : 'renter';

    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword, phone, role: validRole },
      select: { id: true, name: true, email: true, phone: true, avatarUrl: true, role: true, isActive: true, emailVerified: true, phoneVerified: true, idVerified: true, idStatus: true, createdAt: true },
    });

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
    }, 201);

    return setTokenCookie(response, token);
  } catch (err) {
    return handleError(err);
  }
}
