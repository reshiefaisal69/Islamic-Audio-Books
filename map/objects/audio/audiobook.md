---
type: object
cluster: audio
source: [src/lib/text/chunk.ts, src/lib/audio/mp3.ts, src/lib/audio/synthesize-book.ts]
---

# audiobook.md: text chunks and the joined MP3 they become

## Why this shape

Voice services cap request size (Google at 5,000 bytes, where an Urdu letter is two),
so text is split at sentence ends (`.`, `!`, `?`, `۔`, `؟`), then commas, then spaces.
The MP3 pieces are joined byte for byte after stripping ID3 tags.

## Shape

- `chunkText(text, maxChars)` → `string[]`, every chunk ≤ `maxChars`, no words lost.
- `joinMp3(parts)` → one `Uint8Array`; `audioFileName(title)` → safe `*.mp3` name.
- The finished audiobook exists only as a browser `Blob` URL; nothing is stored on the server.

## Connected to

- Consumes [book](../book/book.md) text; sized by [tts-provider](../narration/tts-provider.md) `maxChunkChars`.

## If you change this

- Hits: `tests/chunk.test.ts`, `tests/tts.test.ts`, `src/components/Studio.tsx`.
- Does not hit: the API routes.

## Surfaces

Step 3: progress medallion, audio player, Download MP3.

## See

`src/lib/text/chunk.ts`
