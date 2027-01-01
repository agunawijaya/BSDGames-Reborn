# backgammon · reborn port: *Homeward*

> Race your fifteen home. Learn every trick on the way.

The 5,000-year-old race game, with a coach at your elbow. Roll, move, hit, build your walls, and bring all fifteen home before your rival. Born on Berkeley terminals in 1980 with its own tutor — now the tutor plays the board with you.

Copied from /usr/games Reborn; see [PROVENANCE.md](./PROVENANCE.md). Inspired by `backgammon` (1980).

## How to play

- Roll, then move one checker per die; doubles are played four times.
- A lone checker can be hit and sent to the bar; two or more hold the point.
- Bring all fifteen into your home board, then bear them off before your rival.

## Run and build

From the BSDGames root, once: `npm install`. Then in this folder: `npm run dev` to play,
`npm run build` for a static build in `dist/`, `npm test` for the game's own tests. The Arcade
Hall builds this port with Vite like any other Vite port.

## Docs

The game's own design docs, ADRs and screenshots came along in [docs/](./docs/).