---
type: object
cluster: book
source: [src/lib/book/types.ts, src/lib/book/clean.ts]
---

# book.md: `Book`, the text to narrate, held one PDF page per entry

## Why this shape

Text is kept per page so the reader can narrate a page range and so OCR can replace
single pages. Pasted text and archive.org plain text are one or more "pages" too.

## Shape

- `title`, `source` (`upload` | `archive` | `paste`), `pages: string[]`, `language` (`en` | `ur`), optional `sourceUrl`.
- `TextQuality` (`good` | `scanned` | `garbled`) is computed by `assessQuality(pages, expectedLanguage)` for the selected page range, never stored on the book. A page is `garbled` when it should be Urdu but under 60% of its letters are Arabic script, or when its Latin text is full of legacy-font symbols (InPage, Jameel Noori) or isn't made of ordinary words. More than a quarter of garbled pages makes the book `garbled`.
- `guessLanguage` assumes Urdu for garbled text, since legacy-font PDFs are almost always Urdu.
- `cleanPage` normalises text (NFKC folds Arabic presentation forms), drops bare page numbers, rejoins hyphenated English words.

## Connected to

- Produced by [read-book](../../processes/read-book.md); consumed by [make-audiobook](../../processes/make-audiobook.md).
- Looks like but is not: the archive.org metadata (`ArchiveMetadata` in `src/lib/archive/item.ts`).

## If you change this

- Hits: `src/components/Studio.tsx`, `src/components/BookStep.tsx`, `src/app/api/archive/route.ts` (returns a `Book`).
- Does not hit: the voice services; they only see chunk text.

## Surfaces

Step 1 on screen; the JSON body of `POST /api/archive`.

## See

`src/lib/book/types.ts`
