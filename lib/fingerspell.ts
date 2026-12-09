/**
 * Fingerspelling timeline builder — pure logic, unit-tested in
 * test/fingerspell.test.ts. Each letter holds a fixed beat, spaces hold
 * longer, and punctuation pauses the timeline so words stay parseable.
 * J and Z carry motion (they are the only letters signed with a movement).
 */

export const LETTER_BEAT_MS = 600;
export const SPACE_BEAT_MS = 900;
export const PUNCT_BEAT_MS = 700;
export const MOTION_EXTRA_MS = 400;

export type FingerspellKind = "letter" | "space" | "punct" | "symbol";

export interface FingerspellStep {
  /** Displayed character (uppercase letter, space, punctuation, or symbol). */
  char: string;
  kind: FingerspellKind;
  durationMs: number;
  /** J and Z include their signed motion. */
  hasMotion: boolean;
}

const MOTION_LETTERS = new Set(["J", "Z"]);
const PUNCTUATION = new Set([".", ",", "!", "?", ";", ":", "—", "-", "–"]);

export function buildFingerspellTimeline(text: string): FingerspellStep[] {
  const steps: FingerspellStep[] = [];
  for (const raw of text) {
    if (/\s/.test(raw)) {
      steps.push({ char: " ", kind: "space", durationMs: SPACE_BEAT_MS, hasMotion: false });
      continue;
    }
    const upper = raw.toUpperCase();
    if (/[A-Z]/.test(upper)) {
      const hasMotion = MOTION_LETTERS.has(upper);
      steps.push({
        char: upper,
        kind: "letter",
        durationMs: hasMotion ? LETTER_BEAT_MS + MOTION_EXTRA_MS : LETTER_BEAT_MS,
        hasMotion,
      });
      continue;
    }
    if (PUNCTUATION.has(raw)) {
      steps.push({ char: raw, kind: "punct", durationMs: PUNCT_BEAT_MS, hasMotion: false });
      continue;
    }
    // Numbers and anything else fall back to showing the character in text.
    steps.push({ char: raw, kind: "symbol", durationMs: LETTER_BEAT_MS, hasMotion: false });
  }
  return steps;
}

export function timelineTotalDuration(steps: FingerspellStep[]): number {
  return steps.reduce((sum, step) => sum + step.durationMs, 0);
}
