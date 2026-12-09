import { describe, expect, it } from "vitest";
import {
  LETTER_BEAT_MS,
  MOTION_EXTRA_MS,
  PUNCT_BEAT_MS,
  SPACE_BEAT_MS,
  buildFingerspellTimeline,
  timelineTotalDuration,
} from "@/lib/fingerspell";

describe("buildFingerspellTimeline", () => {
  it("is deterministic — same input, same timeline", () => {
    const a = buildFingerspellTimeline("Feliz");
    const b = buildFingerspellTimeline("Feliz");
    expect(a).toEqual(b);
  });

  it("splits text into one step per character", () => {
    const steps = buildFingerspellTimeline("abc");
    expect(steps).toHaveLength(3);
    expect(steps.map((s) => s.char)).toEqual(["A", "B", "C"]);
  });

  it("gives each letter a fixed beat", () => {
    const steps = buildFingerspellTimeline("hi");
    for (const step of steps) {
      expect(step.durationMs).toBe(LETTER_BEAT_MS);
      expect(step.kind).toBe("letter");
    }
  });

  it("gives spaces a longer hold than letters", () => {
    const steps = buildFingerspellTimeline("a b");
    expect(steps[1]).toMatchObject({ kind: "space", durationMs: SPACE_BEAT_MS });
    expect(steps[1].durationMs).toBeGreaterThan(LETTER_BEAT_MS);
  });

  it("pauses on punctuation with its own beat", () => {
    const steps = buildFingerspellTimeline("hola!");
    expect(steps[steps.length - 1]).toMatchObject({
      kind: "punct",
      char: "!",
      durationMs: PUNCT_BEAT_MS,
    });
  });

  it("flags J and Z with motion and a longer beat", () => {
    // "jazzy" carries two Z's, plus the J.
    const steps = buildFingerspellTimeline("jazzy");
    const flags = steps.filter((s) => s.hasMotion).map((s) => s.char);
    expect(flags).toEqual(["J", "Z", "Z"]);
    for (const step of steps) {
      if (step.hasMotion) {
        expect(step.durationMs).toBe(LETTER_BEAT_MS + MOTION_EXTRA_MS);
      }
    }
  });

  it("does not flag other letters with motion", () => {
    const steps = buildFingerspellTimeline("ABCX");
    expect(steps.every((s) => !s.hasMotion)).toBe(true);
  });

  it("lowercases into uppercase letter signs", () => {
    const steps = buildFingerspellTimeline("hola");
    expect(steps.map((s) => s.char)).toEqual(["H", "O", "L", "A"]);
  });

  it("falls back to symbol steps for numbers and unknown characters", () => {
    const steps = buildFingerspellTimeline("h1?");
    expect(steps[1]).toMatchObject({ kind: "symbol", char: "1" });
    expect(steps[2]).toMatchObject({ kind: "punct", char: "?" });
  });

  it("handles an empty string", () => {
    expect(buildFingerspellTimeline("")).toEqual([]);
  });

  it("keeps multi-word sentences parseable: letters, spaces, punctuation", () => {
    const steps = buildFingerspellTimeline("hi, bye");
    const kinds = steps.map((s) => s.kind);
    expect(kinds).toEqual([
      "letter", "letter", "punct", "space",
      "letter", "letter", "letter",
    ]);
  });
});

describe("timelineTotalDuration", () => {
  it("sums step durations", () => {
    const steps = buildFingerspellTimeline("a b");
    expect(timelineTotalDuration(steps)).toBe(
      LETTER_BEAT_MS + SPACE_BEAT_MS + LETTER_BEAT_MS,
    );
  });
});
