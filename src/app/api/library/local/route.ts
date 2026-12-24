import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { LOCAL_DIR, libraryStatus, saveMeta } from "@/lib/library/store";
import type { SavedAudiobook } from "@/lib/library/types";
import { LibraryError, MAX_AUDIO_BYTES, newId, parseSaveRequest } from "@/lib/library/validate";

export const runtime = "nodejs";

/** Development only: POST the MP3 as the body, details as ?details=<json>. Saved under ./data/library. */
export async function POST(request: Request) {
  const status = libraryStatus();
  if (status.mode !== "local") return Response.json({ error: "Not available here." }, { status: 404 });
  if (!status.saving) return Response.json({ error: "Saving new audiobooks is closed for now." }, { status: 403 });
  try {
    const raw = new URL(request.url).searchParams.get("details") ?? "";
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new LibraryError("The audiobook's details are missing.");
    }
    const details = parseSaveRequest(parsed);
    const audio = new Uint8Array(await request.arrayBuffer());
    if (audio.length === 0 || audio.length > MAX_AUDIO_BYTES) throw new LibraryError("The audio file is empty or too large.");
    const id = newId();
    await mkdir(join(LOCAL_DIR, "audio"), { recursive: true });
    await writeFile(join(LOCAL_DIR, "audio", `${id}.mp3`), audio);
    const item: SavedAudiobook = {
      id,
      ...details,
      sizeBytes: audio.length,
      audioUrl: `/api/library/audio/${id}`,
      createdAt: new Date().toISOString(),
    };
    await saveMeta(item);
    return Response.json({ item }, { status: 201 });
  } catch (e) {
    if (e instanceof LibraryError) return Response.json({ error: e.message }, { status: e.status });
    console.error("local save failed", e);
    return Response.json({ error: "Could not save the audiobook." }, { status: 500 });
  }
}
