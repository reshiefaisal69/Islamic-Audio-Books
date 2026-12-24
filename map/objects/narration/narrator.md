---
type: object
cluster: narration
source: [src/lib/tts/narrators.ts]
---

# narrator.md: `Narrator`, a voice the reader can pick from the dropdown

## Why this shape

The dropdown needs a friendly name and accent; the provider needs its own voice
name and locale. The `id` is what the browser sends back, so the client never
chooses a raw provider voice.

## Shape

`id`, `name`, `language`, `gender`, `accent`, `voice` (provider's voice name), `locale`.
Male voices only, as the owner asked. Microsoft list is shared by `edge` and `azure`; Google has its own.

## Connected to

- Owned by [tts-provider](tts-provider.md).

## If you change this

- Hits: `GET /api/narrators` output and the dropdown; a removed `id` breaks nothing stored, since nothing is stored.
- Does not hit: chunking.

## Surfaces

Step 2 dropdown.

## See

`src/lib/tts/narrators.ts`
