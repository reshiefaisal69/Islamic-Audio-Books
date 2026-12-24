# effects/CONTEXT.md: which cards to open before a change

| If you are changing… | Open first |
|---|---|
| How PDFs, OCR or archive.org are read | [read-book](../processes/read-book.md), [book](../objects/book/book.md) |
| Adding or swapping a voice service | [tts-provider](../objects/narration/tts-provider.md), [narrator](../objects/narration/narrator.md) |
| The narrator list | [narrator](../objects/narration/narrator.md) |
| Chunk size, retries or the MP3 output | [make-audiobook](../processes/make-audiobook.md), [audiobook](../objects/audio/audiobook.md) |
| Fonts, colours or layout | `src/app/globals.css` (tokens) and `src/components/studio.module.css`; no card |

## Outside the tree

- Environment variables set on the host (Vercel or elsewhere): `TTS_PROVIDER`, `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`, `GOOGLE_TTS_API_KEY`, `GOOGLE_VISION_API_KEY`, `MAX_CHARS_PER_REQUEST`. Listed in `.env.example`.
- archive.org's metadata API (`https://archive.org/metadata/<id>`) and its file naming (`*_djvu.txt`).
