import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError, requireAuth, validate, ApiError } from '@/lib/api-utils';
import { sendOtpSchema, verifyOtpSchema } from '@/server/validations/verification.schema';

function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// POST /api/verification — Send OTP
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const body = await req.json();
    const validation = validate(sendOtpSchema, body);
    if (!validation.success) return validation.response;

    const { type } = validation.data;

    if (type === 'email' && user.emailVerified) {
      throw new ApiError('Email is already verified');
    }
    if (type === 'phone') {
      if (!user.phone) throw new ApiError('Please add a phone number first');
      if (user.phoneVerified) throw new ApiError('Phone is already verified');
    }

    // Invalidate existing codes
    await prisma.verificationCode.updateMany({
      where: { userId: user.id, type, used: false },
      data: { used: true },
    });

    const code = generateOtp();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await prisma.verificationCode.create({
      data: { userId: user.id, type, code, expiresAt },
    });

    // In production, send email/SMS here. For now, log it.
    console.log(`[VERIFICATION] OTP for ${type} (${user.email}): ${code}`);

    return success({
      message: `Verification code sent to your ${type}`,
      // Include code in development for testing
      ...(process.env.NODE_ENV !== 'production' && { code }),
    });
  } catch (err) {
    return handleError(err);
  }
}

// PATCH /api/verification — Verify OTP
export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const body = await req.json();
    const validation = validate(verifyOtpSchema, body);
    if (!validation.success) return validation.response;

    const { type, code } = validation.data;

    const record = await prisma.verificationCode.findFirst({
      where: {
        userId: user.id,
        type,
        code,
        used: false,
        expiresAt: { gt: new Date() },
      },
    });

    if (!record) throw new ApiError('Invalid or expired code');

    // Mark code as used
    await prisma.verificationCode.update({
      where: { id: record.id },
      data: { used: true },
    });

    // Update user verification status
    const updateData = type === 'email'
      ? { emailVerified: true }
      : { phoneVerified: true };

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
      select: {
        id: true, name: true, email: true, phone: true, avatarUrl: true,
        role: true, isActive: true, emailVerified: true, phoneVerified: true,
        idVerified: true, idStatus: true,
      },
    });

    return success({
      message: `${type === 'email' ? 'Email' : 'Phone'} verified successfully`,
      user: {
        id: updated.id, name: updated.name, email: updated.email, phone: updated.phone,
        avatar_url: updated.avatarUrl, role: updated.role, is_active: updated.isActive,
        email_verified: updated.emailVerified, phone_verified: updated.phoneVerified,
        id_verified: updated.idVerified, id_status: updated.idStatus,
      },
    });
  } catch (err) {
    return handleError(err);
  }
}
