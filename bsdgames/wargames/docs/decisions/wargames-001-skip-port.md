# ADR wargames-001: Skip the `wargames` port — a museum piece in the Arcade Hall

- **Status:** Accepted
- **Date:** 2026-09-26
- **Deciders:** repo owner
- **Scope:** Per-game override (`wargames`)

## Context

`wargames` is not a compiled game but a POSIX shell script of 52
lines, whose working part is lines 37–51
([`architecture.md`](../architecture.md)). It prints
`Would you like to play a game? ` without a newline, reads one line,
strips everything outside `[-a-z0-9]` with `sed`, and tests whether
`/usr/games/$x` exists. If it does, `tput clear` wipes the screen and
`exec` replaces the script with that game. If not, `exec cat` prints a
here-document and the program is over:

```
A strange game.
The only winning move is
not to play.
```

The script is Berkeley's, dated 1993; the man page was written by Joey
Hess in 1998 ([README](../../README.md)). The man page is almost
entirely a tribute to the 1983 film *WarGames* (MGM, directed by John
Badham): it opens with *"Shall we play a game?"*, promises that "the
likelihood of Global Thermonuclear Warfare resulting is much
smaller....", and lists the film under SEE ALSO
([`manpage.md`](../manpage.md)).

What made it matter is that the joke uses the system as its straight
man. The menu of games is whatever happens to be installed in
`/usr/games`; everything else — an empty line, `Robots` (the filter
deletes capitals), or "global thermonuclear war", which becomes
`globalthermonuclearwar` — earns the film's last word
([`how-to-play.md`](../how-to-play.md)). In fifteen lines it also
teaches five shell habits: a prompt without a newline, a whitelist
filter, test-before-run, `exec` hand-off, and a here-document
([`lessons.md`](../lessons.md)).

In a browser tab there is no `/usr/games`, and without it only the
quote branch survives. The first triage (2026-09-25) scored `wargames`
Medium for browser meaning and history, Low for visual value, and
Partial for Unix dependence, and proposed a BUNDLE: a shared *Terminal
Toybox* cabinet, one small shell where the stream utilities run and
pipe into each other
([port triage](../../../../arcade-hall/docs/port-triage.md)). That
proposal was never accepted.

## Options Considered

### Option A — Faithful port: a terminal-style web page

**Description:** A page that prints the prompt, applies the same
filter, and looks the answer up in a list standing in for
`/usr/games`: empty, or the repo's released ports, where a match
navigates to the port.

**Pros:**
- Tiny, and keeps the prompt and the quote verbatim, as
  [`port-ideas.md`](../port-ideas.md) insists.

**Cons:**
- With an empty list every answer gets the quote: a five-second
  one-liner with nothing behind it.
- With a list, it is a launcher whose list must track `progress.md` —
  which the Arcade Hall already does from a generated manifest
  (ADR-007, D7).
- `exec` has no browser equivalent; a page can navigate away, not
  become the game.

**Suitable when:** the project wants a running copy of every binary for
its own sake.

### Option B — Reinterpretation: a WOPR-style launcher

**Description:** The fullest version of
[`port-ideas.md`](../port-ideas.md): a phosphor-green terminal with a
typewriter reveal and an optional 8-bit voice prompt, fuzzy matching
of game names, a launcher grid of the BSDGames ports, and a "Global
Thermonuclear War" ASCII minigame that ends in the quote.

**Pros:**
- The most fun version, and the launcher grid gives the joke real
  games to open again.

**Cons:**
- The launcher grid is the Arcade Hall. A second front door that opens
  ports is the "aggregated hub" the owner's directive in ADR-006 rules
  out; ADR-007 relaxed that only for a presentation layer, not for
  coupling ports together.
- The minigame and the voice are new content inspired by the film, not
  by the program — the "no longer preservation" problem `dm-001` found.

**Suitable when:** the hall itself wants a terminal-style greeting —
a hall feature, amending ADR-007, not a port.

### Option C — The first triage's *Terminal Toybox* bundle

**Description:** One small shell in a cocktail-table cabinet where the
nine stream utilities (`caesar`, `countmail`, `factor`, `number`,
`pig`, `primes`, `random`, `wargames`, `wtf`) run and pipe into each
other; `wargames` launches whichever of them is "installed".

**Pros:**
- The only design that gives `wargames` what it needs, a shell and a
  games directory — the most faithful home it could have in a browser.

**Cons:**
- A shell emulator plus eight more ports, to host a fifteen-line joke.
- The owner has decided not to port any of the nine, and the BUNDLE
  outcome is retired ("not used since 2026-09-26").

**Suitable when:** a browser shell is being built for other reasons.

### Option D — Skip the port; a museum piece in the Arcade Hall

**Description:** Keep the canonical docs as the record, write no port,
and show `wargames` in the hall as a glass case holding its own output.

**Pros:**
- The capture ([`02-quote.txt`](../../media/02-quote.txt)) holds the
  whole visible program: the prompt and the quote.
- The shell lessons are already written up in
  [`lessons.md`](../lessons.md).
- Zero maintenance.

**Cons:**
- A visitor cannot answer the question.
- The launch branch — the half that needed Unix — cannot appear in a
  capture at all.

**Suitable when:** a program's meaning depends on an environment the
project cannot supply.

## Decision

**We chose Option D — skip the port; the program is a museum piece.**

This is the repo owner's decision of 2026-09-26, taken after seeing the
Arcade Hall: *"saya pikir ada beberapa items yang tidak akan di-porting,
masuk sebagai museum artifact saja seperti dm"* ("I think some items
will not be ported, and go in as museum artifacts only, like dm").

`wargames` is not a game but a doorway to the games installed beside
it, and its punchline works because the door usually opens. In this
repository that doorway already exists: the Arcade Hall, generated from
`progress.md`, opens every released port. A port would be a second,
hand-kept door (Options A and B), and the Toybox would be a whole shell
built to hold a joke (Option C). What remains once the door is taken
away — a prompt and a quote — is exactly what the glass case shows.
The program supplies its own verdict: the only winning move is not to
port it.

## Consequences

### Positive

- The canonical docs (`about.md`, `architecture.md`, `lessons.md`,
  `spec.md`, `manpage.md` and the rest) stay and remain the record.
- The Arcade Hall shows `wargames` as a glass case in the Simulation &
  Strategy row, with its `media/*.txt` output printed inside and a
  plaque linking to this ADR.
- `docs/progress.md` marks it "Docs-only; port skipped by ADR
  `wargames-001`".

### Negative / Risks

- No playable `wargames` anywhere in the project, and the launcher
  half is known only from the docs.
- [`test-scenarios.md`](../test-scenarios.md) Scenario 4 expected
  `R@b ots!` to become `Rbots`; corrected on 2026-09-26 to `bots`, since
  the filter drops capitals too (`wargames:40`).

### Follow-on Work

- No `ports/` folder is planned; none is created.
- [`port-ideas.md`](../port-ideas.md) is kept as the record of what a
  port could have been; [`diff-log.md`](../diff-log.md) likewise.
- [`docs/progress.md`](../../../../docs/progress.md), the game
  [README](../../README.md) and [`AGENTS.md`](../../AGENTS.md) record
  this decision and link here.

## Review

Revisit if the hall gains a terminal-style entrance, where the prompt
could greet visitors and open released ports (a hall feature by
amendment to ADR-007, not a port); if a browser shell is ever built for
other programs, making Option C nearly free; or if ADR-006's
"no aggregated hub" directive changes.

## References

- Game docs: [`README`](../../README.md), [`about.md`](../about.md),
  [`architecture.md`](../architecture.md), [`lessons.md`](../lessons.md),
  [`manpage.md`](../manpage.md), [`how-to-play.md`](../how-to-play.md),
  [`port-ideas.md`](../port-ideas.md), [`media/`](../../media/).
- Precedent: [ADR dm-001](../../../dm/docs/decisions/dm-001-skip-port.md).
- [Port triage](../../../../arcade-hall/docs/port-triage.md) — the plaque
  reason and the first triage's proposal.
- [ADR-007 — BSD Arcade Hall](../../../../docs/decisions/007-arcade-hall.md)
  and [ADR-006 — Multi-port architecture](../../../../docs/decisions/006-multi-port-architecture.md).
- [`docs/progress.md`](../../../../docs/progress.md).
