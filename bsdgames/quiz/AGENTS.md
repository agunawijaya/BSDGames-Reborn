# AGENTS.md — `quiz` (BSDGames Reborn)

This file provides context for AI agents and human contributors
working specifically on the port of **`quiz`**.

For repository-wide instructions, see the **root
[`AGENTS.md`](../../AGENTS.md)**. Read that file first.

---

## 1. What This Game Is

- **Category:** Puzzle & Word Games
- **One-line description:** Data-driven trivia drill with reversible
  question/answer categories.
- **Upstream source:**
  <https://github.com/vattam/BSDGames/tree/master/quiz>

## 2. Port Status

- **Current status:** 📖 Docs only — port **skipped** by
  [`docs/decisions/quiz-001-skip-port.md`](./docs/decisions/quiz-001-skip-port.md)
  (owner's decision, 2026-09-26). Do not start a port unless a new ADR
  supersedes it.
- **Owner:** Agun (Kimi)
- **Baseline released?** no

## 3. Folder Contents

```
quiz/
├── README.md         Landing page for this game
├── AGENTS.md         This file
├── CLAUDE.md         Thin pointer to this file
├── docs/             14 documentation files (see README)
│   ├── decisions/    Per-game ADR overrides (may be empty)
│   └── ...
├── src/              Implementation
├── data/             Empty — the question files stay upstream (BSDGames-master/quiz/datfiles/)
├── media/            Screenshots
└── tests/            Automated tests
```

## 4. Design Decisions Specific to `quiz`

*If any root defaults have been overridden for this game, they appear
as ADRs in [`docs/decisions/`](./docs/decisions/). Silence = defer to
root defaults.*

- [`docs/decisions/quiz-001-skip-port.md`](./docs/decisions/quiz-001-skip-port.md) — skip the port; the program is a museum piece in the
  Arcade Hall (accepted 2026-09-26).

## 5. Gotchas & Non-Obvious Notes

- The original uses a tiny custom regexp engine (`rxp.c`) to parse
  categories and match answers.
- Data files use colon-separated fields; the first field in the index
  is the path to the subject data file.
- Categories can be reversed: `quiz victim killer` and
  `quiz killer victim` use the same data file.
- Tutorial mode (`-t`) repeats missed questions and downweights new
  ones.
- `pathnames.h.in` supplies the default index directory.

## 6. Workflow

Follow the porting workflow in
[`../../docs/porting-guide.md`](../../docs/porting-guide.md).

## 7. Attribution Reminder

- Original C source lives in `BSDGames-master/quiz/` — do **not**
  commit it to this repo.
- Preserve the BSD copyright notice and original authorship where you
  transcribe logic from the original.
- List sources in [`docs/references.md`](./docs/references.md).
