---
type: object
cluster: narration
source: [src/lib/tts/types.ts, src/lib/tts/registry.ts, src/lib/tts/providers/]
---

# tts-provider.md: `TtsProvider`, one voice service behind a common interface

## Why this shape

Voice services differ in price, keys and Urdu quality, so the app talks to one
interface and the service is picked by environment variable. Every provider must
return 24 kHz mono MP3 so pieces can be joined without re-encoding.

## Shape

- `id`, `label`, `maxChunkChars(language)`, `narrators()`, `synthesize({ text, narrator, pace, signal })` → MP3 bytes.
- Errors are `TtsError` with `retryable`; the browser retries only those.
- Providers: `edge` (free, unofficial Microsoft Edge voices), `azure` (Azure AI Speech), `google` (Google Cloud TTS), `mock` (silence, for tests).
- `resolveProvider(env)`: `TTS_PROVIDER` wins; otherwise Azure if `AZURE_SPEECH_KEY`, Google if `GOOGLE_TTS_API_KEY`, else Edge.

## Connected to

- Owns a list of [narrator](narrator.md) records.
- Called only from `src/app/api/synthesize/route.ts` and `src/app/api/narrators/route.ts`.

## If you change this

- Hits: both API routes; `maxChunkChars` changes chunk sizes in [make-audiobook](../../processes/make-audiobook.md).
- Does not hit: book reading or OCR.

## Surfaces

Footer text ("Voices by …"); `X-Tts-Provider` response header.

## See

`src/lib/tts/registry.ts`
