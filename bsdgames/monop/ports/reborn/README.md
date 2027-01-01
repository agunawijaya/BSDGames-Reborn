# monop · reborn port: *Deeds & Dice*

> Roll. Buy. Build. Out-deal everyone.

A tiny living city in the palm of your hand. Roll the dice, buy the streets you land on, raise towers block by block — and out-trade rivals who know exactly what every deed is worth. Born on a Berkeley terminal in 1980, descended from a 1904 board game about landlords.

Copied from /usr/games Reborn; see [PROVENANCE.md](./PROVENANCE.md). Inspired by `monop` (1980).

## How to play

- Roll and walk the loop: buy lots you land on or send them to auction; pay rent on others'.
- Own a whole district to double its rent and build on it. Trade deeds and coins between rolls.
- Space roll, B buy, H build, M mortgage, T trade, E end turn, V map. Richest at the end wins.

## Run and build

From the BSDGames root, once: `npm install`. Then in this folder: `npm run dev` to play,
`npm run build` for a static build in `dist/`, `npm test` for the game's own tests. The Arcade
Hall builds this port with Vite like any other Vite port.

## Docs

The game's own design docs, ADRs and screenshots came along in [docs/](./docs/).