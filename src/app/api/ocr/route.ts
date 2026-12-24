import { OcrError, googleVisionOcr } from "@/lib/ocr/google-vision";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BASE64_CHARS = 4 * 1024 * 1024;

/** POST { image: base64 JPEG/PNG, language } -> { text }. Only when GOOGLE_VISION_API_KEY is set. */
export async function POST(request: Request) {
  const key = process.env.GOOGLE_VISION_API_KEY?.trim();
  if (!key) return Response.json({ error: "Cloud OCR is not set up on this server." }, { status: 404 });

  const body = (await request.json().catch(() => null)) as { image?: unknown; language?: unknown } | null;
  const image = typeof body?.image === "string" ? body.image : "";
  const language = body?.language === "ur" ? "ur" : "en";
  if (!image || !/^[A-Za-z0-9+/=]+$/.test(image)) return Response.json({ error: "Send one page image." }, { status: 400 });
  if (image.length > MAX_BASE64_CHARS) return Response.json({ error: "This page image is too large." }, { status: 413 });

  try {
    return Response.json({ text: await googleVisionOcr(image, language, key) });
  } catch (e) {
    if (e instanceof OcrError) return Response.json({ error: e.message }, { status: e.status });
    return Response.json({ error: "Cloud OCR failed on this page." }, { status: 502 });
  }
}
