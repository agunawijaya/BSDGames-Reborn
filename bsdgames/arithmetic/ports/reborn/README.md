# arithmetic · reborn port: *Number Sprint*

> Fast sums. Prime splits. Beat your own time.

Fire off sums against the clock, split numbers into their primes, sweep a board clean of everything that isn't prime, and spell big numbers out in words. Four little Unix number tools, turned into one fast, good-looking game, on a running track or in a glowing atom lab: your pick. It also covers `factor`, `primes`, `number`.

Copied from /usr/games Reborn; see [PROVENANCE.md](./PROVENANCE.md). Inspired by `arithmetic` (1989).

## How to play

- Quick Sums: type each answer; a wrong one stays until you get it, and the numbers you miss come back for practice.
- Split numbers into primes, sweep a board clean of everything that is not prime, and turn numbers into words and back.
- Rush races the clock and your own best; Calm counts accuracy only. Play the Daily, the campaign or free play.

## Run and build

From the BSDGames root, once: `npm install`. Then in this folder: `npm run dev` to play,
`npm run build` for a static build in `dist/`, `npm test` for the game's own tests. The Arcade
Hall builds this port with Vite like any other Vite port.

## Docs

The game's own design docs, ADRs and screenshots came along in [docs/](./docs/).