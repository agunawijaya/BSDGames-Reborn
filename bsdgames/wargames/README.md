# wargames

> **"Shall we play a game?" — the famous BSDGames Easter egg from the movie *WarGames*.**

**Category:** Simulation & Strategy / Easter egg
· **Status:** 📖 Docs only — port skipped by [ADR wargames-001](./docs/decisions/wargames-001-skip-port.md) (owner's decision, 2026-09-26)
· **Original author(s):** University of California, Berkeley (shell script); Joey Hess (man page)
· **First released:** 1993 (script), 1998 (man page)

---

## About This Folder

This folder documents **`wargames`** from the original
BSDGames package. It is a self-contained learning artifact — code +
history + design record + technical breakdown.

## Documentation

| Doc | What's in it |
|---|---|
| [`docs/about.md`](./docs/about.md) | Brochure — authors, publisher, year, cultural notes, bugs |
| [`docs/how-to-play.md`](./docs/how-to-play.md) | Manual, tips, examples |
| [`docs/architecture.md`](./docs/architecture.md) | Original shell-script analysis |
| [`docs/lessons.md`](./docs/lessons.md) | Beginner-friendly lessons drawn from the original code |
| [`docs/port-ideas.md`](./docs/port-ideas.md) | Modernisation brainstorm — UI/UX, reinterpretations |
| [`docs/spec.md`](./docs/spec.md) | Reverse-specification of mechanics |
| [`docs/notes.md`](./docs/notes.md) | Working notes |
| [`docs/manpage.md`](./docs/manpage.md) | Mirror + annotation of the original `.6` man page |
| [`docs/diff-log.md`](./docs/diff-log.md) | Feature-by-feature original → port log |
| [`docs/test-scenarios.md`](./docs/test-scenarios.md) | Manual verification scripts |
| [`docs/lineage.md`](./docs/lineage.md) | Genre siblings and modern descendants |
| [`docs/references.md`](./docs/references.md) | Sources & citations |

## Running the Original

*No port is planned — see [ADR wargames-001](./docs/decisions/wargames-001-skip-port.md). The example below is the original program.*

```
$ wargames
Would you like to play a game?
```

## Media

See [`media/`](./media/) for screenshots and demos.

## Attribution

Based on the original **`wargames`** shell script by the University of
California, Berkeley and the man page by Joey Hess as shipped in
BSDGames. See [`../../ATTRIBUTION.md`](../../ATTRIBUTION.md).
