# Port Triage — all 43 BSDGames programs

> Written 2026-09-25, before the Arcade Hall was built, as stage 1 of the
> hall's workflow. It answers one question per program: **what should the
> hall promise a visitor about it?** A running port, a port to come, or a
> museum exhibit.
>
> **Decided by the owner on 2026-09-26** (see [§4](#4-the-owners-decision-2026-09-26)):
> sixteen programs will not be ported and are shown as museum pieces, as
> `dm` already was; `tetris` is released. No proposals remain open.

The machine-readable table in [§3](#3-the-triage-table) is read by
[`../scripts/build-manifest.mjs`](../scripts/build-manifest.mjs). Edit the
table, re-run the generator, and the hall follows. The generator never
trusts the `PORTED` column blindly: a program is shown as playable only
when [`docs/progress.md`](../../docs/progress.md) lists a released port
*and* that port's entry point exists on disk.

---

## 1. Criteria

Each program was scored on the five criteria the owner set.

| # | Criterion | Question asked | Scale |
|---|---|---|---|
| **B** | Meaningful in a browser | Does the program still *mean* something when run in a browser tab, with no Unix host behind it? | High · Med · Low |
| **V** | Interactive or visual value | Is there a play loop, a spectacle, a sound, or a physical artefact worth seeing? | High · Med · Low |
| **U** | Unix-only dependence | Does it need a real Unix environment — local mail, pipes as its *only* interface, a shared host, sysadmin control? | None · Partial · Total |
| **O** | Overlap | Does another program already cover the same experience? | — or the program it overlaps |
| **H** | Historical value | How much of computing or game history does it carry? | High · Med · Low |

## 2. Outcomes

| Outcome | Meaning in the repo | How the hall shows it |
|---|---|---|
| **PORTED** | At least one port is 🟢 Released in `progress.md`. | *Playable* — a lit cabinet, the port's screenshots on its screen, Play button, port selector. |
| **PORT** | Will get its own port; none released yet. | *Coming soon* — a dark cabinet with its canonical docs readable. |
| **NOT PLANNED** | Will not be ported. The reason is stated in one or two sentences, with a link to the deciding ADR or to this doc. | *Museum piece* — a glass case in its zone's row, the original program's output inside, a brass plaque with the reason. |
| **BUNDLE** | *(Not used since 2026-09-26.)* Tiny utilities sharing one "Terminal Toybox" cabinet. | A cocktail table cabinet. |

---

## 3. The triage table

Legend: B = browser meaning, V = interactive / visual value,
U = Unix-only dependence, O = overlap, H = historical value.

<!-- triage-table:start — parsed by scripts/build-manifest.mjs; keep one row per program, 43 rows -->

| Program | Category | B | V | U | O | H | Outcome | Hall reason |
|---|---|:-:|:-:|:-:|---|:-:|---|---|
| adventure | Adventure & RPG | High | High | None | — | High | PORTED | Colossal Cave, the first text adventure; a parser game plays anywhere a keyboard does. |
| battlestar | Adventure & RPG | High | High | None | adventure (genre only) | Med | PORTED | A 275-room Berkeley adventure with a day/night world and a dogfight; nothing in it needs Unix. |
| hack | Adventure & RPG | High | High | None | — | High | PORT | The roguelike ancestor of NetHack; curses and save files map directly onto a browser. |
| phantasia | Adventure & RPG | High | High | Partial | — | High | PORT | A 1986 proto-MMO; the shared world file becomes a small server, the single-player game runs offline. |
| backgammon | Board Games | High | High | None | — | Med | PORT | A complete board game with an AI and a tutor mode; hot-seat play is natural in a browser. |
| dab | Board Games | High | High | None | — | Low | PORT | Dots and Boxes with human/computer seats in any combination; a tidy two-player game. |
| gomoku | Board Games | High | High | None | — | Med | PORTED | Five in a row with a readable heuristic AI and hot-seat mode. |
| monop | Board Games | High | High | None | — | Med | PORT | Hot-seat property trading for 2–9 players; needs a trademark-safe rename, not a Unix host. |
| sail | Board Games | High | High | Partial | — | High | PORTED | Napoleonic naval battles; the multi-process driver becomes an engine, the battles become cinema. |
| canfield | Card Games | High | High | None | — | Med | PORTED | Casino solitaire with betting economics; cards are a natural browser interface. |
| cribbage | Card Games | High | High | None | — | Med | PORT | Cribbage against the 1980 computer opponent, with the pegboard as the visual centrepiece. |
| fish | Card Games | High | Med | None | — | Low | PORT | Go Fish against the computer; small, friendly, and complete. |
| mille | Card Games | High | High | None | — | Med | PORT | Mille Bornes, the French road-race card game, with curses windows that become a table. |
| arithmetic | Puzzle & Word Games | High | Med | None | quiz (drill format) | Low | NOT PLANNED | A timed arithmetic drill; its one clever idea — asking the problems you miss more often — is documented in its canonical docs. (Owner's decision, 2026-09-26.) |
| boggle | Puzzle & Word Games | High | High | None | — | Med | PORT | Timed word search with an exhaustive solver that shows every word you missed. |
| hangman | Puzzle & Word Games | High | High | None | — | Med | PORTED | Letter guessing under a miss budget; the port frames it as a five-room escape. |
| quiz | Puzzle & Word Games | High | Med | None | arithmetic (drill format) | Low | NOT PLANNED | A category quiz driven by 1980s data files; the engine, the file format and its subjects are documented in its canonical docs. (Owner's decision, 2026-09-26.) |
| wump | Puzzle & Word Games | High | High | None | — | High | PORTED | Hunt the Wumpus on a procedural cave graph; deduction from sensory clues. |
| hunt | Arcade & Action | High | High | Partial | — | High | PORTED | The 1985 maze deathmatch; bots play offline today, a server can bring back the network game. |
| robots | Arcade & Action | High | High | None | — | Med | PORTED | Turn-based survival against robots that destroy each other; the reference game of this repo. |
| snake | Arcade & Action | High | High | None | — | Med | PORTED | The 1980 chase game: grab the money, escape the snake. |
| tetris | Arcade & Action | High | High | None | — | High | PORTED | Falling blocks from a 1989 IOCCC entry; the fancy-web port reshapes the well. |
| worm | Arcade & Action | High | High | None | snake (genre only) | Med | PORTED | Michael Toy's growing worm and its digit food, ancestor of the phone snake. |
| atc | Simulation & Strategy | High | High | None | — | High | PORTED | Air traffic control on a radar with a typed command grammar. |
| trek | Simulation & Strategy | High | High | None | — | High | PORTED | Eric Allman's 1976 starship command sim, root of the space-sim genre. |
| wargames | Simulation & Strategy | Med | Low | Partial | — | Med | NOT PLANNED | A short shell-script joke that launches another installed game; it needs a Unix /usr/games behind it to mean anything. (Owner's decision, 2026-09-26.) |
| caesar | Cryptography / Text Toys | Med | Med | Partial | — | Med | NOT PLANNED | A stdin filter that breaks rotation ciphers by letter frequency; its value is the compact C, documented in its canonical docs. (Owner's decision, 2026-09-26.) |
| morse | Cryptography / Text Toys | High | High | None | bcd, ppt (encoder family) | Med | NOT PLANNED | A text-to-Morse filter; the code tables and their history are documented in its canonical docs. (Owner's decision, 2026-09-26.) |
| pig | Cryptography / Text Toys | Med | Low | Partial | — | Low | NOT PLANNED | A Pig Latin text filter with no play loop. (Owner's decision, 2026-09-26.) |
| wtf | Cryptography / Text Toys | Med | Low | Partial | — | Low | NOT PLANNED | An acronym lookup that answers in one line from a word list. (Owner's decision, 2026-09-26.) |
| factor | Math / Number Utilities | Med | Med | Partial | primes (same author, same math) | Med | NOT PLANNED | Integer factoring on the command line; the algorithm is documented in its canonical docs. (Owner's decision, 2026-09-26.) |
| number | Math / Number Utilities | Med | Low | Partial | countmail (number words) | Low | NOT PLANNED | Spells numbers out in English words; a pipe filter with no play loop. (Owner's decision, 2026-09-26.) |
| primes | Math / Number Utilities | Med | Med | Partial | factor (same author, same math) | Med | NOT PLANNED | Prints the primes in a range with a sieve; documented in its canonical docs. (Owner's decision, 2026-09-26.) |
| random | Math / Number Utilities | Med | Low | Partial | — | Low | NOT PLANNED | Picks random lines from a stream; meaningful only between other commands. (Owner's decision, 2026-09-26.) |
| banner | Display Toys | High | High | None | bcd, ppt (encoder family) | Med | NOT PLANNED | Prints giant letters down a line printer's fan-fold paper; a one-shot text filter. (Owner's decision, 2026-09-26.) |
| bcd | Display Toys | High | High | None | ppt, morse (encoder family) | Med | NOT PLANNED | Prints text as an IBM punched card; a one-shot text filter whose card code and its history are documented in its canonical docs. (Owner's decision, 2026-09-26.) |
| ppt | Display Toys | High | High | None | bcd, morse (encoder family) | Med | NOT PLANNED | Prints text as punched paper tape; a one-shot text filter. (Owner's decision, 2026-09-26.) |
| rain | Display Toys | High | High | None | worms (screensaver family) | Med | PORTED | The 9600-baud screensaver, seen as rain on still water. |
| worms | Display Toys | High | High | None | rain (screensaver family) | Med | PORTED | Worms wandering the screen, seen as a bioluminescent sea floor. |
| fortune | Fun / Fortune / Info | High | Med | None | — | High | NOT PLANNED | Prints a random quote; its value is the quote databases and the strfile index, documented in its canonical docs. (Owner's decision, 2026-09-26.) |
| countmail | Fun / Fortune / Info | Low | Low | Total | number (number words) | Low | NOT PLANNED | Counts the local Unix mail spool, which a browser does not have. (Owner's decision, 2026-09-26.) |
| pom | Fun / Fortune / Info | High | High | None | — | Med | PORTED | The phase of the Moon, painted by a ray-traced Moon over a lake. |
| dm | Administration | Low | Low | Total | — | High | NOT PLANNED | dm gated who could play games on a shared 1987 Unix host; that problem no longer exists, so a port would be dead-on-arrival software. Its ideas are preserved in its documentation instead. |

<!-- triage-table:end -->

### Tally

| Outcome | Count | Programs |
|---|---:|---|
| PORTED | 17 | adventure, atc, battlestar, canfield, gomoku, hangman, hunt, pom, rain, robots, sail, snake, tetris, trek, worm, worms, wump |
| PORT | 9 | backgammon, boggle, cribbage, dab, fish, hack, mille, monop, phantasia |
| NOT PLANNED | 17 | dm (ADR dm-001); arithmetic, banner, bcd, caesar, countmail, factor, fortune, morse, number, pig, ppt, primes, quiz, random, wargames, wtf (owner's decision 2026-09-26) |
| **Total** | **43** | |

---

## 4. The owner's decision (2026-09-26)

After seeing the hall, the owner decided that these sixteen programs will
not be ported and belong in the hall as museum pieces, like `dm`:
`arithmetic`, `banner`, `bcd`, `caesar`, `countmail`, `factor`,
`fortune`, `morse`, `number`, `pig`, `ppt`, `primes`, `quiz`,
`random`, `wargames`, `wtf`. The owner also marked `tetris` Released.

The one- or two-sentence reasons in the table were drafted from the
criteria above and are shown on each exhibit's plaque; the owner may reword
them here at any time. The canonical docs of all sixteen stay in the repo:
the hall's reader opens each program's `about.md` and `how-to-play.md`,
and each glass case shows the original program's own output, from its
`media/*.txt` capture.

**For the record — what the first triage (2026-09-25) had proposed**
instead: a shared *Terminal Toybox* cabinet (BUNDLE) for the nine stream
utilities (`caesar`, `countmail`, `factor`, `number`, `pig`, `primes`,
`random`, `wargames`, `wtf`), and PORT for `arithmetic`, `quiz`,
`banner`, `bcd`, `ppt`, `morse` and `fortune` (a timed drill, a quiz
engine, four "text into an obsolete medium" toys, and the Unix cookie jar).
The owner's decision supersedes those proposals.

**Recorded in each game's folder (2026-09-26).** Each of the sixteen has a
game-level ADR, `bsdgames/<game>/docs/decisions/<game>-001-skip-port.md`,
as `dm` has `dm-001`; the hall's plaque links it. `docs/progress.md` and
each game's README mark the program *docs only — port skipped by ADR*.

### `dm` — NOT PLANNED since 2026-09-17

Decided by [ADR dm-001](../../bsdgames/dm/docs/decisions/dm-001-skip-port.md):
the tool solved a 1987 resource problem (twenty students, one VAX) that no
longer exists; a rewrite would be a curiosity nobody runs, and the ideas
(`argv[0]` dispatch, hidden setgid binaries, declarative policy files) are
better taught from the 1987 code than from a port. In the hall it sits
under glass in the prize counter.

### `phantasia`, `hunt`, `sail` — **U = Partial**, still PORT / PORTED

All three depended on a shared Unix host for multiplayer (a world file,
a UDP daemon, a driver process). The *game* does not: the hunt and sail
ports already play single-player against faithful AIs, and each port's
architecture notes sketch the server that would bring the network back.

## 5. How to change a call

1. Edit the row in the table above (keep the column order; the generator
   reads the `Outcome` and `Hall reason` columns).
2. A NOT PLANNED decision that deserves more than a line should get its own
   game-level ADR, as `dm` did; the hall links a skip ADR when one exists.
3. Run `npm run manifest` in `arcade-hall/` and reload the hall.
