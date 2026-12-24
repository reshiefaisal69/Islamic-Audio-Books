import { ArchiveError, archiveFetch } from "@/lib/archive/fetch";
import { downloadUrl, parseArchiveIdentifier } from "@/lib/archive/item";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 150 * 1024 * 1024;

/**
 * GET ?id=<item>&name=<file.pdf> -> the PDF, streamed from archive.org.
 * Used only when the browser can't download from archive.org itself, so OCR can read the pages.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const id = parseArchiveIdentifier(params.get("id") ?? "");
  const name = params.get("name") ?? "";
  if (!id || !name.toLowerCase().endsWith(".pdf") || name.includes("..") || name.startsWith("/")) {
    return Response.json({ error: "Ask for one PDF of an archive.org item." }, { status: 400 });
  }
  try {
    const res = await archiveFetch(downloadUrl(id, name));
    if (!res.ok || !res.body) return Response.json({ error: `archive.org returned ${res.status}.` }, { status: 502 });
    const length = Number(res.headers.get("content-length") ?? 0);
    if (length > MAX_BYTES) return Response.json({ error: "This PDF is too large to read here." }, { status: 413 });
    // Stop streaming if archive.org sends more than the limit without saying so up front.
    let sent = 0;
    const limit = new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        sent += chunk.length;
        if (sent > MAX_BYTES) controller.error(new Error("PDF too large"));
        else controller.enqueue(chunk);
      },
    });
    return new Response(res.body.pipeThrough(limit), {
      headers: {
        "Content-Type": "application/pdf",
        ...(length ? { "Content-Length": String(length) } : {}),
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (e) {
    if (e instanceof ArchiveError) return Response.json({ error: e.message }, { status: e.status });
    return Response.json({ error: "Could not download the PDF from archive.org." }, { status: 502 });
  }
}
