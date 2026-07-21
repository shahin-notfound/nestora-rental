import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError, requireAuth, ApiError, validate } from '@/lib/api-utils';
import { sendMessageSchema } from '@/server/validations/chat.schema';

// Get messages for a conversation
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireAuth(req);

    const conversation = await prisma.conversation.findUnique({ where: { id } });
    if (!conversation) throw new ApiError('Conversation not found', 404);
    if (conversation.renterId !== user.id && conversation.ownerId !== user.id && user.role !== 'admin') {
      throw new ApiError('Not authorized', 403);
    }

    // Mark unread messages as read
    await prisma.message.updateMany({
      where: {
        conversationId: id,
        senderId: { not: user.id },
        isRead: false,
      },
      data: { isRead: true },
    });

    const messages = await prisma.message.findMany({
      where: { conversationId: id },
      include: { sender: { select: { id: true, name: true, avatarUrl: true } } },
      orderBy: { createdAt: 'asc' },
    });

    return success(messages.map((m) => ({
      id: m.id,
      sender_id: m.senderId,
      sender_name: m.sender.name,
      sender_avatar: m.sender.avatarUrl,
      content: m.content,
      is_read: m.isRead,
      created_at: m.createdAt.toISOString(),
    })));
  } catch (err) {
    return handleError(err);
  }
}

// Send a message
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireAuth(req);
    const body = await req.json();
    const validation = validate(sendMessageSchema, body);
    if (!validation.success) return validation.response;

    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: { property: { select: { title: true } } },
    });
    if (!conversation) throw new ApiError('Conversation not found', 404);
    if (conversation.renterId !== user.id && conversation.ownerId !== user.id) {
      throw new ApiError('Not authorized', 403);
    }

    const message = await prisma.message.create({
      data: {
        conversationId: id,
        senderId: user.id,
        content: validation.data.content,
      },
    });

    // Update conversation
    await prisma.conversation.update({
      where: { id },
      data: { lastMessage: validation.data.content, lastMessageAt: new Date() },
    });

    // Notify the other party
    const recipientId = conversation.renterId === user.id ? conversation.ownerId : conversation.renterId;
    await prisma.notification.create({
      data: {
        userId: recipientId,
        title: 'New Message',
        message: `${user.name}: ${validation.data.content.substring(0, 100)}`,
        type: 'message',
        link: `/messages/${id}`,
      },
    });

    return success({
      id: message.id,
      content: message.content,
      created_at: message.createdAt.toISOString(),
    }, 201);
  } catch (err) {
    return handleError(err);
  }
}
