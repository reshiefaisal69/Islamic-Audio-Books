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

export async function ocrPages(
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
