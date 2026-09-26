# ADR countmail-001: Skip the `countmail` port — a museum piece in the Arcade Hall

- **Status:** Accepted
- **Date:** 2026-09-26
- **Deciders:** repo owner
- **Scope:** Per-game override (`countmail`)

## Context

`countmail` is a joke. Its man page names it in one line: *"be
obnoxious about how much mail you have"*. It is a POSIX `/bin/sh`
script with no options, first written by Noah Friedman in 1993; the
NetBSD version is by Charles M. Hannum, and it first appeared in NetBSD
1.3 (1998) ([README](../../README.md), [`manpage.md`](../manpage.md)).
It counts the messages in your mailbox, spells the number out in
capitals, and laughs at you:

```
TWELVE!

TWELVE MAIL MESSAGES!

HAHAHAHAHA!
```

The script is two halves ([`architecture.md`](../architecture.md)).
The first measures: `` set -- `from | wc -l` `` — one line that asks
`from(1)` to list the mail spool and `wc(1)` to count the lines. Above
it sits a pure-shell read loop, commented out, with the author's own
verdict: *"horrendously slow on every implementation I've tried"*. The
second half converts: it pads the count with zeros, strips three digits
at a time (`v=${v%%???}`), turns each group into words with `case`
patterns, and appends `THOUSAND`, `MILLION` and so on up to
`SEPTILLION`; past that it prints *"YOU HAVE TOO MUCH MAIL!"* to stderr
and exits 1. `ONE` gets the singular `MESSAGE`; an empty result becomes
`ZERO` ([`lessons.md`](../lessons.md)).

Everything the joke needs from the world is the local Unix mail spool
of a multi-user host — the thing a browser does not have. The triage
scored it Low for browser meaning, Low for interactive value, Low for
historical value and **Total** for Unix dependence, the only program
besides `dm` with that score, and noted that its number-to-words half
overlaps `number`
([port triage](../../../../arcade-hall/docs/port-triage.md)). The
first triage (2026-09-25) proposed a BUNDLE: one shared *Terminal
Toybox* cabinet for nine stream utilities, `countmail` among them. That
proposal was never accepted.

## Options Considered

### Option A — Faithful port: a terminal-style web page

**Description:** A page that prints the same three lines. With no
mailbox to read, it takes the count from a `--mock N` field, as
[`port-ideas.md`](../port-ideas.md) suggests.

**Pros:**
- Tiny; the whole behaviour is in [`spec.md`](../spec.md).
- Keeps the capitals, the singular `ONE` and the laugh — the port-ideas'
  "What NOT to Change".

**Cons:**
- With a typed-in number it counts nothing; it becomes a number-to-words
  converter with a laugh, which is `number`'s job.
- The joke is about *your* mail; a count you choose is not funny.

**Suitable when:** the goal is a running copy regardless of meaning.

### Option B — Reinterpretation: an IMAP inbox shouter

**Description:** The strongest idea in [`port-ideas.md`](../port-ideas.md):
a single-page web dashboard that reads a real mailbox through IMAP,
the Gmail API or Microsoft Graph, and announces the count in the
original all-caps style — with achievements ("Inbox Zero",
"Septillionaire") and an opt-in leaderboard of unread counts.

**Pros:**
- The joke lands again: it is your mail, and today there is plenty.

**Cons:**
- A browser cannot speak IMAP; it needs a server and the visitor's
  mail credentials or an OAuth grant — a heavy privacy and security
  cost for a one-line joke.
- Mail clients already show "1,247 unread"; the program's
  [`lineage.md`](../lineage.md) names unread badges as its descendants.

**Suitable when:** someone builds it as its own small project.

### Option C — One exhibit in a shared *Terminal Toybox*

**Description:** The first triage's proposal: one cocktail-table
cabinet in the hall shared by the nine small stream utilities
(`caesar`, `countmail`, `factor`, `number`, `pig`, `primes`, `random`,
`wargames`, `wtf`). For `countmail` it would still need a mock count.

**Pros:**
- One shared shell for many tiny programs; cheap per program.
- `countmail` and `number` would sit side by side, showing the overlap.

**Cons:**
- Superseded: the owner made all nine museum pieces, so the Toybox
  would have no other occupants; the BUNDLE outcome is not used since
  2026-09-26.
- Inside the Toybox, `countmail` would still be Option A.

**Suitable when:** several small utilities are being ported together.

### Option D — Skip the port; a museum piece in the Arcade Hall

**Description:** Keep the canonical docs as the record, write no port,
and show the program in the hall as a glass case holding its own
output.

**Pros:**
- Three captures tell the whole joke: `ONE`, `TWELVE`, and `ZERO MAIL
  MESSAGES!` — even an empty mailbox gets laughed at.
- No mailbox, credentials or server; nothing to maintain.

**Cons:**
- No running copy; the shell tricks are read, not run.
- Breaks the "port everything" symmetry, as `dm` already did.

**Suitable when:** a program depends entirely on an environment that no
longer exists where the project runs.

## Decision

**We chose Option D — skip the port; the program is a museum piece.**

This is the repo owner's decision of 2026-09-26, taken after seeing the
Arcade Hall: *"saya pikir ada beberapa items yang tidak akan di-porting,
masuk sebagai museum artifact saja seperti dm"* ("I think some items
will not be ported, and go in as museum artifacts only, like dm").

`countmail` is the purest case of the sixteen. Its only input is a
multi-user host's mail spool; take that away and what is left is a
number spelled in capitals, which `number` already does. Giving it a
real mailbox again means a server and someone's mail credentials — far
too much for a punchline. What is worth keeping is small and fully
recorded: the joke itself, in three captures, and a neat lesson in
POSIX shell — `case` as a number parser, `${v%%???}` as arithmetic, and
an honest comment admitting that the pure version was too slow to ship.

## Consequences

### Positive

- The canonical docs (`about.md`, `architecture.md`, `lessons.md`,
  `spec.md`, `manpage.md` and the rest) stay and remain the record.
- The Arcade Hall shows `countmail` as a glass case in the Fun / Fortune /
  Info row, with its `media/*.txt` output printed inside and a plaque linking
  to this ADR.
- `docs/progress.md` marks it "Docs-only; port skipped by ADR
  `countmail-001`".

### Negative / Risks

- No running copy; the only way to see it live is on a Unix host with a
  mail spool and `from(1)`, which [`notes.md`](../notes.md) warns modern
  systems may lack.
- The captures are named `01-start`, `02-midgame`, `03-gameover` after
  the game template; they are three separate runs (one, twelve and zero
  messages), not one session.

### Follow-on Work

- No `ports/` folder is planned; none is created.
- [`port-ideas.md`](../port-ideas.md) is kept as the record of what a
  port could have been; [`diff-log.md`](../diff-log.md) likewise.
- [`docs/progress.md`](../../../../docs/progress.md), the game
  [README](../../README.md) and [`AGENTS.md`](../../AGENTS.md) record
  this decision and link here.

## Review

Revisit if the owner ever revives the BUNDLE outcome for the small text
utilities, if `number` is ported and a mock count would ride on its
number-to-words engine for free, or if a port idea finds a count the
browser genuinely has that makes the joke land without anyone's mail.

## References

- Game docs: [`README`](../../README.md), [`about.md`](../about.md),
  [`architecture.md`](../architecture.md), [`lessons.md`](../lessons.md),
  [`port-ideas.md`](../port-ideas.md), [`manpage.md`](../manpage.md),
  [`media/`](../../media/).
- Precedent: [ADR dm-001](../../../dm/docs/decisions/dm-001-skip-port.md).
- [Port triage](../../../../arcade-hall/docs/port-triage.md) — the plaque
  reason and the first triage's proposal.
- [ADR-007 — BSD Arcade Hall](../../../../docs/decisions/007-arcade-hall.md).
- [`docs/progress.md`](../../../../docs/progress.md).
