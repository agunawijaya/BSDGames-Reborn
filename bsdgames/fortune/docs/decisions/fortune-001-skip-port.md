# ADR fortune-001: Skip the `fortune` port — a museum piece in the Arcade Hall

- **Status:** Accepted
- **Date:** 2026-09-26
- **Deciders:** repo owner
- **Scope:** Per-game override (`fortune`)

## Context

`fortune` prints a random epigram and exits. It was written in 1979 by
Ken Arnold at the Computer Systems Research Group, UC Berkeley (the
[README](../../README.md) and [`about.md`](../about.md) say 1979; other
docs write "1979/1985", and `about.md` dates the ROT13 split to 1985).
For decades it lived in `~/.login` and `~/.profile`, so that
opening a terminal meant reading a joke, a law of programming or a line
of Bierce first. Its flags shape the draw: `-s` and `-l` split at 160
characters, `-o` and `-a` reach the offensive file, `-m` searches by
regular expression, and `40% fileA 60% fileB` weights the files.

What made it matter is under the surface, and it is three things:

- **The `strfile` index.** `strfile` reads a `%`-delimited text file in
  one pass and writes a `.dat` file: a 24-byte header, then a table
  of 64-bit big-endian byte offsets. `fortune` picks `i`, seeks to entry `i` of
  the table, then seeks straight to that byte of the text — two seeks
  whatever the file's size. `unstr` turns an index back into text.
  ([`architecture.md`](../architecture.md), [`notes.md`](../notes.md).)
- **The ROT13 compromise.** Rather than censor, the offensive quotes
  were moved to `fortunes-o` and stored in ROT13, readable only with an
  explicit `-o` or `-a`. ROT13 is its own inverse, so one routine
  encodes and decodes ([`lessons.md`](../lessons.md) §3).
- **The corpus.** `fortunes`, `fortunes2` and `fortunes-o` preserve
  the one-liners of Thompson, Ritchie, Joy and Dijkstra alongside
  cookie-slip fortunes — an oral history of early computing culture.

It is also still alive outside this project: `fortune-mod` carries it
in Linux distributions, and `cowsay`
made `fortune | cowsay` a meme ([`lineage.md`](../lineage.md)). The
first triage (2026-09-25) proposed PORT ("the Unix cookie jar"),
scoring it High for browser meaning and High for historical value but
Medium for interactive value
([port triage](../../../../arcade-hall/docs/port-triage.md)). That
proposal was never accepted.

## Options Considered

### Option A — Faithful port: a terminal-style web page

**Description:** A page with a prompt that accepts `fortune` and its
flags, bundles the three data files, and reads real `.dat` indexes with
the same two-seek lookup, ROT13 decoding and `-m` search.

**Pros:**
- The index format is fully specified ([`spec.md`](../spec.md),
  [`notes.md`](../notes.md)); a reader would be small.
- Keeps every flag the port-ideas call core identity.

**Cons:**
- A web page has no login to greet; `fortune` without the ritual is a
  button that prints a quote.
- The two-seek trick is invisible, and in a browser that has already
  downloaded the file it saves nothing.
- Shipping `fortunes-o` forces a presentation ruling first — the open
  question in [`port-ideas.md`](../port-ideas.md) §5.

**Suitable when:** the project wants a running copy of every binary.

### Option B — Reinterpretation: the *Fortune Explorer*

**Description:** The centrepiece of [`port-ideas.md`](../port-ideas.md)
§2: an interactive browser over the whole database with live fuzzy
search, instant preview, copy to clipboard, a built-in `--cow` speech
bubble, and pluggable backends (`.dat`, SQLite FTS5, JSON/TOML) behind
UTF-8-safe text handling.

**Pros:**
- Turns a one-shot command into something to explore.
- The corpus — the real treasure — becomes browsable.

**Cons:**
- A quote browser with search is what quote sites and bots already are;
  no hook that says "BSD".
- With FTS5 doing the searching, the `.dat` index — the structure that
  made `fortune` worth studying — becomes a compatibility format.

**Suitable when:** the goal is a tool for reading quotes, not a record
of how `fortune` worked.

### Option C — `fortune` as a service: Wasm engine and REST API

**Description:** [`port-ideas.md`](../port-ideas.md) §3: compile the
engine and database into one Wasm module for client-side fortunes on
personal sites, plus a server mode (`GET /v1/fortune?category=…`)
returning JSON.

**Pros:**
- Follows where the lineage actually went (quote APIs, chat bots).

**Cons:**
- Infrastructure with nothing to see; nothing for a hall visitor.
- A service is maintained indefinitely; the project ports games.

**Suitable when:** someone needs a quote API — as its own project.

### Option D — Skip the port; a museum piece in the Arcade Hall

**Description:** Keep the canonical docs as the record, write no port,
and show the program in the hall as a glass case holding its own
output.

**Pros:**
- The three captures show the three ideas: a plain run
  (`01-fortune.txt`); a mild offensive entry as ROT13 on disk beside
  `fortune -o`'s decoding (`02-offensive.txt`); a search for Ken
  Thompson in `fortune`'s own `%%` format (`03-search.txt`).
- No ruling needed on the offensive file; no service to maintain.
- The living program stays one package install away.

**Cons:**
- The only one of the sixteen the triage rated High for historical
  value has no running copy in the project.
- Breaks the "port everything" symmetry, as `dm` already did.

**Suitable when:** a program's value is its data structure and its
corpus, and the program itself is still in use elsewhere.

## Decision

**We chose Option D — skip the port; the program is a museum piece.**

This is the repo owner's decision of 2026-09-26, taken after seeing the
Arcade Hall: *"saya pikir ada beberapa items yang tidak akan di-porting,
masuk sebagai museum artifact saja seperti dm"* ("I think some items
will not be ported, and go in as museum artifacts only, like dm").

`fortune`'s history is real, but it is carried by things that are not
the executable: a login ritual that a browser tab cannot reproduce, a
file format whose point was saving disk seeks on a shared VAX, a
cipher used as a social contract, and a corpus of quotations. The
canonical docs teach the first three; the corpus lives on, maintained,
in `fortune-mod`. A faithful port would be a button that prints a
quote; the reinterpretations are quote browsers and quote APIs the
world already has, and both demote the `strfile` index to a legacy
format. The glass
case, with a cookie, a ROT13 page and a search printed inside, is the
honest exhibit.

## Consequences

### Positive

- The canonical docs (`about.md`, `architecture.md`, `lessons.md`,
  `spec.md`, `notes.md`, `manpage.md` and the rest) stay and remain the
  record.
- The Arcade Hall shows `fortune` as a glass case in the Fun / Fortune / Info row,
  with its `media/*.txt` output printed inside and a plaque linking to
  this ADR.
- `docs/progress.md` marks it "Docs-only; port skipped by ADR
  `fortune-001`".

### Negative / Risks

- Visitors who know `fortune` may expect to run it; the plaque must
  carry the reason.
- The three fortune captures were hand-made (quotes absent from the
  upstream data files, an invented `-m` format, an editorial note).
  They were re-made from the real binary on 2026-09-26 by a new
  `capture_fortune` routine in `docs/scripts/capture-screenshots.sh`,
  which builds `fortune`, `strfile` and the data files from the
  upstream source; the case now shows genuine output.
- The byte-order disagreement between [`about.md`](../about.md),
  [`lessons.md`](../lessons.md) and [`diff-log.md`](../diff-log.md) was
  settled from the source and corrected on 2026-09-26: `strfile` writes
  32-bit big-endian header fields and 64-bit big-endian offsets. The
  docs that called the offsets 32-bit were corrected the same day.

### Follow-on Work

- No `ports/` folder is planned; none is created.
- [`port-ideas.md`](../port-ideas.md) is kept as the record of what a
  port could have been; [`diff-log.md`](../diff-log.md) likewise.
- [`docs/progress.md`](../../../../docs/progress.md), the game
  [README](../../README.md) and [`AGENTS.md`](../../AGENTS.md) record
  this decision and link here.

## Review

Revisit if `fortune-mod` and the bsdgames packages stop being
installable (the program would then be alive only here), if the owner
rules on how the offensive database should be presented, or if a port
idea makes the `strfile` index itself visible rather than hiding it.

## References

- Game docs: [`README`](../../README.md), [`about.md`](../about.md),
  [`architecture.md`](../architecture.md), [`lessons.md`](../lessons.md),
  [`port-ideas.md`](../port-ideas.md), [`lineage.md`](../lineage.md),
  [`media/`](../../media/).
- Precedent: [ADR dm-001](../../../dm/docs/decisions/dm-001-skip-port.md).
- [Port triage](../../../../arcade-hall/docs/port-triage.md) — the plaque
  reason and the first triage's proposal.
- [ADR-007 — BSD Arcade Hall](../../../../docs/decisions/007-arcade-hall.md).
- [`docs/progress.md`](../../../../docs/progress.md).
