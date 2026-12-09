"use client";

interface MicButtonProps {
  onToggle: () => void;
}

/**
 * Rendered only when speech recognition is supported (Chromium). The
 * unsupported case is handled in Composer with a one-line notice.
 */
export default function MicButton({ onToggle }: MicButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      data-testid="mic-button"
      aria-label="Start voice input"
      className="rounded-xl border border-stone-300 bg-white px-4 py-3 text-lg hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
    >
      🎤
    </button>
  );
}
