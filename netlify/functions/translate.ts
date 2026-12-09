import { NextResponse } from "next/server";

/**
 * Optional CORS escape hatch (spec assumption A1). Only wired up if MyMemory
 * blocks browser-origin calls; the client would POST {text, from, to} here.
 * Kept server-side so the swap touches one file (lib/translate.ts).
 */

interface TranslateRequestBody {
  text?: unknown;
  from?: unknown;
  to?: unknown;
}

const ALLOWED_LANGS = new Set(["en", "es"]);

export async function POST(request: Request): Promise<NextResponse> {
  let body: TranslateRequestBody;
  try {
    body = (await request.json()) as TranslateRequestBody;
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }
  const { text, from, to } = body;
  if (
    typeof text !== "string" ||
    text.trim() === "" ||
    typeof from !== "string" ||
    typeof to !== "string" ||
    !ALLOWED_LANGS.has(from) ||
    !ALLOWED_LANGS.has(to)
  ) {
    return NextResponse.json(
      { error: "expected { text, from, to } with from/to in {en, es}" },
      { status: 400 },
    );
  }

  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(`${from}|${to}`)}`;
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) {
      return NextResponse.json(
        { error: `translation provider returned HTTP ${response.status}` },
        { status: 502 },
      );
    }
    const data = (await response.json()) as {
      responseData?: { translatedText?: unknown };
    };
    const translated = data.responseData?.translatedText;
    if (typeof translated !== "string" || translated.trim() === "") {
      return NextResponse.json(
        { error: "translation provider returned no text" },
        { status: 502 },
      );
    }
    return NextResponse.json({ translatedText: translated });
  } catch {
    return NextResponse.json(
      { error: "translation provider unreachable" },
      { status: 504 },
    );
  }
}
