"use client";

import type { LangCode } from "@/lib/types";
import { LANGUAGES } from "@/lib/types";

interface LanguageBarProps {
  source: LangCode;
  target: LangCode;
  onSourceChange: (lang: LangCode) => void;
  onTargetChange: (lang: LangCode) => void;
  onSwap: () => void;
}

function LangSelect({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: LangCode;
  onChange: (lang: LangCode) => void;
}) {
  return (
    <label htmlFor={id} className="flex items-center gap-1 text-xs text-stone-600">
      {label}
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as LangCode)}
        className="rounded-md border border-stone-300 bg-white px-2 py-1 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
      >
        {(Object.keys(LANGUAGES) as LangCode[]).map((code) => (
          <option key={code} value={code}>
            {LANGUAGES[code].label}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function LanguageBar({
  source,
  target,
  onSourceChange,
  onTargetChange,
  onSwap,
}: LanguageBarProps) {
  return (
    <div
      className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2"
      data-testid="language-bar"
    >
      <LangSelect
        id="source-lang"
        label="From"
        value={source}
        onChange={onSourceChange}
      />
      <button
        type="button"
        onClick={onSwap}
        data-testid="swap-button"
        aria-label="Swap source and target languages"
        className="rounded-md border border-stone-300 px-2 py-1 text-sm hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
      >
        ⇄
      </button>
      <LangSelect
        id="target-lang"
        label="To"
        value={target}
        onChange={onTargetChange}
      />
    </div>
  );
}
