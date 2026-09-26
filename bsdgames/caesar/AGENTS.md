# AGENTS.md — `caesar` (BSDGames Reborn)

This file provides context for AI agents and human contributors
working specifically on the port of **`caesar`**.

For repository-wide instructions, see the **root
[`AGENTS.md`](../../AGENTS.md)**. Read that file first.

---

## 1. What This Utility Is

- **Category:** Cryptography / Text-Transform
- **One-line description:** Caesar-cipher decoder using frequency analysis or explicit rotation.
- **Upstream source:**
  <https://github.com/vattam/BSDGames/tree/master/caesar>

## 2. Port Status

- **Current status:** 📖 Docs only — port **skipped** by
  [`docs/decisions/caesar-001-skip-port.md`](./docs/decisions/caesar-001-skip-port.md)
  (owner's decision, 2026-09-26). Do not start a port unless a new ADR
  supersedes it.
- **Owner:** Agun.
- **Baseline released?** No.

## 3. Folder Contents

```
caesar/
├── README.md
├── AGENTS.md
├── CLAUDE.md
├── docs/
│   ├── decisions/
│   └── ...
├── src/
├── data/
├── media/
└── tests/
```

## 4. Design Decisions Specific to `caesar`

- [`docs/decisions/caesar-001-skip-port.md`](./docs/decisions/caesar-001-skip-port.md) — skip the port; the program is a museum piece in the
  Arcade Hall (accepted 2026-09-26).

## 5. Gotchas & Non-Obvious Notes

- Stateless Unix filter.
- Auto-detect mode uses hard-coded English letter frequencies.
- Explicit rotation mode applies ROT-N directly.

## 6. Workflow

Follow [`../../docs/porting-guide.md`](../../docs/porting-guide.md).

## 7. Attribution Reminder

- Original C source lives locally in `BSDGames-master/caesar/` — do **not** commit it.
- List sources in [`docs/references.md`](./docs/references.md).
