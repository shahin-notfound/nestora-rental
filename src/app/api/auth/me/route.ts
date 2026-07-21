import { NextRequest } from 'next/server';
import { requireAuth, success, handleError } from '@/lib/api-utils';

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    return success({
      id: user.id, name: user.name, email: user.email, phone: user.phone,
      avatar_url: user.avatarUrl, role: user.role, is_active: user.isActive,
      email_verified: user.emailVerified, phone_verified: user.phoneVerified,
      id_verified: user.idVerified, id_status: user.idStatus,
    });
  } catch (err) {
    return handleError(err);
  }
}
