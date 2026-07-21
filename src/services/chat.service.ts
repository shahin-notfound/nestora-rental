import api from './api';
import type { ApiResponse } from '@/types';

export interface ConversationItem {
  id: string;
  property_id: string;
  property_title: string;
  property_image?: string;
  other_user: {
    id: string;
    name: string;
    avatar_url?: string;
  };
  last_message?: string;
  last_message_at?: string;
  unread_count: number;
  created_at: string;
}

export interface MessageItem {
  id: string;
  sender_id: string;
  sender_name: string;
  sender_avatar?: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

export const chatService = {
  getConversations: () =>
    api.get<ApiResponse<ConversationItem[]>>('/conversations').then((r) => r.data.data),

  startConversation: (data: { property_id: string; message: string }) =>
    api.post<ApiResponse<{ conversation_id: string }>>('/conversations', data).then((r) => r.data.data),

  getMessages: (conversationId: string) =>
    api.get<ApiResponse<MessageItem[]>>(`/conversations/${conversationId}/messages`).then((r) => r.data.data),

  sendMessage: (conversationId: string, content: string) =>
    api.post<ApiResponse<MessageItem>>(`/conversations/${conversationId}/messages`, { content }).then((r) => r.data.data),
};
