import type { LangCode, TranslationErrorKind } from "./types";

/**
 * Keyless translation with a provider chain: exact-text cache, then MyMemory,
 * then LibreTranslate. Every failure resolves (never throws) with a typed
 * errorKind so the UI can render a friendly message while the original text
 * stays visible.
 */

const TRANSLATE_TIMEOUT_MS = 5_000;

const MYMEMORY_URL = "https://api.mymemory.translated.net/get";
const LIBRETRANSLATE_URL = "https://translate.disroot.org/translate";

export interface TranslateSuccess {
  ok: true;
  text: string;
  provider: "mymemory" | "libretranslate" | "cache";
}

export interface TranslateFailure {
  ok: false;
  kind: TranslationErrorKind;
}

export type TranslateResult = TranslateSuccess | TranslateFailure;

export interface TranslateOptions {
  signal?: AbortSignal;
}

// Module-level exact-text + language-pair cache; re-sending a phrase
// costs no network call.
const cache = new Map<string, string>();

export function clearTranslationCache(): void {
  cache.clear();
}

export function friendlyTranslationError(kind: TranslationErrorKind): string {
  switch (kind) {
    case "timeout":
      return "Translation is taking too long.";
    case "network":
      return "Can't reach the translation service — check your connection.";
    case "rate_limit":
      return "The translator needs a short break — try again in a moment.";
    case "unavailable":
      return "Translation isn't available right now.";
  }
}

function cacheKey(text: string, from: LangCode, to: LangCode): string {
  return `${from}|${to}|${text}`;
}

/** Resolve with a typed failure instead of throwing, per the spec's invariants. */
function classifyError(err: unknown): TranslateFailure {
  if (err instanceof DOMException && err.name === "AbortError") {
    return { ok: false, kind: "timeout" };
  }
  if (err instanceof Error && err.name === "AbortError") {
    return { ok: false, kind: "timeout" };
  }
  if (err instanceof ProviderHttpError) {
    return err.status === 429
      ? { ok: false, kind: "rate_limit" }
      : { ok: false, kind: "unavailable" };
  }
  if (err instanceof TypeError) {
    // fetch() rejects with TypeError on network failure / offline
    return { ok: false, kind: "network" };
  }
  return { ok: false, kind: "unavailable" };
}

class ProviderHttpError extends Error {
  public constructor(public readonly status: number) {
    super(`Translation provider responded with HTTP ${status}`);
    this.name = "ProviderHttpError";
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  signal?: AbortSignal,
): Promise<Response> {
  // Internal 5s timeout, combined with any caller-provided signal.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TRANSLATE_TIMEOUT_MS);
  const onExternalAbort = () => controller.abort();
  signal?.addEventListener("abort", onExternalAbort, { once: true });
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onExternalAbort);
  }
}

interface MyMemoryResponse {
  responseData?: { translatedText?: unknown };
  responseStatus?: number | string;
}

async function translateWithMyMemory(
  text: string,
  from: LangCode,
  to: LangCode,
  signal?: AbortSignal,
): Promise<TranslateResult> {
  const url = `${MYMEMORY_URL}?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(`${from}|${to}`)}`;
  let response: Response;
  try {
    response = await fetchWithTimeout(url, { method: "GET" }, signal);
  } catch (err) {
    return classifyError(err);
  }
  if (!response.ok) {
    return classifyError(new ProviderHttpError(response.status));
  }
  let body: MyMemoryResponse;
  try {
    body = (await response.json()) as MyMemoryResponse;
  } catch {
    return { ok: false, kind: "unavailable" };
  }
  const translated = body.responseData?.translatedText;
  if (typeof translated !== "string" || translated.trim() === "") {
    return { ok: false, kind: "unavailable" };
  }
  return { ok: true, text: translated, provider: "mymemory" };
}

interface LibreTranslateResponse {
  translatedText?: unknown;
}

async function translateWithLibreTranslate(
  text: string,
  from: LangCode,
  to: LangCode,
  signal?: AbortSignal,
): Promise<TranslateResult> {
  let response: Response;
  try {
    response = await fetchWithTimeout(
      LIBRETRANSLATE_URL,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: text, source: from, target: to, format: "text" }),
      },
      signal,
    );
  } catch (err) {
    return classifyError(err);
  }
  if (!response.ok) {
    return classifyError(new ProviderHttpError(response.status));
  }
  let body: LibreTranslateResponse;
  try {
    body = (await response.json()) as LibreTranslateResponse;
  } catch {
    return { ok: false, kind: "unavailable" };
  }
  const translated = body.translatedText;
  if (typeof translated !== "string" || translated.trim() === "") {
    return { ok: false, kind: "unavailable" };
  }
  return { ok: true, text: translated, provider: "libretranslate" };
}

export async function translateText(
  text: string,
  from: LangCode,
  to: LangCode,
  options?: TranslateOptions,
): Promise<TranslateResult> {
  const trimmed = text.trim();
  if (trimmed === "") {
    return { ok: false, kind: "unavailable" };
  }
  const key = cacheKey(trimmed, from, to);
  const cached = cache.get(key);
  if (cached !== undefined) {
    return { ok: true, text: cached, provider: "cache" };
  }

  const primary = await translateWithMyMemory(trimmed, from, to, options?.signal);
  if (primary.ok) {
    cache.set(key, primary.text);
    return primary;
  }
  // The primary's typed failure is only final if the secondary also fails —
  // and the secondary's classification wins so the UI sees the true cause.
  const secondary = await translateWithLibreTranslate(
    trimmed,
    from,
    to,
    options?.signal,
  );
  if (secondary.ok) {
    cache.set(key, secondary.text);
    return secondary;
  }
  return secondary;
}
