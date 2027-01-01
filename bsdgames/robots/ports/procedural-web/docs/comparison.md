# Comparison — `fancy-web` vs `procedural-web`

Two ports of the same game, built by different models with different
goals. This is an honest account of where each is stronger. Screenshots
were taken with `npm run compare` (1600 × 900, same GPU); fancy-web was
served read-only from its existing `dist/` build and driven with keys,
since it has no scripting hook.

## Side by side

| | fancy-web | procedural-web ("Pied Type") |
|---|---|---|
| Start | ![fancy-web start](../media/compare/fancy-web-1-start.png) | ![procedural-web start](../media/compare/procedural-web-1-start.png) |
| Mid-game | ![fancy-web mid](../media/compare/fancy-web-2-midchase.png) | ![procedural-web mid](../media/compare/procedural-web-2-midchase.png) |
| Collision | ![fancy-web collision](../media/compare/fancy-web-3-collision.png) | ![procedural-web collision](../media/compare/procedural-web-3-collision.png) |
| Death | ![fancy-web death](../media/compare/fancy-web-4-death.png) | ![procedural-web death](../media/compare/procedural-web-4-death.png) |

Notes on the capture: fancy-web opens zoomed far out (its "planet" reveal),
so its first frame is at that zoom; the mid-game frame is after zooming in.
Its `w` is a safe wait that stopped at once in this layout, so no crash is
in its "collision" frame — that is a limit of driving it blind, not proof
it has no crash animation. Its own curated gameplay shot is fairer:

![fancy-web gameplay, from its README](../../fancy-web/media/02-gameplay.png)
*fancy-web, from its own README.*

The procedural-web frames are staged positions (`scripts/scenes.mjs`):
level 1, level 4 with 40 robots, a staged 26-robot chain, the Death Proof.

## Visuals

**fancy-web is stronger at:**
- **Instant appeal.** Bright, clean, high-key: a glowing platform in a
  starfield reads as "a modern game" in one glance. procedural-web is
  deliberately dim and moody (a print shop at night), which is quieter on
  a thumbnail.
- **Characters.** A walking human and hover-bots with red visors have
  personality; procedural-web's pieces are rigid blocks by design (type
  sorts), so menace comes from crowding, ink and sound, not faces.
- **Camera.** Zoom (8×–55×) and follow-player; procedural-web has one
  fitted camera (plus a push-in on big chains).

**procedural-web is stronger at:**
- **Readability at full field.** Glyph faces (`+`, `@`, `*`) read at
  ~25 px; at fancy-web's default zoom the robots are specks and heaps are
  small grey boxes.
- **Information on the board.** Next-turn ghosts, danger hatching faded by
  distance, crash rings, the Hunter-killer's reach; fancy-web shows state
  only.
- **Material and light.** Raking light with real relief shadows, cast
  metal vs maple, paper that takes ink and pencil; a coherent physical
  world (see [`art-direction.md`](./art-direction.md)).
- **Big moments.** Crash chains in slow motion with ink, flecks, deleatur
  marks and a combo count; teleport as a proofreader's move mark; the
  level re-set with rising pressure; the Death Proof. fancy-web ends on a
  modal.
- **The original's identity.** The modern view and the classic view are
  the same glyphs, and the classic `+ @ *` screen is there (fancy-web
  dropped glyph rendering).

## Feel

- **fancy-web** is forgiving where the original is not (`w` is safe — this
  port now agrees, by the owner's decision) and unforgiving where the
  original is forgiving (you can walk into a robot
  and die; the original refuses the move). Moves animate with a walk
  cycle; no sound.
- **procedural-web** plays like the original: refused moves knock and
  explain why, `w` stops before a robot reaches you (the original gamble
  is one option away), runs and counts work, typeahead
  behaves like a terminal (flushed after a teleport and at a new level).
  Turns animate in ~0.3 s and hurry when keys queue up. It has sound.

## Audio

fancy-web: none. procedural-web: a synthesised soundscape (room, clock,
pressure drone; wood and lead steps building tension; crash clacks rising
in pitch along a chain; teleport; bell; the press) — muted by default and
**not yet reviewed by ear by the owner**.

## Faithfulness

| | fancy-web | procedural-web |
|---|---|---|
| Field | 60 × 23 playable (includes the border) | 59 × 22, as the C |
| Safety net on moves | none — walking into robots kills | as the C: refused with a beep |
| `w` | safe wait (documented deviation) | safe wait by default (owner's decision); the original risky wait in Setup |
| `>`, runs, counts | `>` only (= its safe wait) | all, including the ESC quirk; the `99L` hang fixed |
| `-a` +600, `-t`, `-r`, `-A`, `-j` | no | yes |
| Collision resolution | stops at your death | resolves every crash, as the C |
| RNG / seeds | Mulberry32 | glibc `rand()`: seed N = `srand(N)` |
| Verification | 33 unit tests | 128 tests incl. 45 golden traces from the C (state and screen) + 19 browser checks |

## Accessibility and robustness

| | fancy-web | procedural-web |
|---|---|---|
| Colour-blind palette | not listed | Okabe–Ito |
| High contrast | not listed | yes |
| Reduced motion | not listed | yes (follows the OS) |
| Screen reader | not listed | live turn summaries, `s` status |
| Keyboard | vi keys, arrows, numpad | + runs, counts, Shift-run, Home/End/PgUp/PgDn; click/tap |
| No GPU | not measured | automatic Lite (~28 fps SwiftShader) |
| No WebGL | not measured | the whole game in the classic view |

## Engineering

- **fancy-web:** TypeScript strict, React + R3F + Vite, 289 KB gzipped;
  a build step; a small engine.
- **procedural-web:** vanilla ES modules, zero build, vendored Three.js;
  a larger first download and ~3–5 s of procedural texture and glyph
  generation at load; no static types.

## Verdict

fancy-web is the more *immediately inviting* toy: bright, characterful,
simple. procedural-web is the more *complete and faithful* game and the
richer piece of craft: it reads better when the field is full, it tells
you what will happen next, it has sound and big moments, it keeps every
rule and option of the original (proved against the C), and it degrades
to a working game on any machine. The obvious next step for this port is
some of fancy-web's warmth up front — a brighter first frame and a
closer camera option.
