import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError, requireAuth, logActivity, ApiError, validate } from '@/lib/api-utils';
import { updateVisitSchema } from '@/server/validations/visit.schema';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireAuth(req);
    const body = await req.json();
    const validation = validate(updateVisitSchema, body);
    if (!validation.success) return validation.response;

    const { status, owner_note, rescheduled_date } = validation.data;

    const visit = await prisma.visit.findUnique({
      where: { id },
      include: { property: { select: { ownerId: true, title: true } } },
    });

    if (!visit) throw new ApiError('Visit not found', 404);

    const isOwner = visit.property.ownerId === user.id;
    const isVisitor = visit.userId === user.id;
    const isAdmin = user.role === 'admin';

    if (!isOwner && !isVisitor && !isAdmin) {
      throw new ApiError('Not authorized', 403);
    }

    // State transition validation
    if (visit.status === 'cancelled' || visit.status === 'completed') {
      throw new ApiError(`Cannot update a ${visit.status} visit`);
    }

    if ((status === 'accepted' || status === 'rescheduled' || status === 'completed') && !isOwner && !isAdmin) {
      throw new ApiError('Only property owner can accept/reschedule/complete visits', 403);
    }

    const updateData: any = { status };
    if (owner_note) updateData.ownerNote = owner_note;
    if (status === 'rescheduled' && rescheduled_date) {
      const newDate = new Date(rescheduled_date);
      if (isNaN(newDate.getTime())) throw new ApiError('Invalid rescheduled date');
      updateData.rescheduledDate = newDate;
    }

    const updated = await prisma.visit.update({ where: { id }, data: updateData });

    await logActivity(user.id, 'update', 'visit', `Updated visit for "${visit.property.title}" to ${status}`);

    // Notify the other party
    const notifyUserId = isOwner ? visit.userId : visit.property.ownerId;
    const statusMessages: Record<string, string> = {
      accepted: `Your visit to "${visit.property.title}" has been accepted`,
      rescheduled: `Your visit to "${visit.property.title}" has been rescheduled`,
      cancelled: `Visit to "${visit.property.title}" has been cancelled`,
      completed: `Your visit to "${visit.property.title}" has been marked as completed`,
    };

    await prisma.notification.create({
      data: {
        userId: notifyUserId,
        title: `Visit ${status}`,
        message: statusMessages[status] || `Visit status updated to ${status}`,
        type: 'booking',
        link: '/bookings',
      },
    });

    return success({
      id: updated.id,
      status: updated.status,
      rescheduled_date: updated.rescheduledDate?.toISOString() ?? null,
    });
  } catch (err) {
    return handleError(err);
  }
}
