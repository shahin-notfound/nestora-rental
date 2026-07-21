import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError } from '@/lib/api-utils';

export async function GET(req: NextRequest) {
  try {
    const districtId = req.nextUrl.searchParams.get('district_id');

    const where = districtId ? { districtId } : {};

    const upazilas = await prisma.upazila.findMany({
      where,
      orderBy: { name: 'asc' },
    });

    return success(upazilas.map((u: any) => ({
      id: u.id, name: u.name, name_bn: u.nameBn, slug: u.slug, district_id: u.districtId,
    })));
  } catch (err) {
    return handleError(err);
  }
}
