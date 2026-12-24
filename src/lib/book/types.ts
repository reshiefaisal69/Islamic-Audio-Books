import type { Language } from "../tts/types";

export type BookSource = "upload" | "archive" | "paste";

export interface Book {
  title: string;
  source: BookSource;
  /** One entry per PDF page; a single entry for pasted or plain text. */
  pages: string[];
  language: Language;
  /** archive.org item page, when the book came from there. */
  sourceUrl?: string;
}

export type TextQuality =
  /** Real, readable text. */
  | "good"
  /** Little or no text on most pages: the PDF is pictures of pages and needs OCR. */
  | "scanned"
  /** Text exists but is mostly symbols, as with Urdu PDFs made in InPage with legacy fonts. */
  | "garbled";
