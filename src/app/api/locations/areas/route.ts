import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError } from '@/lib/api-utils';

export async function GET(req: NextRequest) {
  try {
    const upazilaId = req.nextUrl.searchParams.get('upazila_id');

    const where = upazilaId ? { upazilaId } : {};

    const areas = await prisma.area.findMany({
      where,
      orderBy: { name: 'asc' },
    });

    return success(areas.map((a: any) => ({
      id: a.id, name: a.name, name_bn: a.nameBn, slug: a.slug, upazila_id: a.upazilaId,
    })));
  } catch (err) {
    return handleError(err);
  }
}
