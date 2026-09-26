# Art Direction — BSD Arcade Hall

> **Current direction: *Classic Arcade* — chosen by the owner on 2026-09-26.**
> It replaced *Night Shift*, which I (Claude) had picked on my own on
> 2026-09-25 and which the owner rejected after seeing it. Both stories are
> kept here, because the reasons are the useful part. Summary in
> [ADR-007](../../docs/decisions/007-arcade-hall.md) D3.
>
> The brief: a walkable (or smoothly guided) 3D arcade hall at night, zoned
> by the 11 catalog categories, each zone with its own signage; neon, CRT
> glow, bloom — with a distinctive identity, not a generic synthwave
> template. Every pixel of the hall itself comes from code (zero raster).

---

## Classic Arcade (current)

**Container.** A tidy game centre of the 1980s, at night. You come in on a
raised entrance landing, three lit steps above the floor, and look out over
straight rows of upright cabinets standing across the room, all facing you,
with a central aisle running to the back. At the back: a long prize counter
and, above it, the Hall of Fame wall.

**The rule that keeps it tidy.** The room is neutral and dark — black walls,
black ceiling, warm white downlights. **Colour comes from the cabinets** (side
art, T-moulding, lit marquees, screens) **and from a few neon signs**, nothing
else. No coloured room lights, no haze, no equipment, no wall graphics.

**Three cues that make it read as an arcade in three seconds:**

1. **The blacklight carpet** — small fluorescent rings, stars, squiggles and
   triangles on near-black, faintly glowing (as under UV tubes), small and
   calm enough to stay underfoot.
2. **Rows of black cabinets with side art** — every cabinet the same
   silhouette, standing in straight, evenly spaced lines; the zone's colour
   sweeps across its side panels in three stripes.
3. **Neon** — each zone's name in glass-tube neon on a black backer, hung
   above its half-row; the title and *Hall of Fame* in neon on the back wall;
   an LED dot-matrix board over the entrance with the live counts.

### Floor plan

Zones fill half-rows in catalog order — left half, right half, next row —
so the floor reads like a page. Rows are 5 m apart (a 4 m aisle between
the fronts of one row and the backs of the next), so standing in front of a
half-row you see all of it. The navigation follows the same page: → always
moves to the right on screen, and carries on from the left half of a row
into its right half.

### The three states

| State | Form | Read at a glance |
|---|---|---|
| **Playable** | upright cabinet, powered | marquee lit, the port's screenshots on the CRT, a pool of screen light on the carpet |
| **Coming soon** | upright cabinet, off | marquee unlit, dark tube with a faint burn-in of the original 1980s screen, a paper "Coming soon" note taped to the glass |
| **Not planned** | a glass museum case standing in its zone's row | a lit case on a black pedestal; inside, the original program's own output printed on green-bar paper (its `media/*.txt` capture — bcd's punched card, banner's giant letters…); a brass plaque stating why it is not ported. `dm`, alone in Administration, sits in a glass section of the prize counter with its `/etc/dm.conf` and a padlock. |
| *Bundle* | *cocktail table cabinet* | *Unused since the owner's decision of 2026-09-26; kept for a future bundle.* |

### Palette

One colour per zone, used for side art, trim, the zone's neon and the
Directory: amber `#ffb000` (Adventure & RPG), red `#ff5a3c` (Board),
blue `#6f86ff` (Card — it was paper white `#f4e7cf` until 2026-09-26, when the owner found canfield glaring), yellow-green `#c8ff4a` (Puzzle & Word),
pink `#ff4fb4` (Arcade & Action), sky `#7cd3ff` (Simulation), green
`#39ff14` (Crypto & Text), cyan `#2df2df` (Math), orange `#ff7a1a`
(Display), violet `#b58cff` (Fun), cold white `#dfe8ff` (Administration).
Room: black walls `#17181d`, carpet ground `#0b0c16`, cabinets `#141418`,
warm downlights.

**Glow is scaled by luminance.** A trim glows at `0.16 / luminance` of its
colour (clamped), and the focus highlight the same way, so a yellow-green or
cyan cabinet does not flare while a blue or red one looks dim. A near-white
zone colour glared even so, which is why Card Games is blue now.

### Typography

- **Tilt Neon** — the neon signs (a typeface drawn as bent glass tubes).
- **5×7 LED dot matrix** — the entrance scoreboard, drawn dot by dot.
- **Marquees** keep their per-family faces (Fraunces, Bungee, Big Shoulders
  Stencil, IBM Plex Mono, vector lettering for the display toys).
- **IBM Plex Sans Condensed / Mono** — all DOM UI. **Caveat** — the
  handwritten notes.

### Heritage

The Hall of Fame wall: the fan-fold timeline (every program's year and
original authors, from the manifest, and the wider story from
`docs/timeline.md`) under *Hall of Fame · 1973–2003* in amber neon (the
years come from the data); a notice board with the seven "why BSDGames
matters" cards; a hard-copy terminal on the counter.

### Sound

Air conditioning and mains hum; across the floor, other cabinets play a few
notes of their attract tunes, buttons get hammered, a coin drops, someone
scores. Focusing a cabinet adds its CRT whine and an attract jingle
generated from its name. Muted by default.

---

## History — Night Shift (2026-09-25, rejected)

I wrote three directions and chose one myself, without asking the owner
first — a mistake, given that the owner decides aesthetic direction:

- **A — *Night Shift*** (chosen by me): a university machine room at 2 a.m.
  turned into an arcade — raised-floor tiles waxed to a mirror, cinder-block
  walls, equipment racks with blinking lamps between the bays, a different
  CRT-phosphor colour lighting each bay, vector-display lettering, haze,
  stencilled bay markings.
- **B — *Glass Teletype Gallery***: a museum at night, spotlit plinths.
- **C — *Phosphor Boulevard***: a covered neon street — rejected as the
  synthwave template.

**What the owner saw** (review, 2026-09-26): *"kacau sekali, jelek"* — very
chaotic, ugly; terminals stacked into the mainframes; pressing → moved the
view to the left. All three were real:

1. **Too many elements at once.** Racks, angled signs from neighbouring bays,
   wall stencils, haze cones, a mirror floor and eleven saturated coloured
   lights in one view. Each was defensible alone; together they were noise.
2. **Collisions.** In every five-exhibit bay the end cabinets stood about
   19 cm inside the rack rows. The layout test checked cabinet centres, not
   bodies, so it passed. (Fixed; the test now checks footprints.)
3. **→ went left.** "Next" followed catalog order, which runs right-to-left
   on screen in the bays on the left wall. (Fixed; a test now checks that →
   moves right on screen in every zone.)

The owner then chose between a **tidy classic arcade**, a **simplified
machine room** and a **gallery**, and picked the first — with
fly-to-each-cabinet navigation kept.

## What is deliberately *not* in the hall

No coloured room lighting, no haze, no mirror floor, no equipment or props
between the rows, no wall graphics, no chrome sunsets or grid horizons, no
real company marks or logos, no stock textures.
