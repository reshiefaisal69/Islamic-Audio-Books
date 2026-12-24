# Islamic Audio Books

Turn a book into a narrated audiobook, in English or Urdu.

1. **Choose a book:** upload a PDF, paste an archive.org link, or paste text.
2. **Choose a narrator:** pick the language, a male narrator from the list and a pace, and hear a sample.
3. **Listen:** the app narrates the book piece by piece, then gives you a player and an MP3 download.

Scanned PDFs (pictures of pages) are read with OCR in the browser, for English and Urdu.

## Run it

```bash
npm install          # also copies the OCR engine into public/ocr
cp .env.example .env.local
npm run dev          # http://localhost:3000
```

With no keys set, narration uses the free Microsoft Edge voices. Set `TTS_PROVIDER=mock` to work offline with silent audio.

## Voice services

| `TTS_PROVIDER` | Key needed | Free allowance | Urdu male voices | Notes |
|---|---|---|---|---|
| `edge` (default) | none | free | Asad (Pakistan), Salman (India) | Unofficial use of Microsoft Edge's Read Aloud service. It can stop working without notice; fine for trying the app, not for something people rely on. |
| `azure` | `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` | 0.5 million characters a month on the free F0 tier | Asad, Salman (same voices as Edge) | The official, supported way to use the same voices. |
| `google` | `GOOGLE_TTS_API_KEY` | 4 million Standard/WaveNet characters a month | Wavenet B, Standard B (India) | Needs billing enabled on the Google Cloud project. |

For scale: a 300-page book is roughly 600,000 characters.

Leave `TTS_PROVIDER` empty to pick automatically: Azure if its key is set, then Google, then Edge.

## Books

- **PDF upload:** read in the browser, so the file is never uploaded. You can narrate a page range.
- **archive.org link:** the server fetches the item. archive.org has already run OCR on most scanned books, so the app uses that text (`*_djvu.txt`) first, then a PDF. Books that are only available to borrow can't be downloaded.
- **Scanned or garbled PDFs:** the app says so and offers OCR (Tesseract, run in the browser). English OCR is reliable on clean scans. Urdu OCR works on clear printed text but makes mistakes on dense Nastaliq calligraphy, so check the preview before narrating.
- **Urdu PDFs made with InPage** often store text in an old font encoding that comes out as symbols; the app detects this and offers OCR instead.

## Before you deploy publicly

`/api/synthesize` spends your voice-service quota for anyone who can reach it. Put the app behind a login or your host's password protection before sharing the link, and keep keys in the host's environment variables, never in the repo.

On Vercel, request bodies are capped at 4.5 MB, which is why PDFs are read in the browser.

## Project layout

The repo follows ICM: start at [AGENTS.md](AGENTS.md), see the pipeline in [CONTEXT.md](CONTEXT.md), and the map of the code in [map/](map/CONTEXT.md).

```
src/app/            pages and API routes (/api/narrators, /api/synthesize, /api/archive)
src/components/     the three steps, the medallion and the stylesheet
src/lib/book/       Book type, page cleaning, quality check
src/lib/pdf/        reading PDFs in the browser (pdf.js)
src/lib/ocr/        OCR in the browser (Tesseract)
src/lib/archive/    archive.org links and files
src/lib/text/       chunking and language detection
src/lib/tts/        voice-service interface, providers and narrators
src/lib/audio/      driving narration and joining MP3 pieces
map/                ICM system map: cards for each part and what a change touches
_tools/             OCR asset copier and link checker
tests/              unit tests (npm test)
```

## Checks

```bash
npm test             # unit tests
npm run typecheck
npm run check:links  # every link in the docs resolves
npm run build
```
