# dab · reborn port: *Double Cross*

> Draw a line. Close a box. Learn when to give one away.

The pencil-and-paper classic, lit up: take turns drawing lines, close a box to claim it and move again. Simple, until you learn why the best players hand over boxes on purpose. The computer that shipped with NetBSD never figured that out. You will.

Copied from /usr/games Reborn; see [PROVENANCE.md](./PROVENANCE.md). Inspired by `dab` (2003).

## How to play

- Take turns drawing a line between two dots; close the fourth side of a box to claim it and draw again.
- Boxes link into chains: whoever has to open a long chain usually hands over the rest.
- Take all but the last two of a chain and hand those back, the double cross, to keep control.

## Run and build

From the BSDGames root, once: `npm install`. Then in this folder: `npm run dev` to play,
`npm run build` for a static build in `dist/`, `npm test` for the game's own tests. The Arcade
Hall builds this port with Vite like any other Vite port.

## Docs

The game's own design docs, ADRs and screenshots came along in [docs/](./docs/).