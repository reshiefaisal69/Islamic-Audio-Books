---
type: process
source: [src/components/Studio.tsx, src/lib/audio/synthesize-book.ts, src/app/api/synthesize/route.ts]
consumes: [../objects/book/book.md, ../objects/narration/narrator.md]
produces: [../objects/audio/audiobook.md]
---

# make-audiobook.md: a book, a narrator and a pace become one MP3

## Steps

1. Join the selected page range and `chunkText` it with the provider's `maxChunkChars` for the language.
2. `synthesizeBook` sends chunks to `POST /api/synthesize`, three at a time, retrying retryable failures up to 4 times with backoff.
3. The route validates text length (`MAX_CHARS_PER_REQUEST`), narrator id and pace, then calls `provider.synthesize`.
4. `joinMp3` concatenates the pieces in order; the browser offers a player and a download.
5. "Stop narrating" aborts the run through an `AbortController`.

## If you change this

- Hits: [audiobook](../objects/audio/audiobook.md), [tts-provider](../objects/narration/tts-provider.md).
- Does not hit: how the book was read.
