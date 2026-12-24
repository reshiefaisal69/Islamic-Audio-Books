import { normalizeText } from "../text/chunk";
import type { Language } from "../tts/types";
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
const ARABIC = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g;
const ASCII_LETTER = /[A-Za-z]/g;
// Characters that legacy Urdu fonts (InPage, Jameel Noori, Alvi and similar) put in
// place of real letters: accented Latin, Windows-1252 symbols and private-use code points.
const LEGACY_GLYPH = /[\u00A1-\u00BF\u00C0-\u024F\u02C6-\u02DC\u2013-\u203A\u2122\u2044\uE000-\uF8FF\uFFFD]/g;
const TOKEN = /\S+/g;
const PLAIN_WORD = /^["'(\[]?[A-Za-z][a-z]*(?:['’][a-z]+)?[.,;:!?"')\]]*$/;
const VOWEL = /[aeiouyAEIOUY]/;

const count = (text: string, re: RegExp) => text.match(re)?.length ?? 0;

/** Share of whitespace-separated tokens that look like ordinary words in Latin letters. */
function plainWordShare(text: string): number {
  const tokens = (text.match(TOKEN) ?? []).filter((t) => /[A-Za-z]/.test(t));
  if (tokens.length < 20) return 1;
  return tokens.filter((t) => PLAIN_WORD.test(t) && VOWEL.test(t)).length / tokens.length;
}

/** Share of letters written in Arabic script (Urdu letters). */
export function arabicShare(text: string): number {
  const letters = count(text, LETTER);
  return letters === 0 ? 0 : count(text, ARABIC) / letters;
}

/**
 * Judges one page. "expected" is the book's language when it is known; a page that
 * should be Urdu but isn't written in Urdu letters is unreadable however it looks.
 */
export function assessPage(page: string, expected?: Language): TextQuality {
  const letters = count(page, LETTER);
  if (letters < 40) return "scanned";
  const arabic = arabicShare(page);
  if (expected === "ur" && arabic < 0.6) return "garbled";
  if (arabic >= 0.5) return "good";

  const ascii = count(page, ASCII_LETTER);
  const legacy = count(page, LEGACY_GLYPH);
  if (legacy / Math.max(1, ascii + legacy) > 0.08) return "garbled";
  if (plainWordShare(page) < 0.5) return "garbled";
  return "good";
}

/** Judges whether extracted text can be read aloud, or the book needs OCR first. */
export function assessQuality(pages: string[], expected?: Language): TextQuality {
  if (pages.length === 0) return "scanned";
  const verdicts = pages.map((p) => assessPage(p, expected));
  const scanned = verdicts.filter((v) => v === "scanned").length;
  const garbled = verdicts.filter((v) => v === "garbled").length;
  if (scanned / pages.length > 0.6) return "scanned";
  const withText = pages.length - scanned;
  // A few odd pages (a title page, a table) are fine; a quarter of them is not.
  if (garbled > 0 && garbled / withText > 0.25) return "garbled";
  return "good";
}

/** Legacy-font PDFs are almost always Urdu, so assume Urdu when the text is garbled. */
export function guessLanguage(pages: string[], detected: Language): Language {
  return detected === "en" && assessQuality(pages) === "garbled" ? "ur" : detected;
}

export function countChars(pages: string[]): number {
  return pages.reduce((n, p) => n + p.length, 0);
}
