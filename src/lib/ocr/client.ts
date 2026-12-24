// Browser-only: reads the words off scanned pages with Tesseract.
// The engine and its English and Urdu data are served from /ocr (see _tools/copy-ocr-assets.mjs).
import type { PDFDocumentProxy } from "pdfjs-dist";
import type { Language } from "../tts/types";
import { renderPage } from "../pdf/client";

const TESSERACT_LANG: Record<Language, string> = { en: "eng", ur: "urd" };

export interface OcrProgress {
  page: number;
  done: number;
  total: number;
}

export type OcrEngine = "browser" | "google-vision";

export async function ocrPages(
  pdf: PDFDocumentProxy,
  pageNumbers: number[],
  language: Language,
  onProgress: (p: OcrProgress) => void,
  engine: OcrEngine = "browser",
): Promise<Map<number, string>> {
  return engine === "google-vision"
    ? cloudOcr(pdf, pageNumbers, language, onProgress)
    : browserOcr(pdf, pageNumbers, language, onProgress);
}

/** Sends each page image to /api/ocr (Google Cloud Vision). */
async function cloudOcr(
  pdf: PDFDocumentProxy,
  pageNumbers: number[],
  language: Language,
  onProgress: (p: OcrProgress) => void,
): Promise<Map<number, string>> {
  const results = new Map<number, string>();
  for (const [i, n] of pageNumbers.entries()) {
    onProgress({ page: n, done: i, total: pageNumbers.length });
    const canvas = await renderPage(pdf, n, 2.5);
    const image = canvas.toDataURL("image/jpeg", 0.85).split(",")[1];
    canvas.width = canvas.height = 0;
    const res = await fetch("/api/ocr", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image, language }),
    });
    const body = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
    if (!res.ok) throw new Error(body.error ?? `cloud OCR returned ${res.status}`);
    results.set(n, body.text ?? "");
  }
  onProgress({ page: pageNumbers.at(-1) ?? 0, done: results.size, total: pageNumbers.length });
  return results;
}

/** Runs Tesseract in the browser. */
async function browserOcr(
  pdf: PDFDocumentProxy,
  pageNumbers: number[],
  language: Language,
  onProgress: (p: OcrProgress) => void,
): Promise<Map<number, string>> {
  const { createWorker, OEM } = await import("tesseract.js");

  // Tesseract reports some load failures only through errorHandler, so turn them into a rejection.
  let fail: (e: Error) => void = () => {};
  const failed = new Promise<never>((_, reject) => (fail = reject));
  const guard = <T,>(p: Promise<T>) => Promise.race([p, failed]);

  const worker = await guard(
    createWorker(TESSERACT_LANG[language], OEM.LSTM_ONLY, {
      workerPath: "/ocr/worker.min.js",
      corePath: "/ocr/core",
      langPath: "/ocr/lang",
      gzip: true,
      errorHandler: (e: unknown) => fail(new Error(String(e))),
    }),
  );

  const results = new Map<number, string>();
  try {
    for (const [i, n] of pageNumbers.entries()) {
      onProgress({ page: n, done: i, total: pageNumbers.length });
      const canvas = await renderPage(pdf, n);
      const { data } = await guard(worker.recognize(canvas));
      results.set(n, data.text);
      canvas.width = canvas.height = 0;
    }
    onProgress({ page: pageNumbers.at(-1) ?? 0, done: results.size, total: pageNumbers.length });
  } finally {
    await worker.terminate();
  }
  return results;
}
