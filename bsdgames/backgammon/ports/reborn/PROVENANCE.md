# Provenance

- **Source:** /usr/games Reborn, `games/backgammon/` (`E:\Projects\usr-games-reborn`)
- **Game last changed there:** 48de75a 2026-12-24
- **Reborn repo at copy time:** fd36297 2026-12-26
- **Copied by:** `vendor/usr-games-reborn/import-from-reborn.ps1` (re-run it to refresh)

Copied, not referenced: nothing here imports from the Reborn repo. The shared runtime
`@usr-games/kit` is vendored in `vendor/usr-games-reborn/packages/kit`; licences and credits in
`vendor/usr-games-reborn/LICENSES` and `CREDITS.md`.

Changes made for BSDGames, and only these: `index.html` at the port root (the workbench page from
`dev/`), a plain `vite.config.ts`, `package.json` scripts and `"*"` instead of pnpm's
`"workspace:*"`, `tsconfig.json` pointing at the vendored base, and font imports from npm in `dev/`. The Reborn Hall's features (XP, packages,
achievements, the Hall's pause menu and its "Back to the Hall") do not exist here; the workbench host
stands in for the Hall.