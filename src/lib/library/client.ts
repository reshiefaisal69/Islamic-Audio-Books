// Browser-side: uploads a finished audiobook and records it in the library.
import type { LibraryMode, SavedAudiobook } from "./types";

export interface SaveInput {
  audio: Blob;
  title: string;
  language: "en" | "ur";
  narrator: string;
  sourceUrl?: string;
}

/** Length of an MP3 in seconds, read by the browser's own audio decoder. */
export function audioDuration(audio: Blob): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(audio);
    const el = new Audio();
    el.preload = "metadata";
    el.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(el.duration);
    };
    el.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read the audio length."));
    };
    el.src = url;
  });
}

export async function saveToLibrary(
  mode: LibraryMode,
  input: SaveInput,
  onProgress?: (pct: number) => void,
): Promise<SavedAudiobook> {
  const durationSeconds = await audioDuration(input.audio);
  const details = {
    title: input.title,
    language: input.language,
    narrator: input.narrator,
    durationSeconds,
    sizeBytes: input.audio.size,
    sourceUrl: input.sourceUrl,
  };

  let res: Response;
  if (mode === "blob") {
    const { upload } = await import("@vercel/blob/client");
    const blob = await upload(`library/audio/${slug(input.title)}.mp3`, input.audio, {
      access: "public",
      contentType: "audio/mpeg",
      handleUploadUrl: "/api/library/upload",
      multipart: input.audio.size > 20 * 1024 * 1024,
      onUploadProgress: ({ percentage }) => onProgress?.(percentage),
    });
    res = await fetch("/api/library", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...details, audioUrl: blob.url }),
    });
  } else if (mode === "local") {
    res = await fetch(`/api/library/local?details=${encodeURIComponent(JSON.stringify(details))}`, {
      method: "POST",
      headers: { "Content-Type": "audio/mpeg" },
      body: input.audio,
    });
  } else {
    throw new Error("Saving is turned off on this server.");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `Saving failed (${res.status}).`);
  onProgress?.(100);
  return body.item as SavedAudiobook;
}

/** A short ASCII-safe file name; Urdu titles fall back to "audiobook". The store adds a random suffix. */
function slug(title: string): string {
  const s = title
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .toLowerCase()
    .slice(0, 60);
  return s || "audiobook";
}
