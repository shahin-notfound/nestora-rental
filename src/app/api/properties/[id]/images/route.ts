import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError, requireOwnerOrAdmin, ApiError } from '@/lib/api-utils';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireOwnerOrAdmin(req);

    const property = await prisma.property.findUnique({ where: { id } });
    if (!property) throw new ApiError('Property not found', 404);
    if (property.ownerId !== user.id && user.role !== 'admin') {
      throw new ApiError('Not authorized', 403);
    }

    const formData = await req.formData();
    const files = formData.getAll('images') as File[];

    if (!files.length) throw new ApiError('No images provided', 400);
    if (files.length > 10) throw new ApiError('Maximum 10 images per upload', 400);

    // Check existing image count
    const existingCount = await prisma.propertyImage.count({ where: { propertyId: id } });
    if (existingCount + files.length > 20) {
      throw new ApiError(`Too many images. You have ${existingCount}, max is 20.`, 400);
    }

    const imageRecords = [];
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      if (file.size > 5 * 1024 * 1024) continue; // Skip files > 5MB

      // Convert to base64 data URL for now (can migrate to cloud storage later)
      const buffer = Buffer.from(await file.arrayBuffer());
      const base64 = buffer.toString('base64');
      const dataUrl = `data:${file.type};base64,${base64}`;

      imageRecords.push({
        propertyId: id,
        imageUrl: dataUrl,
        isPrimary: existingCount === 0 && imageRecords.length === 0,
      });
    }

    if (!imageRecords.length) throw new ApiError('No valid images found', 400);

    await prisma.propertyImage.createMany({ data: imageRecords });

    const images = await prisma.propertyImage.findMany({
      where: { propertyId: id },
      orderBy: { isPrimary: 'desc' },
    });

    return success(images.map((i) => ({
      id: i.id,
      property_id: i.propertyId,
      image_url: i.imageUrl,
      is_primary: i.isPrimary,
      created_at: i.createdAt.toISOString(),
    })), 201);
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireOwnerOrAdmin(req);

    const { searchParams } = new URL(req.url);
    const imageId = searchParams.get('imageId');
    if (!imageId) throw new ApiError('imageId query parameter is required', 400);

    const image = await prisma.propertyImage.findUnique({
      where: { id: imageId },
      include: { property: { select: { ownerId: true } } },
    });

    if (!image || image.propertyId !== id) throw new ApiError('Image not found', 404);
    if (image.property.ownerId !== user.id && user.role !== 'admin') {
      throw new ApiError('Not authorized', 403);
    }

    await prisma.propertyImage.delete({ where: { id: imageId } });

    // If deleted image was primary, make the first remaining image primary
    if (image.isPrimary) {
      const first = await prisma.propertyImage.findFirst({
        where: { propertyId: id },
        orderBy: { createdAt: 'asc' },
      });
      if (first) {
        await prisma.propertyImage.update({
          where: { id: first.id },
          data: { isPrimary: true },
        });
      }
    }

    return success({ message: 'Image deleted' });
  } catch (err) {
    return handleError(err);
  }
}
