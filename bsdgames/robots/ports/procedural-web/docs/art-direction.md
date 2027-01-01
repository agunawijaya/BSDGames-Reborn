# Art Direction — `robots` / `procedural-web`

> Written before any visual code (port workflow stage 2). Three genuinely
> different directions, each complete enough to build; one chosen and
> recorded as [port ADR 003](decisions/003-art-direction-pied-type.md).
> Direction A below is the **final** design; the first build's version and
> why it changed are at the end ([Iteration](#iteration-after-the-first-build)).

## The brief, and what we are not

`robots` is a 60 × 23 field, 10 to 40 robots, one `@`, and scrap heaps.
It is turn-based, deterministic and readable at a glance in 1984 green
phosphor. Any direction has to keep that glance: forty threats on a
59 × 22 board, every one of them readable at ~25 px per square, at 60 fps.

The sibling port [`fancy-web`](../../fancy-web/README.md) already owns one
identity, so every direction below avoids all of it:

| fancy-web has | So none of these use |
|---|---|
| A luminous cyan isometric platform floating in a starfield, bloom halo | space, starfields, glowing floors, neon, "planet" framing |
| A voxel human with a walk cycle | a humanoid player (the owner's gait bar is high; see below) |
| Yellow hover-bots with red LED visors | sci-fi robots, LEDs, hover discs |
| Silent | — (all three are designed around their sound) |

Constraints shared by all three: zero raster assets (port ADR 002) — every
surface is procedural geometry, GLSL or a texture drawn by code at load;
the engine drives everything; one threat per scene; each element needs one
realism cue that makes it read as a real thing (owner feedback on earlier
ports).

---

## Direction A — "Pied Type"

**Concept.** The robots were always `+` signs: here they are cast in type
metal — machines, literally — you are carved in maple, and the whole
field is a letterpress forme that has started to move by itself.

**Setting and mood.** A letterpress composing room after hours. The
59 × 22 field is the compositor's ruled *make-up sheet* — cream laid
paper with a grid printed in non-photo blue — inside wooden *furniture*
and an iron *chase*, locked with brass *quoins*, on the *imposing stone*.
Ink, graphite, red pencil and non-photo blue all belong on that paper; beyond the stone, in the
dark, a type case, an ink slab with its brayer, a stack of paper.
Concentrated, quiet, slightly uncanny — a workshop at midnight where the
type is walking.

**Palette** (wood, metal, ink, paper — no neon):

| Role | Colour | Note |
|---|---|---|
| Imposing stone | `#2d2b28` | warm near-black, faint speckle |
| Make-up sheet (floor) | `#e8dfc8` | laid lines, foxing; grid in non-photo blue `#789fcd` |
| Type metal (robots) | `#9a9ca3` satin | casting marks, the nick groove, red ink creep |
| Iron chase | `#26272a` | forged, oiled sheen |
| Maple wood type (you) | `#ecd4ac` sides, `#e8cca0` end grain | growth rings on the face |
| Vermilion ink (robots) | `#cf3a2c` | wet, glossy |
| Black ink (you) | `#15161b` | a blue-black sheen |
| Brass (quoins, the elite's band) | `#b38f47` | |
| Graphite (preview, danger) | `#3f434b` | 25–45 % |
| Red pencil (crashes, combo) | `#b8322a` | |
| Proof paper | `#efe6d1` | laid-paper texture |
| Lamp | 2900 K `#ffc98c` | key |
| Window | 6500 K `#a3b8d8` | fill, 20 % |

Colour-blind safe variant: robot ink Okabe–Ito vermillion `#D55E00`,
crash marks blue pencil `#0072B2`, the elite's band sky blue `#56B4E9`;
every state is also carried by shape (glyph, hatching, band).

**Lighting.** One warm work lamp raking from the upper left at ~35° so
each raised glyph throws a hard little shadow — raking light is how
printers inspect type, and it is the realism cue that makes the faces read
as relief, not decals. A cool window fill from the right. A soft pool of
lamplight follows `@` (the compositor's lamp), so you are always the
brightest thing on the stone; robots come out of the dim edges and their
red ink catches the light as they close in. Filmic tone mapping, a light
vignette, fine grain.

**Camera.** A long lens (≈ 26° FOV) from above and in front at ≈ 55°
pitch — the product-photography angle for a tabletop — framing the whole
chase. Big chains push in a little with a shallow macro depth of field;
the death pulls up to look straight down on the proof.

**You (`@`).** A maple wood-type sort, end-grain face, raised `@` inked
black, a little taller than the robots. It moves the way you walk a heavy
block across a bench: rocking onto one bottom edge and pivoting — a rigid
object moving honestly, no fake limbs.

**Robots (`+`).** Cast type-metal sorts with a raised `+` in vermilion,
an ink haze round the glyph and red ink creeping over the top edges (the
realism cue: a well-used face). They rock-walk toward you, a clattering
crowd of lead. The Hunter-killer elite is bound in a brass ferrule round
its top and takes two hops.

**Scrap heaps (`*`).** *Pied type* — the printer's word for spilled,
jumbled type. Fallen sorts lie on their sides in a pile; the crash sprays
red ink in a radial star on the paper underneath, so from above a heap
still reads as `*`.

**Robot collision.** *Robot + robot:* the two sorts slam together on the
meeting square, both tip into each other, bright metal flecks fly, ink
sprays in a star and droplets spot the paper. Sound: a sharp double
*clack* with a short metallic ring. *Robot + scrap:* the sort topples onto
the pile, which grows; a dull *thunk*, a rattle and a puff of dust. In a chain, each crash rings a step higher
up a scale; a proofreader's red-pencil *deleatur* (delete mark) strikes
through each fallen sort, and the running count is written in the margin
in red pencil — `×3`, `×5`.

**Teleport.** A proofreader's *move* mark: a pencil circle round the `@`,
a flowing line with an arrowhead to the new square; the sort lifts (its
shadow grows and softens), follows the line and drops with a clack. The
old square keeps a faint black ghost impression — where you left — and the
new one gets a ring of dust.

**Readability aids.** Next-turn preview drawn in graphite on the sheet:
ghost `+` outlines where each robot will step, with short arrows; crashes
the next turn will cause are circled in red pencil. Danger cue: fine
graphite cross-hatching on every square a robot can reach — how a
designer shades "unusable" on a layout.

**Signature moment — "The Death Proof".** When a robot lands on you, the
heavy cylinder of a proof press rolls across the forme and the sheet lifts
toward the camera: your last position printed in red and black, with
`AARRrrgghhhh....` set in type exactly where the original prints it — at
your square, over the field (`main.c:177-178`). You keep the proof.

**Level transition, rising pressure.** The forme is *distributed*: pied
sorts fly back up into the dark case, ink stains fade. Then it is re-set —
red sorts drop in with clacks, 10, 20, 30, 40, denser and faster each
level; the lamp dims a step and a low pressure drone rises. At 40 (the
original's cap, `MAXROBOTS`) the chase is full and the level card is
stamped `FULL FORME`.

**Sound.** A room tone, a slow wall clock. Your step: a crisp maple
*tock*. Robot steps: a shower of tiny lead ticks, denser and brighter as
the nearest robot closes in, over a drone that swells at two squares.
Crashes: clacks pitched up a scale along a chain; scrap hits: thunks.
Teleport: pencil scratch, lift, clack. Level clear: a counter bell. Death:
the press — sub-bass thump, cylinder rumble, paper.

---

## Direction B — "Midnight Tin"

**Concept.** The robots are 1950s tin wind-up toys marching across a
nursery floor at midnight, and you are the last wooden soldier standing.

**Setting and mood.** A child's bedroom after lights-out, seen at toy
scale. The grid is a woven check rug on oak floorboards. Moonlight through
the blinds, a nightlight glowing amber by the skirting board. Playful
menace: quiet, then clattering.

**Palette.** Moonlight `#7d93b8`, nightlight amber `#f2a541`,
lithographed tin tomato `#c8412f` / cobalt `#2f5fa8` / mustard `#d9a93a`,
oak `#6b4a2e`, rug check `#3b5d4a` on `#e2d6b8`, soldier's pine `#caa472`
and red coat `#a1282b`.

**Lighting.** Cold moon key through the blinds, laying striped shadows
over the floor; warm nightlight as a low point light; each robot's chest
window flickers with flint sparks.

**Camera.** Tilt-shift macro at ≈ 35°, very shallow depth of field so the
room reads as miniature; waits drop the camera to floor level.

**You.** A painted wooden peg soldier that hops as one rigid piece.

**Robots.** Lithographed tin robots with a turning key in the back and a
sparking chest window; they stomp.

**Scrap heaps.** Crumpled tin shells with a sprung mainspring coiling out
and a key on its side.

**Robot collision.** *Robot + robot:* a tin *clang*, a spring *boing*,
gears skittering across the rug. *Robot + scrap:* the robot trips on the
pile, topples, and its key keeps turning, slower and slower, then stops.

**Teleport.** The nightlight flickers; your shadow detaches, slides across
the floor to the new square, and the soldier pops up out of it.

**Signature moment — "Wind-down".** When the last robot falls, every
heap's key unwinds to silence one by one while the nightlight steadies.

**Sound.** Clockwork: each robot a tick, the room filling with ticking as
they close in; tin clangs; a music-box level-clear.

**Why not chosen.** A strong, warm idea, but: from the play camera, forty
toy silhouettes at ~25 px are hard to tell apart from a heap; the player
figure invites the owner's human-motion bar (a hopping peg is honest, but
the direction pulls toward character animation); and "toys come alive at
night" is a well-trodden tone.

---

## Direction C — "Ferro"

**Concept.** The robots are beads of ferrofluid on a glass lab plate,
drawn toward the magnet you carry; when two beads touch they fuse and
freeze to rust.

**Setting and mood.** A physics bench at night: a glass plate with an
etched grid over a light box, instruments at the edges in darkness.
Clinical, hypnotic, liquid.

**Palette.** Ink-black fluid `#0b0b10` with white speculars, light box
`#e8f0ff`, rust `#8a3b12`, magnet steel `#9aa3ad`, poles red `#c0392b` /
blue `#2e6fb7`.

**Lighting.** Back-lit: the light box turns every bead into a crisp
silhouette; an overhead strip light draws speculars along the spikes.

**Camera.** Top-down macro with a slight tilt, shallow focus.

**You.** A small neodymium magnet puck with red and blue poles.

**Robots.** Ferrofluid beads that grow Rosensweig spikes pointing at the
magnet — the spikes point at each bead's next step, so the preview is
part of the physics.

**Scrap heaps.** A crusted rust-brown clot that grows as beads join it.

**Robot collision.** *Robot + robot:* two beads touch and merge in a slow
liquid splash, then crystallise with a crackle. *Robot + scrap:* the bead
is absorbed and the clot swells with a wet *blup*.

**Teleport.** The magnet flips polarity: iron-filing field lines ripple
across the plate and every bead's spikes swing to the new position.

**Signature moment — "Field lines".** The polarity flip above.

**Sound.** Viscous blups, crackling crystallisation, a light-box hum.

**Why not chosen.** Beautiful but it drops the robot identity entirely
("a blob that follows you" reads as a slime game), and convincing liquid
merging and spikes for forty beads is expensive to render and to read.

---

## The choice: A — "Pied Type"

Chosen with conviction, for reasons that are about *this* game:

1. **The modern view and the classic view are the same objects.** The
   robots are `+` signs, the heaps are `*`, you are `@` — cast in wood
   instead of lit in phosphor. The classic/modern split view stops being a
   gimmick and becomes the argument of the port. It honours canonical
   [`port-ideas.md`](../../../docs/port-ideas.md) §What NOT to Change:
   "`+`, `@`, `*` characters as visual identity (even in modern visual
   mode)".
2. **Readability survives forty robots.** A glyph face reads at 25 px; a
   silhouette does not. Nothing has to be decoded.
3. **Material honesty.** Wood, lead, ink, paper — a physical object you
   could stand at, the aesthetic the owner has preferred over "modern
   dark" on every board-like port.
4. **No humanoid.** Everything that moves is a rigid object moving
   honestly, so the budget goes into light, materials and the collision
   theatre instead of a gait.
5. **A percussive world.** Clacks, thunks, a press — exactly what Web
   Audio synthesis does well, and tension can be built from density.
6. **The signature moment comes from the C.** The original prints its
   epitaph *over the field at your square*; the Death Proof prints it.
7. **Cheap to draw.** Instanced blocks, one procedural floor, one shadow
   map: 60 fps with 40 robots and room for a CPU-only fallback.

Printing vocabulary used in the port (and its UI): **forme**, **chase**,
**quoin**, **furniture**, **quad**, **sort**, **pied type** / **pie**,
**proof**, **distribute**, **deleatur**, **stet**.

---

## Iteration after the first build

The first build followed the direction as first written: maple sorts for
the robots too, standing on a floor of lead *quads* whose seams made the
grid. The art-director pass on the first screenshots rejected two things:

1. **A clean red `+` on a pale block reads as a first-aid kit** at play
   scale — an association that has nothing to do with robots. An ink
   haze on the face was not enough at 25 px.
2. **The quad grid read as bathroom tile**: seams and per-quad bevels
   dominated the picture, and graphite marks vanished on grey metal.

The fix made the concept sharper rather than softer: the robots became
**type metal** (machines, literally; grey and red has no medical
association), you stayed **maple** (the one warm, organic piece), and the
floor became the compositor's **ruled make-up sheet**, where ink,
graphite, red pencil and non-photo blue are native. Later passes faded the
danger hatching with distance from you (40 robots papered the sheet), made
the Hunter-killer's band a ferrule round the top (a side band vanished at
play scale), lowered the drop-in height (raking light turned height into
stray shadows) and stacked the split view vertically.
