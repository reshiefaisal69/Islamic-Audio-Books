import { normalizeText } from "../text/chunk";
import type { TextQuality } from "./types";

const PAGE_NUMBER_LINE = /^\s*[-–—(]?\s*[0-9\u0660-\u0669\u06F0-\u06F9]{1,4}\s*[-–—)]?\s*$/;

/** Cleans one page of extracted PDF text: drops bare page numbers and rejoins hyphenated words. */
export function cleanPage(raw: string): string {
  const lines = normalizeText(raw)
    .split("\n")
    .filter((line) => !PAGE_NUMBER_LINE.test(line));
  return lines
    .join("\n")
    .replace(/([A-Za-z])-\n([a-z])/g, "$1$2")
    .trim();
}

const LETTER = /\p{L}/gu;
const ARABIC = /[\u0600-\u06FF\u0750-\u077F]/g;
const SUSPICIOUS = /[\uE000-\uF8FF\u00C0-\u00FF\u0080-\u00BF\uFFFD]/g;

/** Judges whether extracted text can be read aloud, or the book needs OCR first. */
export function assessQuality(pages: string[]): TextQuality {
  if (pages.length === 0) return "scanned";
  const text = pages.join("\n");
  const emptyPages = pages.filter((p) => (p.match(LETTER)?.length ?? 0) < 40).length;
  if (emptyPages / pages.length > 0.6) return "scanned";

  const letters = text.match(LETTER)?.length ?? 0;
  const suspicious = text.match(SUSPICIOUS)?.length ?? 0;
  const arabic = text.match(ARABIC)?.length ?? 0;
  if (letters === 0) return "scanned";
  // Legacy Urdu fonts map glyphs onto Latin-1 or private-use code points.
  if (suspicious / letters > 0.15 && arabic / letters < 0.5) return "garbled";
  return "good";
}

export function countChars(pages: string[]): number {
  return pages.reduce((n, p) => n + p.length, 0);
}
