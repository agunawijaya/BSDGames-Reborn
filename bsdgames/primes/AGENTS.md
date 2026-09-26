# AGENTS.md — `primes` (BSDGames Reborn)

This file provides context for AI agents and human contributors
working specifically on the port of **`primes`**.

For repository-wide instructions, see the **root
[`AGENTS.md`](../../AGENTS.md)**. Read that file first.

---

## 1. What This Game Is

- **Category:** Utility / Mathematics
- **One-line description:** Generate prime numbers in a given range.
- **Upstream source:**
  <https://github.com/vattam/BSDGames/tree/master/primes>

## 2. Port Status

- **Current status:** 📖 Docs only — port **skipped** by
  [`docs/decisions/primes-001-skip-port.md`](./docs/decisions/primes-001-skip-port.md)
  (owner's decision, 2026-09-26). Do not start a port unless a new ADR
  supersedes it.
- **Owner:** Agun
- **Baseline released?** no

## 3. Folder Contents

```
primes/
├── README.md         Landing page for this game
├── AGENTS.md         This file
├── CLAUDE.md         Thin pointer to this file
├── docs/             14 documentation files (see README)
│   ├── decisions/    Per-game ADR overrides (may be empty)
│   └── ...
├── src/              Implementation
├── data/             Game data
├── media/            Screenshots / demos
└── tests/            Automated tests
```

## 4. Design Decisions Specific to `primes`

*If any root defaults have been overridden for this game, they appear
as ADRs in [`docs/decisions/`](./docs/decisions/). Silence = defer to
root defaults.*

- [`docs/decisions/primes-001-skip-port.md`](./docs/decisions/primes-001-skip-port.md) — skip the port; the program is a museum piece in the
  Arcade Hall (accepted 2026-09-26).

## 5. Gotchas & Non-Obvious Notes

- The program uses a pre-computed prime table up to 65537 and a wheel pattern for 3, 5, 7, 11, 13 to speed up sieving.
- Negative inputs are rejected with `negative numbers aren't permitted.`
- The default stop value is 2^32-1 (4294967295).
- With no arguments, `primes` reads the start value from stdin.

## 6. Workflow

Follow the porting workflow in
[`../../docs/porting-guide.md`](../../docs/porting-guide.md).

## 7. Attribution Reminder

- Original C source lives locally — do **not** commit it to this
  repo.
- Preserve original BSD copyright/authorship as a comment where you
  transcribe algorithms from the original.
- List sources in [`docs/references.md`](./docs/references.md).
