# Source museum

How the original BSD programs think, for people learning to program. Each exhibit takes one clever
idea from the 1980s Berkeley code and shows it three ways, side by side:

1. **the original C** (a short, trimmed excerpt with its BSD licence notice),
2. **pseudocode** in plain English,
3. **blocks** drawn with scratchblocks, plus a real Scratch 3 project (`.sb3`) that opens in
   **BSD Blocks**, the built-in block editor, with one click. Nothing to install: it all runs in the
   browser.

| Exhibit | Idea | Status |
|---|---|---|
| [`robots/`](./robots/) | the two-line robot brain (`sign()`), and why a turn needs two passes | done |
| [`worm/`](./worm/) | the worm that never moves its body (a queue you can see) | done |
| [`wump/`](./wump/) | a random cave that can never fall apart (Euclid's gcd) | done |
| [`hunt/`](./hunt/) | bullets that bounce at right angles (a lookup table; mirrors flip) | done |
| [`primes/`](./primes/) | cross out, never divide (sieve of Eratosthenes on odd numbers) | done |
| [`number/`](./number/) | read it in groups of three (digits to words, three at a time) | done |
| [`morse/`](./morse/) | look it up, or search for it (table look-up vs linear search) | done |
| [`caesar/`](./caesar/) | crack a code by counting letters (frequency analysis with log weights) | done |
| [`banner/`](./banner/) | a whole font in a list of numbers (run-length encoding) | done |
| [`ppt/`](./ppt/) | letters are numbers, numbers are holes (ASCII and binary bits) | done |
| [`bcd/`](./bcd/) | a zone and a digit make a letter (punch-card code as 12-bit patterns) | done |
| [`hangman/`](./hangman/) | a quick random word that is not fair (random byte, next line: a biased picker) | done |
| [`fortune/`](./fortune/) | an index makes random fair and fast (an offset index built once) | done |
| [`arithmetic/`](./arithmetic/) | extra tickets for what you got wrong (weighted random by a longer range) | done |
| [`factor/`](./factor/) | divide by the smallest, again and again (trial division by a prime table) | done |
| [`pom/`](./pom/) | the Moon as two clocks (steady motion plus corrections, then one angle) | done |
| [`sail/`](./sail/) | you cannot sail into the wind (a table-driven speed by wind angle) | done |
| [`cribbage/`](./cribbage/) | count the ways, don't list them (dynamic programming: ways to make 15) | done |
| [`boggle/`](./boggle/) | follow a path, back up when stuck (recursion and backtracking with a visible stack) | done |
| [`snake/`](./snake/) | a hunter that misses on purpose (weighted random choice; a dot product) | done |
| [`fish/`](./fish/) | an opponent made of rules (rules in priority order, a memory, a cheat) | done |
| [`gomoku/`](./gomoku/) | every five in a row, counted (frames, a best move for each side, block only if needed) | done |
| [`tetris/`](./tetris/) | 19 shapes and a wall that does the checking (a one-list board with walls; rotation by table) | done |
| [`atc/`](./atc/) | atc (Collisions in three dimensions) | done |
| [`backgammon/`](./backgammon/) | backgammon (A guard that is never true) | done |
| [`mille/`](./mille/) | mille (Counting cards to choose a discard) | done |
| [`monop/`](./monop/) | monop (One question, three kinds of answer) | done |
| [`canfield/`](./canfield/) | canfield (Counting round the corner) | done |
| [`trek/`](./trek/) | trek (The comment and the code disagree) | done |
| [`battlestar/`](./battlestar/) | battlestar (Finding a word without reading them all) | done |

## Run it

```bash
cd source-museum
npm install            # scratchblocks, React 16 for the editor, the Scratch VM for checks
npm run editor:fetch   # only to refresh the block editor: it is already in the repo (editor/vendor/)
npm run serve          # http://localhost:5310/
```

## Checks

```bash
npm run sb3     # rebuild every exhibit's .sb3 from its make-sb3.mjs (shared builder: tools/sb3.mjs)
npm run check   # play every project in the real Scratch VM (headless) against the original C's rules
node tools/check-pages.mjs <path to a playwright install>   # exhibit and editor in Chromium (server running)
```

`npm run check` loads the `.sb3` into `scratch-vm` and plays it: robots step exactly one square toward
you on each axis, a careful bot player makes robots crash into each other and clears levels, and the
alive counter and score never drift from the lists.

## How an exhibit is made

- `make-sb3.mjs` writes the Scratch project **as code** (a small block builder), so it can be rebuilt,
  reviewed in a diff and checked automatically. Costumes are SVG drawn in the same file.
- `index.html` holds the three views. The C excerpt is trimmed by hand and marked as such.
- The blocks view is scratchblocks text kept in step with the generated project.

## Licences and names

- **BSD Blocks** is the open-source Scratch GUI, pinned to **scratch-gui 4.1.7**, the last release
  under the **BSD 3-Clause** licence (5.0.0 and later are AGPL-3.0). `npm run editor:fetch` refuses any
  other licence. Its `LICENSE` and `TRADEMARK` files are copied beside it.
- Scratch's name, logo and the Scratch Cat are trademarks. Our editor does not use them: the logo is
  hidden, the add-sprite button shows a plus sign, **File › New** is off (it would open Scratch's
  default project with the Cat) and the Tutorials library, Scratch's own, is hidden. The pages say the
  editor is built on the Scratch GUI and is not affiliated with Scratch.
- The sprite, backdrop and sound libraries inside the editor load from Scratch's asset servers when
  someone opens them; our own projects carry their own SVG costumes.
- scratchblocks (MIT) is vendored in `lib/scratchblocks/` with its licence.
- C excerpts © 1980, 1993 The Regents of the University of California, BSD licence.
