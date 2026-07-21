import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError, requireAuth } from '@/lib/api-utils';

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);

    const notifications = await prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    const unreadCount = await prisma.notification.count({
      where: { userId: user.id, isRead: false },
    });

    return success({
      notifications: notifications.map((n: any) => ({
        id: n.id, title: n.title, message: n.message, type: n.type,
        is_read: n.isRead, link: n.link, created_at: n.createdAt.toISOString(),
      })),
      unread_count: unreadCount,
    });
  } catch (err) {
    return handleError(err);
  }
}

// Mark all as read
export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth(req);

    await prisma.notification.updateMany({
      where: { userId: user.id, isRead: false },
      data: { isRead: true },
    });

    return success({ message: 'All notifications marked as read' });
  } catch (err) {
    return handleError(err);
  }
}
