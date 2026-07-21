import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError, requireAdmin } from '@/lib/api-utils';

// GET /api/admin/verification-queue — Get pending verifications
export async function GET(req: NextRequest) {
  try {
    await requireAdmin(req);

    const [pendingIds, unverifiedProperties] = await Promise.all([
      // Users with pending ID verification
      prisma.user.findMany({
        where: { idStatus: 'pending' },
        select: {
          id: true, name: true, email: true, phone: true, avatarUrl: true,
          role: true, idDocumentUrl: true, idStatus: true, createdAt: true,
        },
        orderBy: { updatedAt: 'asc' },
      }),
      // Properties not yet verified
      prisma.property.findMany({
        where: { isVerified: false },
        include: {
          owner: { select: { id: true, name: true, email: true, idVerified: true } },
          images: { where: { isPrimary: true }, take: 1 },
        },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    return success({
      pending_ids: pendingIds.map((u) => ({
        id: u.id, name: u.name, email: u.email, phone: u.phone,
        avatar_url: u.avatarUrl, role: u.role,
        id_document_url: u.idDocumentUrl, id_status: u.idStatus,
        created_at: u.createdAt.toISOString(),
      })),
      unverified_properties: unverifiedProperties.map((p: any) => ({
        id: p.id, title: p.title, address: p.address, type: p.type,
        price: Number(p.price),
        owner_id: p.ownerId, owner_name: p.owner.name,
        owner_email: p.owner.email, owner_id_verified: p.owner.idVerified,
        image_url: p.images[0]?.imageUrl ?? null,
        created_at: p.createdAt.toISOString(),
      })),
      stats: {
        pending_id_count: pendingIds.length,
        unverified_property_count: unverifiedProperties.length,
      },
    });
  } catch (err) {
    return handleError(err);
  }
}
