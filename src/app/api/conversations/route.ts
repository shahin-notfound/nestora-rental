import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { success, handleError, requireAuth, ApiError, validate } from '@/lib/api-utils';
import { startConversationSchema } from '@/server/validations/chat.schema';

// Get all conversations for the current user
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);

    const conversations = await prisma.conversation.findMany({
      where: {
        OR: [{ renterId: user.id }, { ownerId: user.id }],
      },
      include: {
        property: { select: { id: true, title: true, images: { take: 1, orderBy: { isPrimary: 'desc' } } } },
        renter: { select: { id: true, name: true, avatarUrl: true } },
        owner: { select: { id: true, name: true, avatarUrl: true } },
        messages: {
          where: { isRead: false, senderId: { not: user.id } },
          select: { id: true },
        },
      },
      orderBy: { lastMessageAt: { sort: 'desc', nulls: 'last' } },
    });

    return success(conversations.map((c: any) => {
      const otherUser = c.renterId === user.id ? c.owner : c.renter;
      return {
        id: c.id,
        property_id: c.propertyId,
        property_title: c.property.title,
        property_image: c.property.images?.[0]?.imageUrl ?? null,
        other_user: {
          id: otherUser.id,
          name: otherUser.name,
          avatar_url: otherUser.avatarUrl,
        },
        last_message: c.lastMessage,
        last_message_at: c.lastMessageAt?.toISOString() ?? null,
        unread_count: c.messages.length,
        created_at: c.createdAt.toISOString(),
      };
    }));
  } catch (err) {
    return handleError(err);
  }
}

// Start or get existing conversation
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const body = await req.json();
    const validation = validate(startConversationSchema, body);
    if (!validation.success) return validation.response;

    const { property_id, message: content } = validation.data;

    const property = await prisma.property.findUnique({ where: { id: property_id } });
    if (!property) throw new ApiError('Property not found', 404);
    if (property.ownerId === user.id) throw new ApiError('Cannot message yourself', 400);

    // Find or create conversation
    let conversation = await prisma.conversation.findUnique({
      where: { propertyId_renterId: { propertyId: property_id, renterId: user.id } },
    });

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          propertyId: property_id,
          renterId: user.id,
          ownerId: property.ownerId,
          lastMessage: content,
          lastMessageAt: new Date(),
        },
      });
    }

    // Create the first message
    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderId: user.id,
        content,
      },
    });

    // Update conversation
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { lastMessage: content, lastMessageAt: new Date() },
    });

    // Notify the owner
    await prisma.notification.create({
      data: {
        userId: property.ownerId,
        title: 'New Message',
        message: `${user.name} sent you a message about "${property.title}"`,
        type: 'message',
        link: `/messages/${conversation.id}`,
      },
    });

    return success({ conversation_id: conversation.id }, 201);
  } catch (err) {
    return handleError(err);
  }
}
