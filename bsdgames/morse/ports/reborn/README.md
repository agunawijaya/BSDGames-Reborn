# morse · reborn port: *Dits & Daws*

> Tap it. Punch it. Crack it.

Messages are arriving on machines from computing's past: a clicking telegraph, punched cards, paper tape, a printer banner, a scrambled cipher. Listen, decode, crack — and send your own. Six little Unix tools, rebuilt as a codebreaker's desk. It also covers `caesar`, `bcd`, `ppt`, `banner`.

Copied from /usr/games Reborn; see [PROVENANCE.md](./PROVENANCE.md). Inspired by `caesar` (1980).

## How to play

- Messages arrive on six machines: read what they say and type it, or send them back.
- Turn the cipher wheel, punch cards and tape, read banners early and set the flags in time.
- Three stars a message: every letter right, inside the par time, and without hints.

## Run and build

From the BSDGames root, once: `npm install`. Then in this folder: `npm run dev` to play,
`npm run build` for a static build in `dist/`, `npm test` for the game's own tests. The Arcade
Hall builds this port with Vite like any other Vite port.

## Docs

The game's own design docs, ADRs and screenshots came along in [docs/](./docs/).