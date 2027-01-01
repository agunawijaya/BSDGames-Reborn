# boggle · reborn port: *Chain Letter*

> Trace the letters. Find the words. Beat the dictionary.

Sixteen letter cubes, three minutes, and a dictionary that knows every word hiding in them. Drag across neighbouring letters to chain words together, light up the grid, and see how much of the board you can claim. A 1988 word hunt from a Vancouver computer lab, reborn.

Copied from /usr/games Reborn; see [PROVENANCE.md](./PROVENANCE.md). Inspired by `boggle` (1988).

## How to play

- Drag across touching cubes, diagonals included, to spell a word; or type it and press Enter.
- Points grow with length, and quick finds build a chain up to ×3.
- When time is up you see every word the board held; your share of them is the number to beat.

## Run and build

From the BSDGames root, once: `npm install`. Then in this folder: `npm run dev` to play,
`npm run build` for a static build in `dist/`, `npm test` for the game's own tests. The Arcade
Hall builds this port with Vite like any other Vite port.

## Docs

The game's own design docs, ADRs and screenshots came along in [docs/](./docs/).