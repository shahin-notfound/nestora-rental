import { create } from 'zustand';

interface ChatState {
  open: boolean;
  activeConversationId: string | null;
  openChat: (conversationId?: string) => void;
  closeChat: () => void;
  setConversation: (id: string | null) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  open: false,
  activeConversationId: null,
  openChat: (conversationId) =>
    set({ open: true, activeConversationId: conversationId ?? null }),
  closeChat: () => set({ open: false, activeConversationId: null }),
  setConversation: (id) => set({ activeConversationId: id }),
}));
