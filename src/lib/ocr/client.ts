// Browser-only: reads the words off scanned pages, either with Tesseract in the browser
// (engine and data served from /ocr, see _tools/copy-ocr-assets.mjs) or through /api/ocr
// (Gemini or Google Cloud Vision).
import type { PDFDocumentProxy } from "pdfjs-dist";
import { renderPage } from "../pdf/client";
import type { Language } from "../tts/types";
import type { OcrEngine } from "./engine";

const TESSERACT_LANG: Record<Language, string> = { en: "eng", ur: "urd" };

export interface OcrProgress {
  page: number;
  done: number;
  total: number;
  /** Set while waiting out a rate limit before trying the page again. */
  waitingSeconds?: number;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function ocrPages(
  pdf: PDFDocumentProxy,
  pageNumbers: number[],
  language: Language,
  onProgress: (p: OcrProgress) => void,
  engine: OcrEngine = "browser",
): Promise<Map<number, string>> {
  return engine === "browser"
    ? browserOcr(pdf, pageNumbers, language, onProgress)
    : cloudOcr(pdf, pageNumbers, language, onProgress);
}

/** Sends one page to /api/ocr, waiting and retrying when the service's rate limit is hit. */
async function readPageInCloud(image: string, language: Language, onWait: (seconds: number) => void): Promise<string> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch("/api/ocr", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image, language }),
    });
    const body = (await res.json().catch(() => ({}))) as { text?: string; error?: string; retryable?: boolean };
    if (res.ok) return body.text ?? "";
    if (!body.retryable || attempt >= 6) throw new Error(body.error ?? `cloud OCR returned ${res.status}`);
    // Free tiers allow a few pages a minute: back off 10, 20, 40, 60, 60 seconds.
    const seconds = Math.min(60, 10 * 2 ** (attempt - 1));
    onWait(seconds);
    await wait(seconds * 1000);
  }
}

/** Sends each page image to /api/ocr (Gemini or Google Cloud Vision). */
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
    const text = await readPageInCloud(image, language, (seconds) =>
      onProgress({ page: n, done: i, total: pageNumbers.length, waitingSeconds: seconds }),
    );
    results.set(n, text);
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
