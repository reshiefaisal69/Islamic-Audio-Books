import "server-only";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { BlobNotFoundError, BlobPreconditionFailedError, head, put } from "@vercel/blob";
import type { LibraryStatus, SavedAudiobook } from "./types";
import { sortLibrary } from "./validate";

// One index file lists every saved audiobook. Reading it costs one cheap "simple"
// operation, where listing a folder would cost an "advanced" one; the Hobby plan
// allows 2,000 advanced operations a month.
const INDEX = "library/index.json";
const CACHE_MS = 60_000;
let cached: { at: number; items: SavedAudiobook[] } | null = null;
export const LOCAL_DIR = join(process.cwd(), "data", "library");

export function libraryStatus(env: Record<string, string | undefined> = process.env): LibraryStatus {
  const saving = env.LIBRARY_SAVING?.trim().toLowerCase() !== "closed";
  if (env.LIBRARY_ENABLED?.trim().toLowerCase() === "false") return { mode: "off", saving: false };
  if (env.BLOB_READ_WRITE_TOKEN?.trim()) return { mode: "blob", saving };
  // Files on the server's own disk don't survive a serverless deploy, so only use them in development.
  if (env.NODE_ENV !== "production") return { mode: "local", saving };
  return { mode: "off", saving: false };
}

async function readBlobIndex(): Promise<{ items: SavedAudiobook[]; etag?: string }> {
  try {
    const meta = await head(INDEX);
    // The etag in the address skips any copy the CDN cached before the last save.
    const res = await fetch(`${meta.url}?v=${encodeURIComponent(meta.etag)}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`index fetch returned ${res.status}`);
    return { items: (await res.json()) as SavedAudiobook[], etag: meta.etag };
  } catch (e) {
    if (e instanceof BlobNotFoundError) return { items: [] };
    throw e;
  }
}

export async function listLibrary(): Promise<SavedAudiobook[]> {
  const { mode } = libraryStatus();
  if (mode === "blob") {
    if (cached && Date.now() - cached.at < CACHE_MS) return cached.items;
    const items = sortLibrary((await readBlobIndex()).items);
    cached = { at: Date.now(), items };
    return items;
  }
  if (mode === "local") {
    const dir = join(LOCAL_DIR, "meta");
    const files = await readdir(dir).catch(() => [] as string[]);
    const items = await Promise.all(
      files.filter((f) => f.endsWith(".json")).map(async (f) => JSON.parse(await readFile(join(dir, f), "utf8"))),
    );
    return sortLibrary(items as SavedAudiobook[]);
  }
  return [];
}

export async function saveMeta(entry: SavedAudiobook): Promise<void> {
  const { mode } = libraryStatus();
  if (mode === "blob") {
    // Two saves at once must not drop each other's entry: write only if the index
    // is still the version we read, otherwise read it again and retry.
    for (let attempt = 0; attempt < 5; attempt++) {
      const { items, etag } = await readBlobIndex();
      try {
        await put(INDEX, JSON.stringify([...items.filter((i) => i.id !== entry.id), entry]), {
          access: "public",
          contentType: "application/json",
          addRandomSuffix: false,
          allowOverwrite: true,
          cacheControlMaxAge: 60,
          ...(etag ? { ifMatch: etag } : {}),
        });
        cached = null;
        return;
      } catch (e) {
        if (!(e instanceof BlobPreconditionFailedError)) throw e;
      }
    }
    throw new Error("The library was busy. Try saving again.");
  }
  if (mode === "local") {
    await mkdir(join(LOCAL_DIR, "meta"), { recursive: true });
    await writeFile(join(LOCAL_DIR, "meta", `${entry.id}.json`), JSON.stringify(entry, null, 2));
    return;
  }
  throw new Error("The library is turned off on this server.");
}
