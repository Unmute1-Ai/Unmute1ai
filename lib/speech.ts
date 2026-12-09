/** SpeechSynthesis wrapper — browser-only, so calls are guarded. */

export function speechSynthesisSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function cancelSpeech(): void {
  if (!speechSynthesisSupported()) return;
  window.speechSynthesis.cancel();
}

export function speakText(text: string, langTag: string, rate = 1): void {
  if (!speechSynthesisSupported() || text.trim() === "") return;
  cancelSpeech();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = langTag;
  utterance.rate = rate;
  // Prefer a voice matching the language; fall back to the default voice.
  const voices = window.speechSynthesis.getVoices();
  const match = voices.find((v) => v.lang.toLowerCase().startsWith(langTag.slice(0, 2).toLowerCase()));
  if (match) utterance.voice = match;
  window.speechSynthesis.speak(utterance);
}
