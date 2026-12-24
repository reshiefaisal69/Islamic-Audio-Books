# AGENTS.md: entry point for agents working on Islamic Audio Books

A Next.js web app that turns a book (PDF upload, archive.org link or pasted text)
into a narrated MP3 in English or Urdu, read by a narrator chosen from a list.

This repo follows ICM (Interpretable Context Methodology): folders carry structure,
markdown carries state. This file only routes; it holds no facts of its own.

| You want to… | Open |
|---|---|
| Understand how the app works end to end | [CONTEXT.md](CONTEXT.md) |
| Find the card for a thing in the code (book, narrator, voice service, audiobook) | [map/CONTEXT.md](map/CONTEXT.md) |
| Know what else moves before you change something | [map/effects/CONTEXT.md](map/effects/CONTEXT.md) |
| Run, configure or deploy the app | [README.md](README.md) |
| Add a card to the map | copy from [map/_templates/](map/_templates/) |
| Check that every link in the docs resolves | `python3 -I _tools/links.py` |

## Ground rules

- The code in `src/` is the source of truth. Cards cite it; when a card and the code disagree, fix the card.
- Never commit API keys. Configuration lives in environment variables; see [.env.example](.env.example).
- Run `npm test` and `npm run typecheck` before you call a change done.
- Every user-facing string supports Urdu: right-to-left layout and a Nastaliq font.
