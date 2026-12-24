import "server-only";
import type { Language } from "../tts/types";
import { OcrError } from "./google-vision";

export const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";

const LANGUAGE_NAME: Record<Language, string> = { en: "English", ur: "Urdu" };

/** The instruction sent with every page. Exported for tests. */
export function geminiPrompt(language: Language): string {
  return [
    `This is a scanned page from a book in ${LANGUAGE_NAME[language]}.`,
    "Transcribe all of its text exactly as printed, in the original script.",
    language === "ur"
      ? "Urdu is usually set in Nastaliq; Arabic quotations, Qur'anic verses and poetry stay in Arabic script exactly as printed."
      : "Keep any Arabic quotations in Arabic script exactly as printed.",
    "Keep the reading order and put a blank line between paragraphs and between verses of poetry.",
    "Do not translate, summarise, correct, explain or add anything.",
    "Leave out page numbers, running headers and footers.",
    "Reply with the page's text only. If the page has no text, reply with nothing.",
  ].join(" ");
}

/**
 * Reads one page image with a Gemini model through the Gemini API (a Google AI Studio key).
 * Far more accurate than Tesseract on Urdu Nastaliq.
 */
export async function geminiOcr(
  imageBase64: string,
  language: Language,
  apiKey: string,
  model = DEFAULT_GEMINI_MODEL,
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: geminiPrompt(language) }, { inline_data: { mime_type: "image/jpeg", data: imageBase64 } }],
        },
      ],
      generationConfig: { temperature: 0 },
    }),
  });

  if (res.status === 429) {
    throw new OcrError("Gemini's free limit for now is used up. The app will wait and try this page again.", 429);
  }
  if (!res.ok) {
    const hint =
      res.status === 400 || res.status === 403
        ? " Check GEMINI_API_KEY, and GEMINI_MODEL if you set one."
        : res.status === 404
          ? ` The model "${model}" wasn't found; set GEMINI_MODEL to one listed in Google AI Studio.`
          : "";
    throw new OcrError(`Gemini returned ${res.status}.${hint}`, res.status >= 500 ? 503 : 502);
  }

  const body = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
    promptFeedback?: { blockReason?: string };
  };
  if (body.promptFeedback?.blockReason) {
    throw new OcrError(`Gemini would not read this page (${body.promptFeedback.blockReason}).`);
  }
  const candidate = body.candidates?.[0];
  if (candidate?.finishReason === "RECITATION") {
    throw new OcrError("Gemini stopped because the page matches published text it won't repeat. Try Tesseract for this page.");
  }
  return (candidate?.content?.parts ?? [])
    .filter((p) => !p.thought && typeof p.text === "string")
    .map((p) => p.text)
    .join("")
    .trim();
}
