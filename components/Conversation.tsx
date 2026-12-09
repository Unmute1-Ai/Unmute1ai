"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import type { LangCode, Message } from "@/lib/types";
import { translateText } from "@/lib/translate";
import ChatList from "./ChatList";
import Composer from "./Composer";
import FingerspellView from "./FingerspellView";
import LanguageBar from "./LanguageBar";

const SAMPLE_MESSAGES: readonly string[] = [
  "Hola, feliz navidad",
  "Merry Christmas to you too",
  "See you tomorrow",
];

export default function Conversation() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [source, setSource] = useState<LangCode>("en");
  const [target, setTarget] = useState<LangCode>("es");
  const [fingerspellId, setFingerspellId] = useState<string | null>(null);
  // Bumping this counter restarts fingerspelling for the same message id.
  const [fingerspellRun, setFingerspellRun] = useState(0);
  const sendLockRef = useRef(false);

  const activeMessage = useMemo(
    () => messages.find((m) => m.id === fingerspellId) ?? null,
    [messages, fingerspellId],
  );

  const patchMessage = useCallback((id: string, patch: Partial<Message>) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    );
  }, []);

  const runTranslation = useCallback(
    async (message: Message) => {
      if (message.originalLang === message.translatedLang) return;
      patchMessage(message.id, {
        status: "translating",
        translated: null,
        errorKind: undefined,
      });
      const result = await translateText(
        message.original,
        message.originalLang,
        message.translatedLang,
      );
      if (result.ok) {
        patchMessage(message.id, {
          status: "translated",
          translated: result.text,
        });
      } else {
        patchMessage(message.id, {
          status: "failed",
          translated: null,
          errorKind: result.kind,
        });
      }
    },
    [patchMessage],
  );

  const handleSend = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (trimmed === "" || sendLockRef.current) return;
      const message: Message = {
        id: crypto.randomUUID(),
        original: trimmed,
        originalLang: source,
        translated: null,
        translatedLang: target,
        status: source === target ? "none" : "translating",
        createdAt: Date.now(),
      };
      sendLockRef.current = true;
      setMessages((prev) => [...prev, message]);
      setFingerspellId(message.id);
      setFingerspellRun((n) => n + 1);
      runTranslation(message).finally(() => {
        sendLockRef.current = false;
      });
    },
    [source, target, runTranslation],
  );

  const handleRetry = useCallback(
    (id: string) => {
      const message = messages.find((m) => m.id === id);
      if (!message) return;
      void runTranslation(message);
    },
    [messages, runTranslation],
  );

  const handleSwap = useCallback(() => {
    setSource(target);
    setTarget(source);
  }, [source, target]);

  const trySample = useCallback(() => {
    handleSend(SAMPLE_MESSAGES[messages.length % SAMPLE_MESSAGES.length]);
  }, [handleSend, messages.length]);

  const startFingerspelling = useCallback((id: string) => {
    setFingerspellId(id);
    setFingerspellRun((n) => n + 1);
  }, []);

  // Fingerspelling shows the text the other channels show: the translation
  // when it landed, the original when it didn't.
  const fingerspellText = activeMessage
    ? (activeMessage.translated ?? activeMessage.original)
    : null;

  return (
    <div className="flex min-h-dvh flex-col gap-3 py-4">
      <header className="flex flex-col gap-1">
        <h1 className="text-lg font-semibold tracking-tight">
          Holiday Conversation
        </h1>
        <p className="text-xs text-stone-500">
          Type or speak — messages read aloud and fingerspell letter by letter
          (fingerspelling, not ASL interpretation).
        </p>
      </header>

      <LanguageBar
        source={source}
        target={target}
        onSourceChange={setSource}
        onTargetChange={setTarget}
        onSwap={handleSwap}
      />

      <ChatList
        messages={messages}
        activeId={fingerspellId}
        onFingerspell={startFingerspelling}
        onRetry={handleRetry}
        onTrySample={trySample}
      />

      <FingerspellView
        key={`${fingerspellId ?? "none"}-${fingerspellRun}`}
        text={fingerspellText}
        showOriginalNote={
          activeMessage?.status === "failed" && activeMessage.translated === null
        }
      />

      <Composer lang={source} onSend={handleSend} />
    </div>
  );
}
