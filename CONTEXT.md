# CONTEXT.md: how a book becomes an audiobook

The whole app is one pipeline with three stops, matching the three steps on screen.

| Stage | What happens | Where it runs | Code | Card |
|---|---|---|---|---|
| 1. Read the book | Get text out of a PDF, an archive.org item or pasted text; run OCR on scanned pages | Browser (PDF, OCR), server (archive.org) | `src/lib/pdf/`, `src/lib/ocr/`, `src/lib/archive/`, `src/lib/book/` | [read-book](map/processes/read-book.md) |
| 2. Choose a narrator | Pick language, narrator and pace from the active voice service | Browser, with `GET /api/narrators` | `src/lib/tts/`, `src/components/NarrationStep.tsx` | [narrator](map/objects/narration/narrator.md) |
| 3. Narrate | Split text into chunks, send each to `POST /api/synthesize`, join the MP3 pieces | Browser drives, server calls the voice service | `src/lib/text/chunk.ts`, `src/lib/audio/` | [make-audiobook](map/processes/make-audiobook.md) |
| 4. Save (optional) | Upload the MP3 to Vercel Blob and add it to the library index; browse at `/library` | Browser uploads, server records | `src/lib/library/` | [saved-audiobook](map/objects/library/saved-audiobook.md) |

## Checks

- Stage 1 ends with a quality verdict (`good`, `scanned`, `garbled`) from `assessQuality`; only `good` text can be narrated.
- Stage 2 ends when a narrator of the chosen language is selected.
- Stage 3 ends when every chunk returned audio; a failed chunk is retried, then stops the run with a message.

## Why it is split this way

- PDFs are read in the browser, so large books never hit the server's upload limit and stay on the reader's device.
- Narration is driven chunk by chunk from the browser, so no server request runs longer than one chunk. This keeps the app deployable on serverless hosts.
- The voice service sits behind one interface, so switching between the free Edge voices, Azure and Google is an environment variable.
