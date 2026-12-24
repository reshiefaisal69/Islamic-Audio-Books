import type { SavedAudiobook } from "./types";

export const MAX_AUDIO_BYTES = 500 * 1024 * 1024;

export class LibraryError extends Error {
  constructor(message: string, public readonly status = 400) {
    super(message);
  }
}

export interface SaveRequest {
  title: string;
  language: "en" | "ur";
  narrator: string;
  durationSeconds: number;
  sizeBytes: number;
  sourceUrl?: string;
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Checks the details sent with an audiobook to save. Throws LibraryError with a message for the reader. */
export function parseSaveRequest(body: unknown): SaveRequest {
  const b = (body ?? {}) as Record<string, unknown>;
  const title = text(b.title, 200);
  if (!title) throw new LibraryError("Give the audiobook a title.");
  if (b.language !== "en" && b.language !== "ur") throw new LibraryError("The language must be English or Urdu.");
  const narrator = text(b.narrator, 60);
  if (!narrator) throw new LibraryError("Say which narrator read the book.");
  const durationSeconds = Number(b.durationSeconds);
  const sizeBytes = Number(b.sizeBytes);
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0 || durationSeconds > 200 * 3600) {
    throw new LibraryError("The audio length is missing or wrong.");
  }
  if (!Number.isInteger(sizeBytes) || sizeBytes <= 0 || sizeBytes > MAX_AUDIO_BYTES) {
    throw new LibraryError("The audio file is empty or larger than 500 MB.");
  }
  let sourceUrl: string | undefined;
  if (typeof b.sourceUrl === "string" && b.sourceUrl) {
    try {
      const u = new URL(b.sourceUrl);
      if (u.protocol === "https:" && (u.hostname === "archive.org" || u.hostname === "www.archive.org")) {
        sourceUrl = u.toString();
      }
    } catch {
      // Ignore a bad link; it is optional.
    }
  }
  return { title, language: b.language, narrator, durationSeconds: Math.round(durationSeconds), sizeBytes, sourceUrl };
}

/** True when a URL points at a file this app uploaded to its Vercel Blob store. */
export function isOwnBlobUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return (
      u.protocol === "https:" &&
      u.hostname.endsWith(".public.blob.vercel-storage.com") &&
      u.pathname.startsWith("/library/audio/") &&
      u.pathname.endsWith(".mp3")
    );
  } catch {
    return false;
  }
}

export function newId(now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);
  return `${stamp}-${crypto.randomUUID().slice(0, 8)}`;
}

/** Newest first. */
export function sortLibrary(items: SavedAudiobook[]): SavedAudiobook[] {
  return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export const ID_PATTERN = /^\d{14}-[0-9a-f]{8}$/;
