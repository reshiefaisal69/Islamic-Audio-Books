// Browser-only: reads a PDF the reader picked, without uploading it anywhere.
import type { PDFDocumentProxy } from "pdfjs-dist";

let lib: Promise<typeof import("pdfjs-dist")> | null = null;

function pdfjs() {
  lib ??= import("pdfjs-dist").then((m) => {
    m.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
    return m;
  });
  return lib;
}

export async function openPdf(source: File | Uint8Array): Promise<PDFDocumentProxy> {
  const { getDocument } = await pdfjs();
  const data = source instanceof Uint8Array ? source : new Uint8Array(await source.arrayBuffer());
  return getDocument({ data }).promise;
}

/**
 * Downloads an archive.org PDF for OCR: straight from archive.org when the browser
 * may, otherwise through this app's server.
 */
export async function downloadArchivePdf(
  pdf: { url: string; proxyUrl: string },
  onProgress?: (loadedBytes: number) => void,
): Promise<Uint8Array> {
  const read = async (res: Response) => {
    if (!res.ok || !res.body) throw new Error(`download failed (${res.status})`);
    const reader = res.body.getReader();
    const parts: Uint8Array[] = [];
    let loaded = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      loaded += value.length;
      onProgress?.(loaded);
    }
    const out = new Uint8Array(loaded);
    let offset = 0;
    for (const p of parts) {
      out.set(p, offset);
      offset += p.length;
    }
    return out;
  };
  try {
    return await read(await fetch(pdf.url, { mode: "cors" }));
  } catch {
    return read(await fetch(pdf.proxyUrl));
  }
}

/** The text layer of every page, in order. Scanned pages come back empty. */
export async function readTextLayer(
  pdf: PDFDocumentProxy,
  onProgress?: (done: number, total: number) => void,
): Promise<string[]> {
  const pages: string[] = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const content = await page.getTextContent();
    let text = "";
    for (const item of content.items) {
      if (!("str" in item)) continue;
      text += item.str + (item.hasEOL ? "\n" : "");
    }
    pages.push(text);
    page.cleanup();
    onProgress?.(n, pdf.numPages);
  }
  return pages;
}

/** Draws one page onto a canvas, large enough for OCR to read small print. */
export async function renderPage(pdf: PDFDocumentProxy, pageNumber: number, scale = 3): Promise<HTMLCanvasElement> {
  const page = await pdf.getPage(pageNumber);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser can't draw PDF pages.");
  await page.render({ canvas, canvasContext: context, viewport }).promise;
  page.cleanup();
  return canvas;
}
