import type { LangCode } from "./types";
import { LANGUAGES } from "./types";

/**
 * Web Speech recognition wrapper. Speech recognition ships only in Chromium
 * browsers (Chrome, Edge); Safari and Firefox lack it, so every entry point
 * is feature-detected and the UI shows a one-line notice instead of a dead
 * button.
 */

interface SpeechRecognitionAlternative {
  readonly transcript: string;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly 0: SpeechRecognitionAlternative;
}

interface SpeechRecognitionEventLike extends Event {
  readonly resultIndex: number;
  readonly results: {
    readonly length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: Event) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function speechRecognitionSupported(): boolean {
  return getRecognitionCtor() !== null;
}

export interface RecognitionHandlers {
  lang: LangCode;
  onInterim: (transcript: string) => void;
  onFinal: (transcript: string) => void;
  onError?: (kind: "not-allowed" | "no-speech" | "error") => void;
  onEnd?: () => void;
}

export interface RecognitionController {
  stop: () => void;
}

export function startRecognition(handlers: RecognitionHandlers): RecognitionController | null {
  const Ctor = getRecognitionCtor();
  if (!Ctor) return null;

  const recognition = new Ctor();
  recognition.lang = LANGUAGES[handlers.lang].speechTag;
  recognition.continuous = false;
  recognition.interimResults = true;

  recognition.onresult = (event) => {
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      const transcript = result[0].transcript;
      if (result.isFinal) {
        handlers.onFinal(transcript.trim());
      } else {
        interim += transcript;
      }
    }
    if (interim !== "") handlers.onInterim(interim);
  };

  recognition.onerror = (event) => {
    const kind =
      event instanceof ErrorEvent
        ? "error"
        : (event as Event & { error?: string }).error === "not-allowed"
          ? "not-allowed"
          : (event as Event & { error?: string }).error === "no-speech"
            ? "no-speech"
            : "error";
    handlers.onError?.(kind);
  };

  recognition.onend = () => handlers.onEnd?.();

  recognition.start();
  return {
    stop: () => {
      recognition.onresult = null;
      recognition.stop();
    },
  };
}
