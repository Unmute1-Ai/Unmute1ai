"use client";

import { useEffect, useMemo, useState } from "react";
import { buildFingerspellTimeline } from "@/lib/fingerspell";

interface FingerspellViewProps {
  /** The text being fingerspelled — translation when it landed, original otherwise. */
  text: string | null;
  showOriginalNote: boolean;
}

/**
 * Fixed-height fingerspelling strip: the only fixed-height region per the
 * spec. Steps letter by letter through the timeline, rendering the bundled
 * SVG handshape with the letter overlaid in text. Honors
 * prefers-reduced-motion by showing the letter strip statically.
 */
export default function FingerspellView({
  text,
  showOriginalNote,
}: FingerspellViewProps) {
  const steps = useMemo(
    () => (text !== null ? buildFingerspellTimeline(text) : []),
    [text],
  );
  const [index, setIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setReducedMotion(true);
      return;
    }
    if (steps.length === 0) return;
    setIndex(0);
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;
    const advance = (i: number) => {
      if (cancelled || i >= steps.length) return;
      timer = setTimeout(() => {
        setIndex(i);
        advance(i + 1);
      }, steps[i].durationMs);
    };
    advance(0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [steps]);

  if (text === null || steps.length === 0) {
    return (
      <div
        className="flex h-40 items-center justify-center rounded-xl border border-stone-200 bg-white text-sm text-stone-400"
        data-testid="fingerspell-strip"
      >
        Fingerspelling appears here — letter by letter, not ASL interpretation.
      </div>
    );
  }

  const current = steps[Math.min(index, steps.length - 1)];

  return (
    <div
      className="flex h-40 flex-col rounded-xl border border-stone-200 bg-white"
      data-testid="fingerspell-strip"
      aria-label={`Fingerspelling: ${text}`}
    >
      {showOriginalNote && (
        <p className="bg-stone-100 px-3 pt-1 text-center text-xs text-stone-500">
          showing original
        </p>
      )}
      {reducedMotion ? (
        <div className="flex flex-1 flex-wrap items-center justify-center gap-1 overflow-y-auto p-2 text-lg font-semibold">
          {steps
            .filter((s) => s.kind !== "space")
            .map((s, i) => (
              <span key={i}>{s.char}</span>
            ))}
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center gap-4">
          {current.kind === "letter" ? (
            <span className="relative flex items-center justify-center" data-testid="hand-letter">
              {/* Bundled original line-drawing handshape, letter overlaid in text. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/hands/${current.char}.svg`}
                alt={`ASL fingerspelling handshape for the letter ${current.char}${current.hasMotion ? " (with motion)" : ""}`}
                width={110}
                height={132}
                className={`hand-svg hand-crossfade ${current.hasMotion ? "animate-pulse" : ""}`}
              />
              <span className="pointer-events-none absolute bottom-1 right-1 rounded bg-white/80 px-1 text-xs font-bold">
                {current.char}
              </span>
            </span>
          ) : (
            <span className="text-4xl font-semibold text-stone-600" data-testid="non-letter">
              {current.kind === "space" ? "·" : current.char}
            </span>
          )}
          <div className="flex flex-col gap-1">
            <span
              className="text-sm text-stone-500"
              data-testid="fingerspell-progress"
            >
              letter {Math.min(index + 1, steps.length)} of {steps.length}
            </span>
            <span className="text-xs text-stone-400">fingerspelling letter by letter</span>
          </div>
        </div>
      )}
    </div>
  );
}
