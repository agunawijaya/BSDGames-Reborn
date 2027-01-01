<#
  Copy native games from /usr/games Reborn into BSDGames as self-contained ports.

    powershell -NoProfile -ExecutionPolicy Bypass -File vendor/usr-games-reborn/import-from-reborn.ps1
    (or: npm run reborn:import)

  What it does, every run (safe to re-run; the Reborn repo is only read):
    - vendors packages/kit, LICENSES/ and CREDITS.md into vendor/usr-games-reborn/
    - mirrors games/<id> into bsdgames/<target>/ports/reborn/ (no node_modules, no test output)
    - makes each copy build on its own: index.html at the port root mounting the game on its own
      workbench host (dev/), a plain vite.config.ts, package.json without pnpm "workspace:*",
      fonts from npm instead of the Reborn Hall's node_modules
    - writes README.md / AGENTS.md / CLAUDE.md only when missing, PROVENANCE.md every run
    - writes small redirect ports for the programs a bundle game covers

  Nothing in BSDGames imports from the Reborn repo after this runs. Install once from the BSDGames
  root with `npm install` (npm workspaces: vendor/usr-games-reborn/packages/*, bsdgames/*/ports/reborn).
#>
param(
  [string]$Reborn = 'E:\Projects\usr-games-reborn',
  [string]$Bsd = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
)
$ErrorActionPreference = 'Stop'
$utf8 = New-Object System.Text.UTF8Encoding($false)
function Write-Text($path, $text) { [IO.File]::WriteAllText($path, $text, $utf8) }
function Read-Text($path) { [IO.File]::ReadAllText($path, $utf8) }

# id in Reborn -> BSDGames program folder; members = programs the game also covers (redirect ports)
$games = @(
  @{ id = 'dab';        target = 'dab' },
  @{ id = 'monop';      target = 'monop' },
  @{ id = 'cribbage';   target = 'cribbage' },
  @{ id = 'fish';       target = 'fish' },
  @{ id = 'mille';      target = 'mille' },
  @{ id = 'letters';    target = 'boggle' },
  @{ id = 'backgammon'; target = 'backgammon' },
  @{ id = 'arithmetic'; target = 'arithmetic'; members = @('factor', 'primes', 'number') },
  @{ id = 'signal';     target = 'morse';      members = @('caesar', 'bcd', 'ppt', 'banner') }
)

$head = (git -C $Reborn log -1 --date=short --format='%h %ad').Trim()
$vendor = Join-Path $Bsd 'vendor\usr-games-reborn'
Write-Host "Reborn at $head -> $Bsd"

# 1. Shared runtime, licences, credits
robocopy (Join-Path $Reborn 'packages\kit') (Join-Path $vendor 'packages\kit') /MIR /XD node_modules test-results /NFL /NDL /NJH /NJS /NP | Out-Null
if ($LASTEXITCODE -ge 8) { throw 'robocopy failed on packages/kit' }
robocopy (Join-Path $Reborn 'LICENSES') (Join-Path $vendor 'LICENSES') /MIR /NFL /NDL /NJH /NJS /NP | Out-Null
if ($LASTEXITCODE -ge 8) { throw 'robocopy failed on LICENSES' }
Copy-Item (Join-Path $Reborn 'CREDITS.md') (Join-Path $vendor 'CREDITS.md') -Force
Copy-Item (Join-Path $Reborn 'tsconfig.base.json') (Join-Path $vendor 'tsconfig.base.json') -Force

$scripts = @'
"scripts": {
    "dev": "vite",
    "build": "vite build",
    "test": "vitest run"
  }
'@

foreach ($g in $games) {
  $src = Join-Path $Reborn "games\$($g.id)"
  $dst = Join-Path $Bsd "bsdgames\$($g.target)\ports\reborn"
  $m = Read-Text (Join-Path $src 'manifest.json') | ConvertFrom-Json
  $gameCommit = (git -C $Reborn log -1 --date=short --format='%h %ad' -- "games/$($g.id)").Trim()

  # 2. Mirror the game; the root docs this script owns are kept (excluded by full path)
  $own = foreach ($n in 'README.md', 'AGENTS.md', 'CLAUDE.md', 'PROVENANCE.md') { Join-Path $dst $n; Join-Path $src $n }
  robocopy $src $dst /MIR /XD node_modules test-results (Join-Path $dst 'media') /XF @own /NFL /NDL /NJH /NJS /NP | Out-Null
  if ($LASTEXITCODE -ge 8) { throw "robocopy failed for $($g.id)" }

  # 3. Standalone entry: the workbench page, moved to the port root
  $html = Read-Text (Join-Path $dst 'dev\index.html')
  $html = $html -replace 'src="\./', 'src="./dev/' -replace 'href="\./', 'href="./dev/'
  $html = $html -replace '<title>[^<]*</title>', "<title>$($m.title)</title>"
  Write-Text (Join-Path $dst 'index.html') $html

  Write-Text (Join-Path $dst 'vite.config.ts') @"
import { defineConfig } from 'vite';

/**
 * $($m.title), copied from /usr/games Reborn ($gameCommit). index.html at this folder's root mounts
 * the game on its own workbench host (dev/), a stand-in for the Reborn Hall: Hall XP, packages and
 * the Hall's pause menu are not part of BSDGames. @usr-games/kit is the vendored copy in
 * vendor/usr-games-reborn/packages/kit, installed by the npm workspace at the BSDGames root.
 */
export default defineConfig({});
"@

  # 4. package.json: npm workspace instead of pnpm, scripts that work from this folder
  $pj = Read-Text (Join-Path $dst 'package.json')
  $pj = $pj -replace '"workspace:\*"', '"*"'
  if ($pj -match '"scripts"\s*:\s*\{[^}]*\}') { $pj = $pj -replace '"scripts"\s*:\s*\{[^}]*\}', $scripts.Trim() }
  else { $pj = $pj -replace '("type"\s*:\s*"module",)', "`$1`n  $($scripts.Trim())," }
  Write-Text (Join-Path $dst 'package.json') $pj

  # 4b. tsconfig: the shared base lives in vendor/usr-games-reborn, not two folders up
  $tc = Join-Path $dst 'tsconfig.json'
  if (Test-Path $tc) {
    $tt = Read-Text $tc
    Write-Text $tc ($tt -replace '"extends"\s*:\s*"\.\./\.\./tsconfig\.base\.json"', '"extends": "../../../../vendor/usr-games-reborn/tsconfig.base.json"')
  }

  # 5. Fonts from npm, not from the Reborn Hall's node_modules
  Get-ChildItem (Join-Path $dst 'dev') -File -Recurse | Where-Object { $_.Extension -in '.ts', '.js' } | ForEach-Object {
    $t = Read-Text $_.FullName
    $n = $t -replace "(['""])\.\./\.\./\.\./apps/hall/node_modules/", '$1'
    if ($n -ne $t) { Write-Text $_.FullName $n }
  }

  # 5b. Screenshots for the Arcade Hall: media/ holds a copy of the game's docs/media
  $shots = Join-Path $dst 'media'
  New-Item -ItemType Directory -Force $shots | Out-Null
  Get-ChildItem $shots -File | Remove-Item -Force
  if (Test-Path (Join-Path $dst 'docs\media')) {
    Get-ChildItem (Join-Path $dst 'docs\media') -File -Recurse | Where-Object { $_.Extension -in '.png', '.jpg', '.webp' } | Copy-Item -Destination $shots
  }

  # 6. Docs
  $members = if ($g.members) { ' It also covers ' + (($g.members | ForEach-Object { "``$_``" }) -join ', ') + '.' } else { '' }
  Write-Text (Join-Path $dst 'PROVENANCE.md') @"
# Provenance

- **Source:** /usr/games Reborn, ``games/$($g.id)/`` (``E:\Projects\usr-games-reborn``)
- **Game last changed there:** $gameCommit
- **Reborn repo at copy time:** $head
- **Copied by:** ``vendor/usr-games-reborn/import-from-reborn.ps1`` (re-run it to refresh)

Copied, not referenced: nothing here imports from the Reborn repo. The shared runtime
``@usr-games/kit`` is vendored in ``vendor/usr-games-reborn/packages/kit``; licences and credits in
``vendor/usr-games-reborn/LICENSES`` and ``CREDITS.md``.

Changes made for BSDGames, and only these: ``index.html`` at the port root (the workbench page from
``dev/``), a plain ``vite.config.ts``, ``package.json`` scripts and ``"*"`` instead of pnpm's
``"workspace:*"``, ``tsconfig.json`` pointing at the vendored base, and font imports from npm in ``dev/``. The Reborn Hall's features (XP, packages,
achievements, the Hall's pause menu and its "Back to the Hall") do not exist here; the workbench host
stands in for the Hall.
"@
  if (-not (Test-Path (Join-Path $dst 'README.md'))) {
    $how = ($m.howToPlay | ForEach-Object { "- $_" }) -join "`n"
    Write-Text (Join-Path $dst 'README.md') @"
# $($g.target) · reborn port: *$($m.title)*

> $($m.tagline)

$($m.teaser)$members

Copied from /usr/games Reborn; see [PROVENANCE.md](./PROVENANCE.md). Inspired by ``$($m.inspiredBy.program)`` ($($m.inspiredBy.year)).

## How to play

$how

## Run and build

From the BSDGames root, once: ``npm install``. Then in this folder: ``npm run dev`` to play,
``npm run build`` for a static build in ``dist/``, ``npm test`` for the game's own tests. The Arcade
Hall builds this port with Vite like any other Vite port.

## Docs

The game's own design docs, ADRs and screenshots came along in [docs/](./docs/).
"@
  }
  if (-not (Test-Path (Join-Path $dst 'AGENTS.md'))) {
    Write-Text (Join-Path $dst 'AGENTS.md') @"
# AGENTS.md · ``$($g.target) / reborn``

A copy of /usr/games Reborn's ``games/$($g.id)``. Do not edit the game here: change it in the Reborn
repo and re-run ``vendor/usr-games-reborn/import-from-reborn.ps1``. Only ``index.html``,
``vite.config.ts``, ``package.json`` scripts and the font imports are BSDGames-side. Read the root
[``AGENTS.md``](../../../../AGENTS.md) and [PROVENANCE.md](./PROVENANCE.md).
"@
  }
  if (-not (Test-Path (Join-Path $dst 'CLAUDE.md'))) {
    Write-Text (Join-Path $dst 'CLAUDE.md') "# CLAUDE.md`n`nFor all agent instructions, see [``AGENTS.md``](./AGENTS.md).`n"
  }

  # 7. Redirect ports for the programs a bundle covers
  foreach ($member in @($g.members)) {
    if (-not $member) { continue }
    $r = Join-Path $Bsd "bsdgames\$member\ports\reborn"
    New-Item -ItemType Directory -Force $r | Out-Null
    $to = "../../../$($g.target)/ports/reborn/index.html"
    Write-Text (Join-Path $r 'index.html') @"
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>$($m.title) · $member</title>
    <meta http-equiv="refresh" content="0; url=$to" />
  </head>
  <body>
    <p><code>$member</code> is played inside <a href="$to">$($m.title)</a>.</p>
  </body>
</html>
"@
    $rshots = Join-Path $r 'media'
    New-Item -ItemType Directory -Force $rshots | Out-Null
    Get-ChildItem $rshots -File | Remove-Item -Force
    Get-ChildItem (Join-Path $dst 'media') -File | Select-Object -First 3 | Copy-Item -Destination $rshots
    Write-Text (Join-Path $r 'README.md') @"
# $member · reborn port: *$($m.title)* (bundle)

``$member`` is one of the programs covered by *$($m.title)*, copied from /usr/games Reborn into
[``bsdgames/$($g.target)/ports/reborn/``](../../../$($g.target)/ports/reborn/). This folder only
redirects there.
"@
  }
  Write-Host ("{0,-11} -> bsdgames/{1}/ports/reborn  ({2})" -f $g.id, $g.target, $gameCommit)
}
Write-Host 'Done. Next: npm install (BSDGames root), then npm run reborn:build'
