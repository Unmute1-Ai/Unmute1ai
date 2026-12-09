"use client";

import { useEffect, useRef } from "react";
import type { Message } from "@/lib/types";
import MessageBubble from "./MessageBubble";

interface ChatListProps {
  messages: Message[];
  activeId: string | null;
  onFingerspell: (id: string) => void;
  onRetry: (id: string) => void;
  onTrySample: () => void;
}

export default function ChatList({
  messages,
  activeId,
  onFingerspell,
  onRetry,
  onTrySample,
}: ChatListProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div
        className="flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-stone-200 bg-white px-6 py-10 text-center"
        data-testid="empty-state"
      >
        <p className="text-sm text-stone-600">
          Nothing said yet. Type below, tap the mic, or…
        </p>
        <button
          type="button"
          onClick={onTrySample}
          className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          Try a sample
        </button>
      </div>
    );
  }

  return (
    <div
      className="flex-1 space-y-3 overflow-y-auto rounded-xl border border-stone-200 bg-white p-3"
      data-testid="chat-list"
      aria-label="Conversation"
    >
      {messages.map((message) => (
        <MessageBubble
          key={message.id}
          message={message}
          active={message.id === activeId}
          onFingerspell={() => onFingerspell(message.id)}
          onRetry={() => onRetry(message.id)}
        />
      ))}
      <div ref={endRef} />
    </div>
  );
}
