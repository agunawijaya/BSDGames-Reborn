# cribbage · reborn port: *Fifteen-Two*

> Fifteen-two, fifteen-four… see every point.

The old pub card game with a peg board, finally easy to follow. Play to 31, throw two cards to the crib, and watch every fifteen, pair and run light up as your pegs leap down the board. Count it yourself the 1980 way, or let the cards count for you.

Copied from /usr/games Reborn; see [PROVENANCE.md](./PROVENANCE.md). Inspired by `cribbage` (1980).

## How to play

- Keep four of your six cards and lay two away in the crib, which belongs to the dealer.
- Take turns laying cards towards 31, pegging for fifteens, pairs, runs, 31 and the last card.
- Count your hand with the starter, then the crib, and be first round the board.

## Run and build

From the BSDGames root, once: `npm install`. Then in this folder: `npm run dev` to play,
`npm run build` for a static build in `dist/`, `npm test` for the game's own tests. The Arcade
Hall builds this port with Vite like any other Vite port.

## Docs

The game's own design docs, ADRs and screenshots came along in [docs/](./docs/).