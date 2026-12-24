import type { Language } from "../tts/types";

const ARABIC_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g;
const LATIN = /[A-Za-z]/g;

/** Guesses English or Urdu from which script most letters are written in. */
export function detectLanguage(text: string): Language {
  const sample = text.slice(0, 20000);
  const arabic = sample.match(ARABIC_SCRIPT)?.length ?? 0;
  const latin = sample.match(LATIN)?.length ?? 0;
  return arabic > latin ? "ur" : "en";
}

/** Rough listening time: narrators read about 14 characters a second at normal pace. */
export function estimateMinutes(chars: number): number {
  return Math.max(1, Math.round(chars / 14 / 60));
}
