# AGENTS.md — `ppt` (BSDGames Reborn)

This file provides context for AI agents and human contributors
working specifically on the port of **`ppt`**.

For repository-wide instructions, see the **root
[`AGENTS.md`](../../AGENTS.md)**. Read that file first.

---

## 1. What This Game Is

- **Category:** Utility / Display Toy
- **One-line description:** Format text as 8-bit paper tape or decode it back.
- **Upstream source:**
  <https://github.com/vattam/BSDGames/tree/master/ppt>

## 2. Port Status

- **Current status:** 📖 Docs only — port **skipped** by
  [`docs/decisions/ppt-001-skip-port.md`](./docs/decisions/ppt-001-skip-port.md)
  (owner's decision, 2026-09-26). Do not start a port unless a new ADR
  supersedes it.
- **Owner:** Agun
- **Baseline released?** no

## 3. Folder Contents

```
ppt/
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

## 4. Design Decisions Specific to `ppt`

*If any root defaults have been overridden for this game, they appear
as ADRs in [`docs/decisions/`](./docs/decisions/). Silence = defer to
root defaults.*

- [`docs/decisions/ppt-001-skip-port.md`](./docs/decisions/ppt-001-skip-port.md) — skip the port; the program is a museum piece in the
  Arcade Hall (accepted 2026-09-26).

## 5. Gotchas & Non-Obvious Notes

- Each output line represents one byte: `|` + bits 7–3 + `.` feed hole + bits 2–0 + `|` (11 characters).
- The feed hole `.` always sits between bits 3 and 2 (five bits to its left, three to its right).
- Set bits are printed as `o`; unset bits as spaces.
- Decode mode `-d` reads ppt output from stdin and recovers the original bytes.

## 6. Workflow

Follow the porting workflow in
[`../../docs/porting-guide.md`](../../docs/porting-guide.md).

## 7. Attribution Reminder

- Original C source lives locally — do **not** commit it to this
  repo.
- Preserve original BSD copyright/authorship as a comment where you
  transcribe algorithms from the original.
- List sources in [`docs/references.md`](./docs/references.md).
