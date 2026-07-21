import { prisma } from '@/lib/db';
import { success, handleError } from '@/lib/api-utils';

export async function GET() {
  try {
    const divisions = await prisma.division.findMany({
      orderBy: { name: 'asc' },
    });

    return success(divisions.map((d: any) => ({
      id: d.id, name: d.name, name_bn: d.nameBn, slug: d.slug,
    })));
  } catch (err) {
    return handleError(err);
  }
}
