# ADR wtf-001: Skip the `wtf` port — a museum piece in the Arcade Hall

- **Status:** Accepted
- **Date:** 2026-09-26
- **Deciders:** repo owner
- **Scope:** Per-game override (`wtf`)

## Context

`wtf` expands acronyms: `wtf RTFM` prints `RTFM: read the fine/fucking manual`.
It is not C but a POSIX shell script of under 70 lines, released into the public
domain. Its man page says it first appeared in NetBSD 1.5
([`about.md`](../about.md), [`manpage.md`](../manpage.md)). The script works in
four steps:

- upper-cases the argument with `tr`;
- finds it in a tab-separated database with `fgrep`, and trims the match with
  `sed`;
- if there is no entry, asks `whatis(1)` whether the word is a command;
- failing that, prints `Gee...  I don't know what XYZABC means...` to stderr and
  exits 1.

A leading `is` is silently dropped, so `wtf is WTF` reads as English
(`wtf.in:35-37`). Two databases ship: `acronyms` (chat and office slang) and
`acronyms.comp` (computer terms, selected with `-t comp`). `-f` and `ACRONYMDB`
select others.

It mattered because Usenet, IRC and early instant messaging made acronym-heavy
English a daily problem. As [`about.md`](../about.md) puts it: "Rather than ask a
human what `BOFH` meant, you could ask the machine." The project's
[heritage notes](../../../../docs/heritage.md) count it among the package's
cultural artefacts, "an 'acronym dictionary' with a comedic tone".

A port has little to stand on in 2026. The hall's triage scored `wtf` *Low* for
interactive and visual value, *Low* for historical value and *Partial* for Unix
dependence. Its lesson is composition, standard Unix tools glued together
([`lessons.md`](../lessons.md)), and a browser has none of them. The `whatis`
fallback needs a man-page database that no browser has
([`notes.md`](../notes.md)). And its job now belongs to the search box:
[`lineage.md`](../lineage.md) names a browser search for "X meaning" as the
mainstream equivalent, alongside `tldr-pages` and `cheat.sh`.

## Options Considered

### Option A — Faithful port (a terminal-style web page)

**Description:** A `classic-web` page that looks words up in the two bundled
databases and prints the original's exact lines. It honours `is`, `-t comp` and
the "Gee..." message, and drops or stubs the `whatis` fallback.

**Pros:**
- Keeps the "port everything" symmetry. The databases are plain text, so no
  parser is needed.
- Preserves the program's voice: one blunt line per acronym.

**Cons:**
- Without `whatis` it differs from the original on day one, in the one branch
  that made `wtf` a Unix citizen.
- A lookup box over a decades-old word list is a worse search engine, and re-coding
  `tr | fgrep | sed` as JavaScript string calls erases the lesson.

**Suitable when:** the project wants every program runnable for its own sake.

### Option B — Reinterpret as an acronym quiz

**Description:** The strongest direction in [`port-ideas.md`](../port-ideas.md).
A quiz mode with a streak counter, a guess-the-acronym lobby where players vote on
the funniest answer, fuzzy matching, and a local LLM fallback for unknown words.

**Pros:**
- The only direction that gives `wtf` a play loop.
- Turns the database, the program's real content, into something to play with.

**Cons:**
- The program's own logic (normalise, look up, fall back) plays no part. It
  becomes a trivia game built on a list `wtf` merely reads.
- It inherits a curation job that port-ideas itself warns about. The list's 1990s
  vocabulary, profanity included, becomes public game content to moderate.

**Suitable when:** someone builds a slang-trivia game as its own project.

### Option C — Terminal Toybox bundle (first triage, 2026-09-25)

**Description:** One small shell cabinet where nine stream utilities run and pipe
into one another: `caesar`, `countmail`, `factor`, `number`, `pig`, `primes`,
`random`, `wargames` and `wtf`.

**Pros:**
- A shell is `wtf`'s natural home, and `wtf is ...` reads well at a prompt.
- One cabinet instead of nine thin ports.

**Cons:**
- `wtf` is itself a script. The toybox would have to fake `tr`, `fgrep`, `sed`
  and `whatis`, the very tools that make it worth reading.
- The owner never accepted it; the 2026-09-26 decision superseded it.

**Suitable when:** the hall wants a Unix-shell exhibit for its own sake.

### Option D — Skip the port; a museum piece in the Arcade Hall

**Description:** Write no port, and keep the canonical docs as the record. The
hall shows a lit glass case holding the original's own output from `media/`, with
a brass plaque giving the reason.

**Pros:**
- Three captures cover the whole behaviour: a hit, the `is` grammar and the folksy
  failure.
- No code to maintain, and the same treatment as `dm`.

**Cons:**
- Visitors cannot look up their own acronyms in the hall.
- Breaks the "every program gets a port" symmetry.

**Suitable when:** a program's substance is a code idiom and a data file, and
neither needs to run in a browser to be understood.

## Decision

**We chose Option D — skip the port; the program is a museum piece.**

This is the owner's decision of 2026-09-26, made after seeing the hall: *"saya
pikir ada beberapa items yang tidak akan di-porting, masuk sebagai museum artifact
saja seperti dm"* ("I think some items will not be ported, and go in as museum
artifacts only, like dm"). Sixteen programs were decided together. This ADR
records the decision in `wtf`'s own folder, as
[ADR dm-001](../../../dm/docs/decisions/dm-001-skip-port.md) did for `dm`.

`wtf`'s substance has two halves, and neither needs a port. The first is a shell
idiom: normalise at the boundary, let `fgrep` and `sed` do the work, degrade
honestly with a non-zero exit. [`lessons.md`](../lessons.md) teaches it with
`wtf.in` line references, and it reads best as shell. The second is a word list:
a period document of Usenet and IRC slang. That is data, not program; it stays
upstream, and the docs describe it. A faithful port would re-code the idiom away,
and a quiz would make a game out of the list while ignoring the program.

The glass case shows the real lines. The captures come from running the upstream
`wtf.in` against its own `acronyms` file. So the case reads
`RTFM: read the fine/fucking manual` ([`media/01-start.txt`](../../media/01-start.txt)).
This folder's README and [`architecture.md`](../architecture.md) misquoted the
entry as "read the fuckin' manual" until they were corrected on 2026-09-26. The
failure line in
[`media/03-gameover.txt`](../../media/03-gameover.txt) keeps its double space
after "Gee...".

## Consequences

### Positive

- The canonical docs in `bsdgames/wtf/docs/` stay and remain the record of the
  program. [`port-ideas.md`](../port-ideas.md) is kept as the record of what a
  port could have been.
- The Arcade Hall shows `wtf` as a glass case in the Cryptography / Text Toys
  row. The case holds its first `media/*.txt` capture, and the plaque links
  to this ADR.

### Negative / Risks

- No one can look up their own acronym in the hall. The upstream script runs
  under any POSIX shell, which is how the captures were made.
- The case shows unedited 1990s slang, profanity included. That is faithful, but
  it sits in a public hall.

### Follow-on Work

- No `ports/` folder is planned; none is created.
- [`port-ideas.md`](../port-ideas.md) is kept as the record of what a
  port could have been; [`diff-log.md`](../diff-log.md) likewise.
- [`docs/progress.md`](../../../../docs/progress.md), the game
  [README](../../README.md) and [`AGENTS.md`](../../AGENTS.md) record
  this decision and link here.

## Review

Revisit if the hall gains a real shell where filters pipe into one another
(Option C by another name). Also revisit if someone proposes showing the two
acronym databases themselves as a browsable exhibit: that is a data display in
the hall, not a port, and may not need this ADR reversed. Or if the owner
reverses the 2026-09-26 decision.

## References

- [`about.md`](../about.md), [`architecture.md`](../architecture.md),
  [`lessons.md`](../lessons.md), [`spec.md`](../spec.md),
  [`manpage.md`](../manpage.md), [`lineage.md`](../lineage.md),
  [`port-ideas.md`](../port-ideas.md).
- [`media/`](../../media/), captured by
  [`capture-screenshots.sh`](../../../../docs/scripts/capture-screenshots.sh).
- [ADR dm-001](../../../dm/docs/decisions/dm-001-skip-port.md) — the precedent.
- [`port-triage.md`](../../../../arcade-hall/docs/port-triage.md) — scores, plaque
  reason, owner's decision (§4).
- [ADR-007 — BSD Arcade Hall](../../../../docs/decisions/007-arcade-hall.md);
  [`docs/progress.md`](../../../../docs/progress.md).
- Upstream: <https://github.com/vattam/BSDGames/tree/master/wtf>.
