# fish · reborn port: *Gone Fishing*

> Ask. Remember. Reel them in.

The classic children's card game by a quiet pond. Ask your rivals for cards, remember what they asked for, and when someone says 'Go Fish!', cast your line and see what bites. Four of a kind becomes a fish in your bucket.

Copied from /usr/games Reborn; see [PROVENANCE.md](./PROVENANCE.md). Inspired by `fish` (1990).

## How to play

- Ask one rival for a rank you hold. If they have any, they hand them all over and you ask again.
- If not, they say “Go Fish!”: cast for a card. Catch the rank you asked for and you ask again.
- Four of a rank make a book, and every book leaps into your bucket as a fish. Most books wins.

## Run and build

From the BSDGames root, once: `npm install`. Then in this folder: `npm run dev` to play,
`npm run build` for a static build in `dist/`, `npm test` for the game's own tests. The Arcade
Hall builds this port with Vite like any other Vite port.

## Docs

The game's own design docs, ADRs and screenshots came along in [docs/](./docs/).