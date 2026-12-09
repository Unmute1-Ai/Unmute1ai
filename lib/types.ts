export type LangCode = "en" | "es";

export type TranslationStatus =
  | "none" // no translation needed (source == target)
  | "translating"
  | "translated"
  | "failed";

export type TranslationErrorKind =
  | "timeout"
  | "network"
  | "rate_limit"
  | "unavailable";

export interface Message {
  id: string;
  original: string;
  originalLang: LangCode;
  translated: string | null; // null while pending or on failure
  translatedLang: LangCode;
  status: TranslationStatus;
  errorKind?: TranslationErrorKind;
  createdAt: number;
}

export const LANGUAGES: Record<LangCode, { label: string; speechTag: string }> = {
  en: { label: "English", speechTag: "en-US" },
  es: { label: "Spanish", speechTag: "es-ES" },
};
