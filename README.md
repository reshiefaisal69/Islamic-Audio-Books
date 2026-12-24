# Islamic Audio Books

Turn a book into a narrated audiobook, in English or Urdu.

1. **Choose a book:** upload a PDF, paste an archive.org link, or paste text.
2. **Choose a narrator:** pick the language, a male narrator from the list and a pace, and hear a sample.
3. **Listen:** the app narrates the book piece by piece, then gives you a player and an MP3 download.
4. **Save:** keep the audiobook in the app's library, where anyone using the app can browse, play and download it.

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
- **Urdu PDFs made with InPage or old Nastaliq fonts** store letters as symbols (`ZzgQ„Šk…`). The app detects this, blocks narration and offers OCR. The same check runs on archive.org's text, and for those items the app downloads the item's PDF to OCR it.
- **Scanned PDFs:** the app offers OCR. You choose the book's language on the OCR button.

### OCR quality

The app uses the first reader whose key is set:

| Key | OCR | Urdu Nastaliq | Cost |
|---|---|---|---|
| `GEMINI_API_KEY` | Gemini, through `/api/ocr` | Reads Nastaliq and Arabic verse well | Free tier with daily limits; on the free tier Google may use what you send to improve its products |
| `GOOGLE_VISION_API_KEY` | Google Cloud Vision, through `/api/ocr` | Good on Nastaliq | First 1,000 pages a month free, then $1.50 per 1,000 |
| neither (default) | Tesseract, in the browser | Readable but with mistakes: in a test page about 1 word in 5 had a misplaced space or wrong letter | Free |

**Gemini:** create a key in Google AI Studio (aistudio.google.com, Get API key) and add it as `GEMINI_API_KEY` in Vercel under Settings, Environment Variables, then redeploy. `GEMINI_MODEL` picks the model (default `gemini-3.8-flash`). When the free tier's per-minute limit is reached, the app waits and tries the page again, up to five times.

**Cloud Vision:** enable the Cloud Vision API on the Google Cloud project for that key. It can be the same key as `GOOGLE_TTS_API_KEY`.

## Library

Saved audiobooks are listed at `/library`, newest first, with a language filter and title search.

- **On Vercel:** in the project, open Storage, create a Blob store and connect it. Vercel adds `BLOB_READ_WRITE_TOKEN` and the library turns on. The browser uploads each MP3 straight to the store, so large audiobooks work.
- **In development:** without a Blob token, audiobooks are saved under `data/library` (git-ignored).
- **Limiting it later:** set `LIBRARY_SAVING=closed` to stop new saves while keeping the library open, or `LIBRARY_ENABLED=false` to turn it off.

Vercel's free Hobby plan includes 1 GB of Blob storage and 10 GB of downloads a month. That's about 45 hours of audio at this app's 48 kbit/s. If a Hobby account goes over a limit, Vercel switches off Blob for 30 days rather than charging, so watch usage in the Vercel dashboard as the collection grows.

## Deploying

`.github/workflows/ci-cd.yml` runs on every pull request and every push to `main`:

1. **Checks:** typecheck, unit tests, link check and a production build.
2. **Deploy:** if the checks pass, a preview deploy for each pull request and a production deploy for each push to `main`.

`vercel.json` turns off Vercel's own Git deploys so only checked code goes live. To connect it, once:

1. Create a project for this repo on Vercel, and add the environment variables you need (see `.env.example`) under Settings, Environment Variables.
2. Create a token at vercel.com/account/tokens.
3. Find the project's IDs: run `npx vercel link` in the repo, then open `.vercel/project.json` for `orgId` and `projectId`.
4. In GitHub, under Settings, Secrets and variables, Actions, add `VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`.

Until those secrets exist, the checks still run and the deploy job says it skipped.

## Before you deploy publicly

`/api/synthesize` spends your voice-service quota for anyone who can reach it, and while `LIBRARY_SAVING` is open anyone can add audiobooks to the library. Put the app behind a login or your host's password protection before sharing the link, and keep keys in the host's environment variables, never in the repo.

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
src/lib/library/    saving audiobooks and listing the library
.github/workflows/  checks and Vercel deploys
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
