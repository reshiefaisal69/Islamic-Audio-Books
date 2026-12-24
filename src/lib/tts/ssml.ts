import type { Pace } from "./types";

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Pace as an SSML prosody rate, e.g. 0.9 -> "-10%". */
export function paceToRate(pace: Pace): string {
  const pct = Math.round((pace - 1) * 100);
  return `${pct >= 0 ? "+" : ""}${pct}%`;
}

export function buildSsml(text: string, voice: string, locale: string, pace: Pace): string {
  return (
    `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${locale}">` +
    `<voice name="${voice}"><prosody rate="${paceToRate(pace)}">${escapeXml(text)}</prosody></voice>` +
    `</speak>`
  );
}
