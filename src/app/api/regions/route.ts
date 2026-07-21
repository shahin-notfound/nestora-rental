import { prisma } from '@/lib/db';
import { success, handleError } from '@/lib/api-utils';

export async function GET() {
  try {
    const regions = await prisma.region.findMany({
      orderBy: { name: 'asc' },
    });

    return success(regions.map((r: any) => ({
      id: r.id, name: r.name, slug: r.slug, created_at: r.createdAt.toISOString(),
    })));
  } catch (err) {
    return handleError(err);
  }
}
