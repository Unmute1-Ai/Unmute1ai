"use client";

import { useCallback } from "react";
import type { Message } from "@/lib/types";
import { LANGUAGES } from "@/lib/types";
import { speakText, speechSynthesisSupported } from "@/lib/speech";
import TranslationNotice from "./TranslationNotice";

interface MessageBubbleProps {
  message: Message;
  active: boolean;
  onFingerspell: () => void;
  onRetry: () => void;
}

/** The text every channel renders: translation when it landed, original otherwise. */
export function displayText(message: Message): string {
  return message.translated ?? message.original;
}

export function displayLang(message: Message): string {
  return message.translated !== null
    ? LANGUAGES[message.translatedLang].speechTag
    : LANGUAGES[message.originalLang].speechTag;
}

export default function MessageBubble({
  message,
  active,
  onFingerspell,
  onRetry,
}: MessageBubbleProps) {
  const handleSpeak = useCallback(() => {
    speakText(displayText(message), displayLang(message));
  }, [message]);

  return (
    <article
      className={`rounded-xl border px-3 py-2 ${
        active ? "border-accent bg-accent-soft/40" : "border-stone-200 bg-stone-50"
      }`}
      data-testid="message-bubble"
      data-status={message.status}
    >
      <p className="text-sm text-stone-500" data-testid="original-text">
        {message.original}
      </p>

      {message.status === "translating" && (
        <p
          className="mt-0.5 text-base font-medium text-stone-400"
          data-testid="translating"
        >
          ⏳ translating…
        </p>
      )}

      {(message.status === "translated" || message.status === "none") && (
        <p className="mt-0.5 text-base font-medium" data-testid="translated-text">
          {message.status === "translated" ? message.translated : message.original}
        </p>
      )}

      {message.status === "failed" && (
        <TranslationNotice
          errorKind={message.errorKind ?? "unavailable"}
          original={message.original}
          onRetry={onRetry}
        />
      )}

      <div className="mt-1 flex items-center gap-2 text-xs">
        {speechSynthesisSupported() && (
          <button
            type="button"
            onClick={handleSpeak}
            className="rounded-md border border-stone-300 px-2 py-0.5 hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            aria-label="Read message aloud"
          >
            🔊 Read aloud
          </button>
        )}
        <button
          type="button"
          onClick={onFingerspell}
          className="rounded-md border border-stone-300 px-2 py-0.5 hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          aria-label="Fingerspell this message letter by letter"
        >
          🤟 Fingerspell
        </button>
        <span className="text-stone-400">
          {message.status === "none"
            ? "no translation needed"
            : `${LANGUAGES[message.originalLang].label} → ${LANGUAGES[message.translatedLang].label}`}
        </span>
      </div>
    </article>
  );
}
