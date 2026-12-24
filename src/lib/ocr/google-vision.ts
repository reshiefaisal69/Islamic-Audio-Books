import "server-only";
import type { Language } from "../tts/types";

const ENDPOINT = "https://vision.googleapis.com/v1/images:annotate";

export class OcrError extends Error {
  constructor(message: string, public readonly status = 502) {
    super(message);
  }
}

/**
 * Reads one page image with Google Cloud Vision's document text detection,
 * which handles Urdu Nastaliq far better than Tesseract. 1,000 pages a month are free.
 */
export async function googleVisionOcr(imageBase64: string, language: Language, apiKey: string): Promise<string> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": apiKey },
    body: JSON.stringify({
      requests: [
        {
          image: { content: imageBase64 },
          features: [{ type: "DOCUMENT_TEXT_DETECTION" }],
          imageContext: { languageHints: [language] },
        },
      ],
    }),
  });
  if (!res.ok) {
    const hint = res.status === 403 ? " Check that the Cloud Vision API is enabled for GOOGLE_VISION_API_KEY." : "";
    throw new OcrError(`Google Cloud Vision returned ${res.status}.${hint}`);
  }
  const body = (await res.json()) as {
    responses?: { fullTextAnnotation?: { text?: string }; error?: { message?: string } }[];
  };
  const first = body.responses?.[0];
  if (first?.error) throw new OcrError(`Google Cloud Vision could not read the page: ${first.error.message ?? "unknown error"}`);
  return first?.fullTextAnnotation?.text ?? "";
}
