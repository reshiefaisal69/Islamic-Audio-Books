---
type: process
source: [src/components/Studio.tsx, src/lib/pdf/client.ts, src/lib/ocr/client.ts, src/lib/archive/]
consumes: []
produces: [../objects/book/book.md]
---

# read-book.md: a PDF, an archive.org link or pasted text becomes a `Book`

## Steps

1. **PDF upload** (browser): `openPdf` → `readTextLayer` (pdf.js) → `cleanPage` per page → `assessQuality`.
2. **Scanned or garbled PDF** (browser): `ocrPages` renders each page to a canvas and runs Tesseract (`eng` or `urd`). Engine and language data are copied into `public/ocr` by `_tools/copy-ocr-assets.mjs`.
3. **archive.org link** (server, `POST /api/archive`): `parseArchiveIdentifier` → metadata API → `chooseTextSource` prefers archive.org's own OCR text (`*_djvu.txt`), then `.txt`, then a PDF read with unpdf. Redirects are followed only within `archive.org`.
4. **Pasted text**: one page, quality `good`.
5. Language comes from archive.org metadata, else `detectLanguage` (Arabic-script vs Latin letters).

## If you change this

- Hits: [book](../objects/book/book.md); `tests/book.test.ts`, `tests/archive.test.ts`.
- Does not hit: narration.
