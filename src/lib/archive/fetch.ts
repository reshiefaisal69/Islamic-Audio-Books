import "server-only";
import { extractText, getDocumentProxy } from "unpdf";
import { assessQuality, cleanPage, guessLanguage } from "../book/clean";
import type { Book, TextQuality } from "../book/types";
import { detectLanguage } from "../text/language";
import {
  choosePdf,
  chooseTextSource,
  downloadUrl,
  firstString,
  isLendingOnly,
  languageFromMetadata,
  type ArchiveMetadata,
} from "./item";

const MAX_TEXT_BYTES = 40 * 1024 * 1024;
const MAX_PDF_BYTES = 80 * 1024 * 1024;

export class ArchiveError extends Error {
  constructor(message: string, public readonly status = 422) {
    super(message);
  }
}

function isArchiveHost(url: URL): boolean {
  const host = url.hostname.toLowerCase();
  return url.protocol === "https:" && (host === "archive.org" || host.endsWith(".archive.org"));
}

/** Fetches a file, following redirects only while they stay on archive.org. */
export async function archiveFetch(url: string): Promise<Response> {
  let current = new URL(url);
  for (let hop = 0; hop < 6; hop++) {
    if (!isArchiveHost(current)) {
      throw new ArchiveError("archive.org sent the download somewhere else, so it was stopped.", 502);
    }
    const res = await fetch(current, { redirect: "manual" });
    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location) {
      current = new URL(location, current);
      continue;
    }
    return res;
  }
  throw new ArchiveError("archive.org redirected too many times.", 502);
}

async function download(url: string, limit: number): Promise<Uint8Array> {
  const res = await archiveFetch(url);
  if (!res.ok) throw new ArchiveError(`archive.org returned ${res.status} for the book file.`, 502);
  const declared = Number(res.headers.get("content-length") ?? 0);
  if (declared > limit) throw new ArchiveError("This book file is too large to read here.", 413);
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.length > limit) throw new ArchiveError("This book file is too large to read here.", 413);
  return bytes;
}

export interface ArchivePdf {
  /** Direct archive.org address, for the browser to try first. */
  url: string;
  /** Same file through this app's server, for when the browser can't fetch archive.org directly. */
  proxyUrl: string;
  sizeBytes: number;
}

export async function fetchArchiveBook(
  identifier: string,
): Promise<{ book: Book; quality: TextQuality; pdf: ArchivePdf | null }> {
  const metaRes = await archiveFetch(`https://archive.org/metadata/${encodeURIComponent(identifier)}`);
  if (!metaRes.ok) throw new ArchiveError(`archive.org returned ${metaRes.status} for this item.`, 502);
  const meta = (await metaRes.json()) as ArchiveMetadata;
  const files = meta.files ?? [];
  if (!meta.metadata || files.length === 0) throw new ArchiveError("No archive.org item has this address.", 404);
  if (meta.is_dark) throw new ArchiveError("This archive.org item has been taken down.", 410);

  const source = chooseTextSource(files);
  if (!source) {
    throw new ArchiveError(
      isLendingOnly(files)
        ? "This book is only available to borrow on archive.org, so its text can't be downloaded."
        : "This item has no PDF or text file to read.",
    );
  }

  const fileUrl = downloadUrl(identifier, source.file.name);

  let pages: string[];
  if (source.kind === "text") {
    const bytes = await download(fileUrl, MAX_TEXT_BYTES);
    const text = new TextDecoder("utf-8").decode(bytes);
    // archive.org separates OCR'd pages with form feeds.
    pages = text.split("\f").map(cleanPage).filter(Boolean);
  } else {
    const bytes = await download(fileUrl, MAX_PDF_BYTES);
    const pdf = await getDocumentProxy(bytes);
    const { text } = await extractText(pdf, { mergePages: false });
    pages = (text as string[]).map(cleanPage);
  }

  const title = firstString(meta.metadata.title)?.trim() || identifier;
  const statedLanguage = languageFromMetadata(meta.metadata.language);
  const language = statedLanguage ?? guessLanguage(pages, detectLanguage(pages.join("\n")));
  const book: Book = {
    title,
    source: "archive",
    pages,
    language,
    sourceUrl: `https://archive.org/details/${identifier}`,
  };

  const pdfFile = choosePdf(files);
  const pdf = pdfFile
    ? {
        url: downloadUrl(identifier, pdfFile.name),
        proxyUrl: `/api/archive/file?id=${encodeURIComponent(identifier)}&name=${encodeURIComponent(pdfFile.name)}`,
        sizeBytes: Number(pdfFile.size ?? 0),
      }
    : null;
  return { book, quality: assessQuality(pages, statedLanguage), pdf };
}
