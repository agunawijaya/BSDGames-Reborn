# mille · reborn port: *Detour*

> Race to 700 miles. Block. Repair. Counter.

A card road race: lay down miles to reach exactly 700 before your rival, throw flat tyres and red lights in their way, and save your immunities for the perfect counter. Watch every mile happen on the road, from coastal highways to night-time cities.

Copied from /usr/games Reborn; see [PROVENANCE.md](./PROVENANCE.md). Inspired by `mille` (1982).

## How to play

- Draw, then lay a card: miles to move (after a green light), a hazard to stop your rival, or a remedy for your own.
- Exactly 700 ends the hand. Safeties guard you for the hand; lay one as its hazard hits for a coup fourré.
- Keys: 1–6 or P pick a card, U uses it, D throws it away, C parries. Scores add up over hands to 5000.

## Run and build

From the BSDGames root, once: `npm install`. Then in this folder: `npm run dev` to play,
`npm run build` for a static build in `dist/`, `npm test` for the game's own tests. The Arcade
Hall builds this port with Vite like any other Vite port.

## Docs

The game's own design docs, ADRs and screenshots came along in [docs/](./docs/).