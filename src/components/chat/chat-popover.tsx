"use client";

import { useState, useEffect, useRef } from "react";
import {
  MessageSquare,
  ArrowLeft,
  Send,
  Loader2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useConversations, useMessages, useSendMessage } from "@/hooks/use-chat";
import { useAuthStore } from "@/stores/auth.store";
import { useChatStore } from "@/stores/chat.store";
import { cn } from "@/lib/utils";

function formatTime(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0)
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return date.toLocaleDateString([], { weekday: "short" });
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

export function ChatPopover() {
  const { user } = useAuthStore();
  const { open, activeConversationId, openChat, closeChat, setConversation } = useChatStore();

  const { data: conversations } = useConversations();
  const totalUnread =
    conversations?.reduce((sum, c) => sum + c.unread_count, 0) ?? 0;

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => (open ? closeChat() : openChat())}
        className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg hover:bg-primary/90 transition-colors"
      >
        {open ? (
          <X className="h-5 w-5" />
        ) : (
          <>
            <MessageSquare className="h-5 w-5" />
            {totalUnread > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">
                {totalUnread}
              </span>
            )}
          </>
        )}
      </button>

      {/* Popover panel */}
      {open && (
        <div className="fixed bottom-24 right-6 z-50 w-[380px] h-[520px] rounded-2xl border border-border/60 bg-background shadow-2xl flex flex-col overflow-hidden">
          {activeConversationId ? (
            <ChatView
              conversationId={activeConversationId}
              conversations={conversations}
              userId={user?.id}
              onBack={() => setConversation(null)}
            />
          ) : (
            <ConversationList
              conversations={conversations}
              onSelect={(id) => setConversation(id)}
            />
          )}
        </div>
      )}
    </>
  );
}

function ConversationList({
  conversations,
  onSelect,
}: {
  conversations: ReturnType<typeof useConversations>["data"];
  onSelect: (id: string) => void;
}) {
  return (
    <>
      <div className="flex items-center gap-2 px-4 py-3 border-b border-border/40">
        <MessageSquare className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold flex-1">Messages</h3>
      </div>

      <div className="flex-1 overflow-y-auto">
        {!conversations?.length ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-6">
            <div className="rounded-lg bg-muted p-3 mb-3">
              <MessageSquare className="h-5 w-5 text-muted-foreground/50" />
            </div>
            <p className="text-sm font-medium">No conversations</p>
            <p className="text-xs text-muted-foreground mt-1">
              Start a conversation from a property page
            </p>
          </div>
        ) : (
          conversations.map((conv) => (
            <button
              key={conv.id}
              onClick={() => onSelect(conv.id)}
              className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50 border-b border-border/20 last:border-0"
            >
              {conv.other_user.avatar_url ? (
                <img
                  src={conv.other_user.avatar_url}
                  alt=""
                  className="h-9 w-9 rounded-full object-cover shrink-0"
                />
              ) : (
                <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary shrink-0">
                  {conv.other_user.name[0]}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium truncate">
                    {conv.other_user.name}
                  </p>
                  {conv.last_message_at && (
                    <span className="text-[10px] text-muted-foreground shrink-0 ml-2">
                      {formatTime(conv.last_message_at)}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground truncate">
                  {conv.property_title}
                </p>
                {conv.last_message && (
                  <p className="text-xs text-muted-foreground truncate mt-0.5">
                    {conv.last_message}
                  </p>
                )}
              </div>
              {conv.unread_count > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground shrink-0">
                  {conv.unread_count}
                </span>
              )}
            </button>
          ))
        )}
      </div>
    </>
  );
}

function ChatView({
  conversationId,
  conversations,
  userId,
  onBack,
}: {
  conversationId: string;
  conversations: ReturnType<typeof useConversations>["data"];
  userId?: string;
  onBack: () => void;
}) {
  const { data: messages, isLoading } = useMessages(conversationId);
  const sendMessage = useSendMessage();
  const [text, setText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const conversation = conversations?.find((c) => c.id === conversationId);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    if (!text.trim()) return;
    sendMessage.mutate(
      { conversationId, content: text },
      { onSuccess: () => setText("") }
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-border/40">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={onBack}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        {conversation && (
          <div className="flex items-center gap-2 min-w-0">
            {conversation.other_user.avatar_url ? (
              <img
                src={conversation.other_user.avatar_url}
                alt=""
                className="h-7 w-7 rounded-full object-cover shrink-0"
              />
            ) : (
              <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-semibold text-primary shrink-0">
                {conversation.other_user.name[0]}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">
                {conversation.other_user.name}
              </p>
              <p className="text-[10px] text-muted-foreground truncate">
                {conversation.property_title}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : !messages?.length ? (
          <p className="text-center text-xs text-muted-foreground py-8">
            No messages yet. Say hello!
          </p>
        ) : (
          messages.map((msg) => {
            const isMine = msg.sender_id === userId;
            return (
              <div
                key={msg.id}
                className={cn("flex", isMine ? "justify-end" : "justify-start")}
              >
                <div
                  className={cn(
                    "flex items-end gap-1.5 max-w-[80%]",
                    isMine && "flex-row-reverse"
                  )}
                >
                  {!isMine &&
                    (msg.sender_avatar ? (
                      <img
                        src={msg.sender_avatar}
                        alt=""
                        className="h-5 w-5 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <div className="h-5 w-5 rounded-full bg-muted flex items-center justify-center text-[9px] font-medium shrink-0">
                        {msg.sender_name[0]}
                      </div>
                    ))}
                  <div>
                    <div
                      className={cn(
                        "rounded-2xl px-3 py-1.5 text-sm",
                        isMine
                          ? "bg-primary text-primary-foreground rounded-br-md"
                          : "bg-muted rounded-bl-md"
                      )}
                    >
                      {msg.content}
                    </div>
                    <p
                      className={cn(
                        "text-[9px] text-muted-foreground mt-0.5",
                        isMine ? "text-right" : "text-left"
                      )}
                    >
                      {new Date(msg.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="flex items-center gap-2 px-3 py-2.5 border-t border-border/40">
        <Input
          placeholder="Type a message..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          className="flex-1 h-9 text-sm"
        />
        <Button
          size="icon"
          className="h-9 w-9 shrink-0"
          onClick={handleSend}
          disabled={!text.trim() || sendMessage.isPending}
        >
          {sendMessage.isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Send className="h-3.5 w-3.5" />
          )}
        </Button>
      </div>
    </>
  );
}
