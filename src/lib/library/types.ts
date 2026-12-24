import type { Language } from "../tts/types";

/** One audiobook saved to the app's library. */
export interface SavedAudiobook {
  id: string;
  title: string;
  language: Language;
  /** The narrator's display name, e.g. "Asad". */
  narrator: string;
  durationSeconds: number;
  sizeBytes: number;
  /** Where the MP3 can be played or downloaded from. */
  audioUrl: string;
  /** archive.org page the book came from, if any. */
  sourceUrl?: string;
  /** ISO time it was saved. */
  createdAt: string;
}

/**
 * Where saved audiobooks live.
 * - blob: Vercel Blob (production), set by BLOB_READ_WRITE_TOKEN.
 * - local: files under ./data/library, for development only.
 * - off: saving and browsing are unavailable.
 */
export type LibraryMode = "blob" | "local" | "off";

export interface LibraryStatus {
  mode: LibraryMode;
  /** false when LIBRARY_SAVING=closed: the library can be browsed but not added to. */
  saving: boolean;
}
