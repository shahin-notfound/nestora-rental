import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError } from '@/lib/api-utils';

export async function GET(req: NextRequest) {
  try {
    const divisionId = req.nextUrl.searchParams.get('division_id');

    const where = divisionId ? { divisionId } : {};

    const districts = await prisma.district.findMany({
      where,
      orderBy: { name: 'asc' },
    });

    return success(districts.map((d: any) => ({
      id: d.id, name: d.name, name_bn: d.nameBn, slug: d.slug, division_id: d.divisionId,
    })));
  } catch (err) {
    return handleError(err);
  }
}
