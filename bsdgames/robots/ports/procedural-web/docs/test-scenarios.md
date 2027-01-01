# Test Scenarios — `robots / procedural-web`

The canonical scenarios live in
[`../../../docs/test-scenarios.md`](../../../docs/test-scenarios.md); this
port runs each one as a test in
[`tests/scenarios.test.js`](../tests/scenarios.test.js), and the UI half
in `scripts/ui-smoke.mjs`. Below: scenarios for what the port **adds**.

## Canonical sign-off

```
- [x] T-01 startup and quit                 tests/scenarios + ui-smoke (boot)
- [x] T-02 score file created               tests/scenarios + ui-smoke (localStorage after a death)
- [x] T-03 basic movement                   tests/scenarios + ui-smoke (vi, arrows, numpad, click)
- [x] T-04 boundary clamp                   tests/scenarios
- [x] T-05 robot collision (+20)            tests/scenarios
- [x] T-06 robot into scrap (+10)           tests/scenarios
- [x] T-07 level clear (20 robots)          tests/scenarios + ui-smoke
- [x] T-08 death and epitaph                tests/scenarios + ui-smoke (Death Proof, game-over panel)
- [x] T-09 teleport                         tests/scenarios
- [x] T-10 wait command and bonus           tests/scenarios + ui-smoke
- [x] T-11 auto-teleport (-t)               tests/scenarios
- [x] T-12 advance mode (-a)                tests/scenarios — +600 on clearing level 4, per the C (ADR 007)
- [x] T-13 auto-bot mode (-A)               tests/scenarios + ui-smoke
- [x] T-14 score screen                     tests/scenarios (the original's format) + ui-smoke
- [x] R-01 seed reproducibility             tests/scenarios, tests/replay
- [x] R-02 replay from log                  tests/scenarios, tests/replay, ui-smoke (viewer)

Tested by: Claude Opus (automated)
Date: 2026-09-25
Build: working tree (uncommitted)
```

## Port scenarios

### P-01 — Golden parity
**Steps:** `npm test`. **Expected:** `tests/golden.test.js` passes every
trace: state and the 80 × 24 screen equal to the original C after every
event.

### P-02 — Classic view is the original screen
**Steps:** press `v`. **Expected:** the border, the legend, `Score:` at
row 21, the `@` with a blinking cursor on it while the game waits for a
key; after a death the epitaph at your square.

### P-03 — Split view in lock-step
**Steps:** press `v` twice, make moves. **Expected:** the forme above and
the terminal below change on the same turn.

### P-04 — Preview and danger
**Steps:** stand near robots. **Expected:** a pencil ghost where each
robot steps next; hatching on squares a robot reaches; hovering a square
next to you previews that move; a red ring where the next turn causes a
crash.

### P-05 — Collision theatre
**Steps:** set up a chain and press `w`. **Expected:** robot + robot:
topple, flecks, droplets, star splat, deleatur; robot + scrap: topple onto
the pie, dust; ≥ 3 kills in a turn: slow motion with a push-in; the
red-pencil combo count.

### P-06 — Teleport
**Steps:** `t`. **Expected:** a pencil ring at the old square, a curve
with an arrow to the new one, the sort lifts and lands; a faint ghost `@`
stays for a few turns.

### P-07 — Death Proof
**Steps:** die. **Expected:** your sort is knocked over, a cylinder rolls
across, the proof turns to face you with `AARRrrgghhhh....` at your
square; a key skips it; the game-over strip offers another game (`y`),
setup (`n`), keeping the proof, and the replay.

### P-08 — Level change and pressure
**Steps:** clear levels 1–4. **Expected:** the slug card with the robot
count and bonuses; new sorts drop in, denser each level; the room darkens
a step each level; `FULL FORME` at 40.

### P-09 — AI variants
**Steps:** Setup → Coordinated / Hunter-killer. **Expected:** Coordinated
robots step round scrap when they can; the Hunter-killer is brass-bound,
takes two steps, and its reach is hatched and refused by the safety net.

### P-10 — Safe wait (default) and the original `w`
**Steps:** `w` with a robot three squares away; `w` with one next to you;
then Setup → Original w and `w` again.
**Expected:** the wait stops before the robot can reach you; next to a
robot it is refused ("Not safe to wait"); with Original w it never stops
and the robot gets you, as in the 1984 game.

### P-11 — Hint panel
**Steps:** `` ` ``. **Expected:** advice, bait path in blue, exact `w` and
`>` forecasts, teleport risk; the game is unchanged; the score keeps ✎.

### P-12 — Override
**Steps:** `\`, toggle each flag, skip level, set level. **Expected:**
OVERRIDE ACTIVE badge; the game-over proof stamped CHEATED; no high score
or replay saved.

### P-13 — Replays
**Steps:** finish a game, "Watch the replay"; play, step, scrub.
**Expected:** every turn identical to the game played.

### P-14 — Accessibility
**Steps:** Settings → colour-blind, high contrast, reduce motion; press
`s`. **Expected:** Okabe–Ito inks; bolder pencil; no shake, short
teleport and death; a spoken summary of the nearest robots.

### P-15 — Degradation
**Steps:** `GPU=cpu node scripts/ui-smoke.mjs`; `GPU=nogl …`.
**Expected:** Lite profile chosen automatically and playable; without
WebGL the game runs in the classic view.

### P-16 — Real time
**Steps:** Setup → `-r`; wait 3 s. **Expected:** the robots step on their
own, only while the game waits for a key.

## Sign-off

```
- [x] P-01 … P-16    automated where marked in tests/ and scripts/ui-smoke.mjs;
                     P-05 to P-08 and P-14 also reviewed on screenshots in media/
- [ ] Listening pass on the sound (owner)

Tested by: Claude Opus
Date: 2026-09-25
```
