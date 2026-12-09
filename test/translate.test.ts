import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearTranslationCache,
  friendlyTranslationError,
  translateText,
} from "@/lib/translate";

const MYMEMORY_URL_PREFIX = "https://api.mymemory.translated.net/get";
const LIBRETRANSLATE_URL = "https://translate.disroot.org/translate";

function myMemoryBody(text: string): string {
  return JSON.stringify({ responseData: { translatedText: text }, responseStatus: 200 });
}

function okResponse(body: string): Response {
  return new Response(body, { status: 200, headers: { "Content-Type": "application/json" } });
}

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  clearTranslationCache();
  fetchMock.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("translateText — success paths", () => {
  it("translates with MyMemory on success", async () => {
    fetchMock.mockResolvedValueOnce(okResponse(myMemoryBody("buenos días")));
    const result = await translateText("good morning", "en", "es");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toContain(MYMEMORY_URL_PREFIX);
    expect(result).toEqual({ ok: true, text: "buenos días", provider: "mymemory" });
  });

  it("falls back to LibreTranslate when MyMemory returns 429", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response("rate limited", { status: 429 }))
      .mockResolvedValueOnce(okResponse(JSON.stringify({ translatedText: "buenos días" })));
    const result = await translateText("good morning", "en", "es");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][0]).toBe(LIBRETRANSLATE_URL);
    expect(result).toEqual({ ok: true, text: "buenos días", provider: "libretranslate" });
  });

  it("falls back to LibreTranslate when MyMemory returns malformed JSON", async () => {
    fetchMock
      .mockResolvedValueOnce(okResponse("not json at all"))
      .mockResolvedValueOnce(okResponse(JSON.stringify({ translatedText: "hola" })));
    const result = await translateText("hello", "en", "es");
    expect(result).toEqual({ ok: true, text: "hola", provider: "libretranslate" });
  });

  it("falls back to LibreTranslate when MyMemory returns an empty translation", async () => {
    fetchMock
      .mockResolvedValueOnce(okResponse(JSON.stringify({ responseData: { translatedText: "" } })))
      .mockResolvedValueOnce(okResponse(JSON.stringify({ translatedText: "hola" })));
    const result = await translateText("hello", "en", "es");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.text).toBe("hola");
  });
});

describe("translateText — cache", () => {
  it("serves a repeated phrase from cache with no network call", async () => {
    fetchMock.mockResolvedValueOnce(okResponse(myMemoryBody("hola")));
    await translateText("hello", "en", "es");
    await translateText("hello", "en", "es");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("distinguishes language pairs and text in the cache key", async () => {
    fetchMock
      .mockResolvedValueOnce(okResponse(myMemoryBody("hola")))
      .mockResolvedValueOnce(okResponse(myMemoryBody("bonjour")))
      .mockResolvedValueOnce(okResponse(myMemoryBody("adiós")));
    await translateText("hello", "en", "es");
    await translateText("hello", "en", "fr" as never); // different pair
    await translateText("goodbye", "en", "es"); // different text
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});

describe("translateText — failure classification", () => {
  it.each([
    ["timeout", () => new DOMException("The operation was aborted.", "AbortError")],
    ["network", () => new TypeError("fetch failed")],
  ] as const)("maps a fetch rejection of %s to the right kind", async (expectedKind, makeError) => {
    const err = makeError();
    fetchMock.mockRejectedValueOnce(err).mockRejectedValueOnce(err);
    const result = await translateText("hello", "en", "es");
    expect(result).toEqual({ ok: false, kind: expectedKind });
  });

  it("reports network failure when the connection is refused (offline)", async () => {
    const err = new TypeError("fetch failed");
    fetchMock.mockRejectedValueOnce(err).mockRejectedValueOnce(err);
    const result = await translateText("hello", "en", "es");
    expect(result).toEqual({ ok: false, kind: "network" });
  });

  it("reports rate_limit only when both providers return 429", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response("rate limited", { status: 429 }))
      .mockResolvedValueOnce(new Response("rate limited", { status: 429 }));
    const result = await translateText("hello", "en", "es");
    expect(result).toEqual({ ok: false, kind: "rate_limit" });
  });

  it("reports unavailable on 5xx from both providers", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response("boom", { status: 500 }))
      .mockResolvedValueOnce(new Response("boom", { status: 503 }));
    const result = await translateText("hello", "en", "es");
    expect(result).toEqual({ ok: false, kind: "unavailable" });
  });

  it("reports unavailable on malformed JSON from both providers", async () => {
    fetchMock
      .mockResolvedValueOnce(okResponse("{broken"))
      .mockResolvedValueOnce(okResponse("{also broken"));
    const result = await translateText("hello", "en", "es");
    expect(result).toEqual({ ok: false, kind: "unavailable" });
  });

  it("aborts after the 5-second timeout and reports timeout", async () => {
    vi.useFakeTimers();
    // Never-settling fetch: only the internal AbortController can end it.
    fetchMock.mockImplementation(
      (_url: unknown, init: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener("abort", () =>
            reject(new DOMException("The operation was aborted.", "AbortError")),
          );
        }),
    );
    const pending = translateText("hello", "en", "es");
    // advanceTimersByTimeAsync drains microtasks between firings, so the
    // secondary provider's own 5s timer (scheduled mid-chain) also fires.
    await vi.advanceTimersByTimeAsync(20_000);
    const result = await pending;
    expect(result).toEqual({ ok: false, kind: "timeout" });
    vi.useRealTimers();
  });
});

describe("failure invariants", () => {
  it("never rejects — every failure resolves with ok:false", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed")).mockRejectedValueOnce(new Error("x"));
    await expect(translateText("hello", "en", "es")).resolves.toBeTypeOf("object");
  });

  it("maps each error kind to the spec's friendly string", () => {
    expect(friendlyTranslationError("timeout")).toBe("Translation is taking too long.");
    expect(friendlyTranslationError("network")).toBe(
      "Can't reach the translation service — check your connection.",
    );
    expect(friendlyTranslationError("rate_limit")).toBe(
      "The translator needs a short break — try again in a moment.",
    );
    expect(friendlyTranslationError("unavailable")).toBe(
      "Translation isn't available right now.",
    );
  });
});
