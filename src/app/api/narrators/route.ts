import { NextResponse } from "next/server";
import { libraryStatus } from "@/lib/library/store";
import { resolveProvider } from "@/lib/tts/registry";

export const runtime = "nodejs";

/** GET -> the active voice service and its narrators. */
export async function GET() {
  try {
    const provider = resolveProvider();
    return NextResponse.json({
      provider: { id: provider.id, label: provider.label },
      narrators: provider.narrators().map(({ id, name, language, gender, accent }) => ({ id, name, language, gender, accent })),
      maxChunkChars: { en: provider.maxChunkChars("en"), ur: provider.maxChunkChars("ur") },
      // Which OCR reads scanned pages: Google Cloud Vision when its key is set, otherwise Tesseract in the browser.
      ocr: process.env.GOOGLE_VISION_API_KEY?.trim() ? "google-vision" : "browser",
      library: libraryStatus(),
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
