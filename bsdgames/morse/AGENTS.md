# AGENTS.md — `morse` (BSDGames Reborn)

This file provides context for AI agents and human contributors
working specifically on the port of **`morse`**.

For repository-wide instructions, see the **root
[`AGENTS.md`](../../AGENTS.md)**. Read that file first.

---

## 1. What This Utility Is

- **Category:** Cryptography / Text-Transform
- **One-line description:** International Morse code encoder/decoder.
- **Upstream source:**
  <https://github.com/vattam/BSDGames/tree/master/morse>

## 2. Port Status

- **Current status:** 📖 Docs only — port **skipped** by
  [`docs/decisions/morse-001-skip-port.md`](./docs/decisions/morse-001-skip-port.md)
  (owner's decision, 2026-09-26). Do not start a port unless a new ADR
  supersedes it.
- **Owner:** Agun.
- **Baseline released?** No.

## 3. Folder Contents

```
morse/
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

## 4. Design Decisions Specific to `morse`

- [`docs/decisions/morse-001-skip-port.md`](./docs/decisions/morse-001-skip-port.md) — skip the port; the program is a museum piece in the
  Arcade Hall (accepted 2026-09-26).

## 5. Gotchas & Non-Obvious Notes

- No original man page in upstream BSDGames source.
- Encoding ends with the SK prosign.
- Decode mode prints `x` for unknown tokens.

## 6. Workflow

Follow [`../../docs/porting-guide.md`](../../docs/porting-guide.md).

## 7. Attribution Reminder

- Original C source lives locally in `BSDGames-master/morse/` — do **not** commit it.
- List sources in [`docs/references.md`](./docs/references.md).
