import { resolveProvider } from "@/lib/tts/registry";
import { TtsError, type Pace } from "@/lib/tts/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const PACES: Pace[] = [0.9, 1, 1.1];

function json(status: number, body: object) {
  return Response.json(body, { status });
}

/** POST { text, narratorId, pace } -> audio/mpeg for that piece of text. */
export async function POST(request: Request) {
  const limit = Number(process.env.MAX_CHARS_PER_REQUEST) || 5000;
  const body = (await request.json().catch(() => null)) as
    | { text?: unknown; narratorId?: unknown; pace?: unknown }
    | null;

  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!text) return json(400, { error: "There is no text to read." });
  if (text.length > limit) return json(413, { error: `Send at most ${limit} characters at a time.` });

  let provider;
  try {
    provider = resolveProvider();
  } catch (e) {
    return json(500, { error: (e as Error).message });
  }

  const narrator = provider.narrators().find((n) => n.id === body?.narratorId);
  if (!narrator) return json(400, { error: "Choose a narrator from the list." });
  const pace = PACES.includes(body?.pace as Pace) ? (body!.pace as Pace) : 1;

  try {
    const audio = await provider.synthesize({ text, narrator, pace, signal: request.signal });
    return new Response(audio as BodyInit, {
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store", "X-Tts-Provider": provider.id },
    });
  } catch (e) {
    if (e instanceof TtsError) return json(e.status, { error: e.message, retryable: e.retryable });
    console.error("synthesis failed", e);
    return json(502, { error: "The voice service failed on this part of the book.", retryable: true });
  }
}
