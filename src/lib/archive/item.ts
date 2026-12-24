// Pure helpers for archive.org items: which item a link points to, and which file holds its text.

export interface ArchiveFile {
  name: string;
  format?: string;
  size?: string;
  private?: string | boolean;
}

export interface ArchiveMetadata {
  metadata?: { identifier?: string; title?: string | string[]; language?: string | string[] };
  files?: ArchiveFile[];
  is_dark?: boolean;
}

const IDENTIFIER = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;

/** Reads the item identifier from an archive.org link, or a bare identifier. Returns null for anything else. */
export function parseArchiveIdentifier(input: string): string | null {
  const value = input.trim();
  if (IDENTIFIER.test(value) && !value.includes("..")) return value;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();
  if (host !== "archive.org" && host !== "www.archive.org") return null;
  const [kind, id] = url.pathname.split("/").filter(Boolean);
  if (!kind || !id || !["details", "download", "embed", "stream"].includes(kind)) return null;
  const decoded = decodeURIComponent(id);
  return IDENTIFIER.test(decoded) && !decoded.includes("..") ? decoded : null;
}

export type TextSource = { kind: "text"; file: ArchiveFile } | { kind: "pdf"; file: ArchiveFile };

const size = (f: ArchiveFile) => Number(f.size ?? 0);
const isPrivate = (f: ArchiveFile) => f.private === true || f.private === "true";

/**
 * Picks the best file to read the book from. archive.org runs OCR on scanned books
 * and saves the result as *_djvu.txt, so that comes first; then plain text; then a PDF.
 */
export function chooseTextSource(files: ArchiveFile[]): TextSource | null {
  const open = files.filter((f) => !isPrivate(f));
  const largest = (list: ArchiveFile[]) => [...list].sort((a, b) => size(b) - size(a))[0];

  const djvu = open.filter((f) => f.format === "DjVuTXT" || f.name.endsWith("_djvu.txt"));
  if (djvu.length) return { kind: "text", file: largest(djvu) };

  const txt = open.filter((f) => f.name.toLowerCase().endsWith(".txt") && !/_(meta|files)\b/.test(f.name));
  if (txt.length) return { kind: "text", file: largest(txt) };

  const textPdf = open.filter((f) => f.format === "Text PDF" || f.format === "Additional Text PDF");
  if (textPdf.length) return { kind: "pdf", file: largest(textPdf) };

  const pdf = open.filter((f) => f.name.toLowerCase().endsWith(".pdf"));
  if (pdf.length) return { kind: "pdf", file: largest(pdf) };
  return null;
}

/** The item's PDF, for reading page images with OCR when its text is unusable. */
export function choosePdf(files: ArchiveFile[]): ArchiveFile | null {
  const pdfs = files.filter((f) => !isPrivate(f) && f.name.toLowerCase().endsWith(".pdf"));
  if (pdfs.length === 0) return null;
  const rank = (f: ArchiveFile) => (f.format === "Text PDF" ? 2 : f.format === "Image Container PDF" ? 1 : 0);
  return [...pdfs].sort((a, b) => rank(b) - rank(a) || size(b) - size(a))[0];
}

/** archive.org's download address for one file of an item. */
export function downloadUrl(identifier: string, fileName: string): string {
  return `https://archive.org/download/${encodeURIComponent(identifier)}/${fileName
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}

/** True when the item has files, but only for borrowing (archive.org's lending library). */
export function isLendingOnly(files: ArchiveFile[]): boolean {
  const books = files.filter((f) => /\.(pdf|txt|epub)$/i.test(f.name));
  return books.length > 0 && books.every(isPrivate);
}

export function firstString(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

/** archive.org writes languages as codes or names: "urd", "Urdu", "eng", "English". */
export function languageFromMetadata(v: string | string[] | undefined): "en" | "ur" | undefined {
  const list = (Array.isArray(v) ? v : v ? [v] : []).map((s) => s.toLowerCase());
  if (list.some((s) => s.startsWith("ur"))) return "ur";
  if (list.some((s) => s.startsWith("en"))) return "en";
  return undefined;
}
