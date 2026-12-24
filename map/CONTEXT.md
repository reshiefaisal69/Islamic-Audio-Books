# map/CONTEXT.md: how to walk the system map

This is an ICM System map of the code in `src/`. Nouns are object cards in
`objects/`, movements are process cards in `processes/`, and `effects/` says which
cards to open before a change. The map never restates the code; it cites it.

No separate `map/AGENTS.md`: the root [AGENTS.md](../AGENTS.md) already routes here,
and a second entry file would hold the same table twice.

## Clusters

| Cluster | Cards | What it covers |
|---|---|---|
| book | [book](objects/book/book.md) | The text being narrated and its quality verdict |
| narration | [tts-provider](objects/narration/tts-provider.md), [narrator](objects/narration/narrator.md) | Voice services and the voices they offer |
| audio | [audiobook](objects/audio/audiobook.md) | Chunks of text and the MP3 they become |
| library | [saved-audiobook](objects/library/saved-audiobook.md) | Finished audiobooks kept in the app |

## Processes

- [read-book](processes/read-book.md): a PDF, an archive.org link or pasted text becomes a `Book`.
- [make-audiobook](processes/make-audiobook.md): a `Book`, a narrator and a pace become one MP3.

## Name collisions

- "Narrator" in the UI is a `Narrator` record; the provider's own word for it is a "voice" (`Narrator.voice`).
- "Page" means a PDF page (an entry in `Book.pages`), never a web page.

Schema for cards: [_meta/schema.md](_meta/schema.md).
