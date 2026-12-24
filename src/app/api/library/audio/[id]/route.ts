import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { LOCAL_DIR, libraryStatus } from "@/lib/library/store";
import { ID_PATTERN } from "@/lib/library/validate";

export const runtime = "nodejs";

/** Development only: serves an MP3 saved under ./data/library. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (libraryStatus().mode !== "local" || !ID_PATTERN.test(id)) return new Response("Not found", { status: 404 });
  try {
    const audio = await readFile(join(LOCAL_DIR, "audio", `${id}.mp3`));
    return new Response(new Uint8Array(audio), {
      headers: { "Content-Type": "audio/mpeg", "Content-Length": String(audio.length) },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
