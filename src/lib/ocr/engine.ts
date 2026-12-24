export type OcrEngine = "browser" | "gemini" | "google-vision";

/** Which reader turns page images into text: Gemini first, then Cloud Vision, else Tesseract in the browser. */
export function ocrEngine(env: Record<string, string | undefined> = process.env): OcrEngine {
  if (env.GEMINI_API_KEY?.trim()) return "gemini";
  if (env.GOOGLE_VISION_API_KEY?.trim()) return "google-vision";
  return "browser";
}
