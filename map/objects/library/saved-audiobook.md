---
type: object
cluster: library
source: [src/lib/library/types.ts, src/lib/library/validate.ts, src/lib/library/store.ts, src/lib/library/client.ts]
---

# saved-audiobook.md: `SavedAudiobook`, one finished audiobook kept in the app's library

## Why this shape

The library must work on serverless hosting, where the server's disk doesn't last,
and audiobooks are larger than the 4.5 MB request limit. So the browser uploads the
MP3 straight to Vercel Blob, then sends only the details to the server, which adds
them to one index file. Reading one index is a cheap operation; listing a folder on
every page view would use up the Hobby plan's 2,000 advanced operations a month.

## Shape

- `id` (sortable, `20261224143000-1a2b3c4d`), `title`, `language`, `narrator`, `durationSeconds`, `sizeBytes`, `audioUrl`, optional `sourceUrl` (archive.org only), `createdAt`.
- `libraryStatus(env)` → `mode` (`blob` with `BLOB_READ_WRITE_TOKEN`; `local` files under `data/library` in development; `off`) and `saving` (`LIBRARY_SAVING=closed` turns saving off).
- Blob layout: `library/audio/<slug>-<random>.mp3` and `library/index.json`. Index writes use the blob's ETag so two saves at once don't lose one.

## Connected to

- Made from an [audiobook](../audio/audiobook.md) after narration.
- Looks like but is not: the `Book` being narrated ([book](../book/book.md)).

## If you change this

- Hits: `src/app/api/library/*`, `src/app/library/page.tsx`, `src/components/Library.tsx`, `src/components/ListenStep.tsx`, `tests/library*.test.ts`.
- Does not hit: reading books or narration.

## Surfaces

"Save to library" under the finished audiobook; the Library page.

## See

`src/lib/library/store.ts`
