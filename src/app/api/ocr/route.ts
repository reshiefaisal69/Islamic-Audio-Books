import { ocrEngine } from "@/lib/ocr/engine";
import { DEFAULT_GEMINI_MODEL, geminiOcr } from "@/lib/ocr/gemini";
import { OcrError, googleVisionOcr } from "@/lib/ocr/google-vision";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BASE64_CHARS = 4 * 1024 * 1024;

/**
 * POST { image: base64 JPEG, language } -> { text }.
 * Uses Gemini when GEMINI_API_KEY is set, otherwise Google Cloud Vision when GOOGLE_VISION_API_KEY is set.
 */
export async function POST(request: Request) {
  const engine = ocrEngine();
  if (engine === "browser") return Response.json({ error: "Cloud OCR is not set up on this server." }, { status: 404 });

  const body = (await request.json().catch(() => null)) as { image?: unknown; language?: unknown } | null;
  const image = typeof body?.image === "string" ? body.image : "";
  const language = body?.language === "ur" ? "ur" : "en";
  if (!image || !/^[A-Za-z0-9+/=]+$/.test(image)) return Response.json({ error: "Send one page image." }, { status: 400 });
  if (image.length > MAX_BASE64_CHARS) return Response.json({ error: "This page image is too large." }, { status: 413 });

  try {
    const text =
      engine === "gemini"
        ? await geminiOcr(image, language, process.env.GEMINI_API_KEY!.trim(), process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL)
        : await googleVisionOcr(image, language, process.env.GOOGLE_VISION_API_KEY!.trim());
    return Response.json({ text });
  } catch (e) {
    if (e instanceof OcrError) {
      return Response.json({ error: e.message, retryable: e.status === 429 || e.status === 503 }, { status: e.status });
    }
    console.error("ocr failed", e);
    return Response.json({ error: "Cloud OCR failed on this page.", retryable: true }, { status: 502 });
  }
}
