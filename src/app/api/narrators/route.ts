import { NextResponse } from "next/server";
import { libraryStatus } from "@/lib/library/store";
import { ocrEngine } from "@/lib/ocr/engine";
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
      // Which OCR reads scanned pages: Gemini or Google Cloud Vision when a key is set, otherwise Tesseract.
      ocr: ocrEngine(),
      library: libraryStatus(),
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
