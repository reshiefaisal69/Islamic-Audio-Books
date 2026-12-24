import { NextResponse } from "next/server";
import { ArchiveError, fetchArchiveBook } from "@/lib/archive/fetch";
import { parseArchiveIdentifier } from "@/lib/archive/item";

export const runtime = "nodejs";
export const maxDuration = 60;

/** POST { url } -> the book's text, read from an archive.org item. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { url?: unknown } | null;
  const identifier = typeof body?.url === "string" ? parseArchiveIdentifier(body.url) : null;
  if (!identifier) {
    return NextResponse.json(
      { error: "Paste a link to an archive.org book, like https://archive.org/details/…" },
      { status: 400 },
    );
  }
  try {
    return NextResponse.json(await fetchArchiveBook(identifier));
  } catch (e) {
    if (e instanceof ArchiveError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error("archive fetch failed", e);
    return NextResponse.json({ error: "Could not read this book from archive.org. Try again in a minute." }, { status: 502 });
  }
}
