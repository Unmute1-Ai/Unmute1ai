"use client";

import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type { LangCode } from "@/lib/types";
import { startRecognition, speechRecognitionSupported } from "@/lib/recognition";
import type { RecognitionController } from "@/lib/recognition";
import MicButton from "./MicButton";

interface ComposerProps {
  lang: LangCode;
  onSend: (text: string) => void;
}

export default function Composer({ lang, onSend }: ComposerProps) {
  const [draft, setDraft] = useState("");
  const [interim, setInterim] = useState("");
  const recognitionRef = useRef<RecognitionController | null>(null);

  const supported = speechRecognitionSupported();

  const handleSend = () => {
    if (draft.trim() === "") return;
    onSend(draft);
    setDraft("");
    setInterim("");
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  const handleMicToggle = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
      setInterim("");
      return;
    }
    recognitionRef.current = startRecognition({
      lang,
      onInterim: setInterim,
      onFinal: (transcript) => {
        setInterim("");
        if (transcript !== "") onSend(transcript);
      },
      onError: () => setInterim(""),
      onEnd: () => {
        recognitionRef.current = null;
      },
    });
  };

  return (
    <div className="sticky bottom-0 flex flex-col gap-1 bg-stone-50 py-2">
      {interim !== "" && (
        <p className="px-1 text-xs italic text-stone-500" aria-live="polite">
          hearing: {interim}
        </p>
      )}
      <div className="flex items-end gap-2">
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type, or tap 🎤 to speak…"
          rows={2}
          data-testid="composer-input"
          aria-label="Message text"
          className="flex-1 resize-none rounded-xl border border-stone-300 bg-white px-3 py-2 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        />
        <button
          type="button"
          onClick={handleSend}
          disabled={draft.trim() === ""}
          data-testid="send-button"
          className="rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          Send
        </button>
        {supported ? (
          <MicButton onToggle={handleMicToggle} />
        ) : (
          <p className="max-w-24 text-center text-xs text-stone-500">
            Voice input needs Chrome or Edge — typing works everywhere.
          </p>
        )}
      </div>
    </div>
  );
}
