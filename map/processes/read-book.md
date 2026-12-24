---
type: process
source: [src/components/Studio.tsx, src/lib/pdf/client.ts, src/lib/ocr/client.ts, src/lib/archive/]
consumes: []
produces: [../objects/book/book.md]
---

# read-book.md: a PDF, an archive.org link or pasted text becomes a `Book`

## Steps

1. **PDF upload** (browser): `openPdf` → `readTextLayer` (pdf.js) → `cleanPage` per page → `assessQuality`.
2. **Scanned or garbled PDF** (browser): the reader picks the book's language on the OCR button itself, so OCR never guesses it from unreadable text. `ocrPages` renders each page to a canvas and reads it with Tesseract (`eng` or `urd`, engine and data copied into `public/ocr` by `_tools/copy-ocr-assets.mjs`), or through `POST /api/ocr` with Gemini (`GEMINI_API_KEY`, `src/lib/ocr/gemini.ts`) or Google Cloud Vision (`GOOGLE_VISION_API_KEY`). `ocrEngine` in `src/lib/ocr/engine.ts` picks the first key that is set. Cloud pages that hit a rate limit are retried after 10, 20, 40, 60 and 60 seconds.
3. **archive.org link** (server, `POST /api/archive`): `parseArchiveIdentifier` → metadata API → `chooseTextSource` prefers archive.org's own OCR text (`*_djvu.txt`), then `.txt`, then a PDF read with unpdf. Redirects are followed only within `archive.org`.
4. **Pasted text**: one page, quality `good`.
5. **archive.org item with unusable text**: the response includes the item's PDF (`choosePdf`). For OCR the browser downloads it straight from archive.org, or through `GET /api/archive/file` when it can't, and its pages replace archive.org's text.
6. Language comes from archive.org metadata, else `guessLanguage(detectLanguage(...))`.

## If you change this

- Hits: [book](../objects/book/book.md); `tests/book.test.ts`, `tests/archive.test.ts`.
- Does not hit: narration.
