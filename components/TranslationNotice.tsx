"use client";

import { friendlyTranslationError } from "@/lib/translate";
import type { TranslationErrorKind } from "@/lib/types";

interface TranslationNoticeProps {
  errorKind: TranslationErrorKind;
  original: string;
  onRetry: () => void;
}

/**
 * The failure surface the spec calls the part that must not break: a friendly
 * message, a Retry button, and the original text always visible above.
 */
export default function TranslationNotice({
  errorKind,
  original,
  onRetry,
}: TranslationNoticeProps) {
  return (
    <div className="mt-0.5" data-testid="translation-error">
      <p className="text-base font-medium" data-testid="original-fallback">
        {original}
      </p>
      <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-red-700">
        <span aria-live="polite">⚠ {friendlyTranslationError(errorKind)}</span>
        <button
          type="button"
          onClick={onRetry}
          className="rounded-md border border-red-300 bg-white px-2 py-0.5 font-medium text-red-700 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          data-testid="retry-button"
        >
          Retry
        </button>
        <span className="text-xs text-stone-500">showing original</span>
      </p>
    </div>
  );
}
