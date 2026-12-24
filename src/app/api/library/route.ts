import { libraryStatus, listLibrary, saveMeta } from "@/lib/library/store";
import type { SavedAudiobook } from "@/lib/library/types";
import { LibraryError, isOwnBlobUrl, newId, parseSaveRequest } from "@/lib/library/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET -> { status, items }: every saved audiobook, newest first. */
export async function GET() {
  const status = libraryStatus();
  try {
    return Response.json({ status, items: await listLibrary() });
  } catch (e) {
    console.error("library list failed", e);
    return Response.json({ status, items: [], error: "Could not load the library." }, { status: 502 });
  }
}

/** POST { title, language, narrator, durationSeconds, sizeBytes, audioUrl, sourceUrl? } -> { item } (Vercel Blob mode). */
export async function POST(request: Request) {
  const status = libraryStatus();
  if (status.mode !== "blob") return Response.json({ error: "Use the local save route in development." }, { status: 404 });
  if (!status.saving) return Response.json({ error: "Saving new audiobooks is closed for now." }, { status: 403 });
  try {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const details = parseSaveRequest(body);
    const audioUrl = typeof body?.audioUrl === "string" ? body.audioUrl : "";
    if (!isOwnBlobUrl(audioUrl)) throw new LibraryError("The audio must be uploaded to this app's library first.");
    const item: SavedAudiobook = { id: newId(), ...details, audioUrl, createdAt: new Date().toISOString() };
    await saveMeta(item);
    return Response.json({ item }, { status: 201 });
  } catch (e) {
    if (e instanceof LibraryError) return Response.json({ error: e.message }, { status: e.status });
    console.error("library save failed", e);
    return Response.json({ error: "Could not save the audiobook." }, { status: 502 });
  }
}
