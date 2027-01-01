#!/bin/sh
# Build the robots oracle: the unmodified upstream C source + harness.c.
#   sh make-oracle.sh <path-to-BSDGames/robots> <output-binary>
# Runs on Linux / WSL with gcc. Upstream: https://github.com/vattam/BSDGames
set -e
SRC="$1"
OUT="$2"
HERE="$(cd "$(dirname "$0")" && pwd)"
TMP="$(mktemp -d)"
CFLAGS="-O0 -w -std=gnu99 -DFANCY -DMAX_PER_UID=5 -D__RCSID(x)= -D__COPYRIGHT(x)= -I$HERE/include -I$SRC"
cc1() { gcc $CFLAGS "$@"; }
cc1 -c "$SRC/main.c" -o "$TMP/main.o" -Dquit=orig_quit -Dgetpid=fake_getpid -Dgetchar=fake_getchar -Dsleep=fake_sleep
cc1 -c "$SRC/move.c" -o "$TMP/move.o" -Dgetchar=fake_getchar -Dusleep=fake_usleep -Dsleep=fake_sleep
cc1 -c "$SRC/move_robs.c" -o "$TMP/move_robs.o" -Dmove_robots=orig_move_robots -Dalarm=fake_alarm
cc1 -c "$SRC/make_level.c" -o "$TMP/make_level.o" -Dmake_level=orig_make_level
cc1 -c "$SRC/score.c" -o "$TMP/score.o" -Dscore=orig_score
cc1 -c "$SRC/query.c" -o "$TMP/query.o" -Dgetchar=fake_getchar
cc1 -c "$SRC/play_level.c" -o "$TMP/play_level.o" -Dalarm=fake_alarm
for f in auto extern flush_in init_field rnd_pos; do cc1 -c "$SRC/$f.c" -o "$TMP/$f.o"; done
cc1 -c "$HERE/harness.c" -o "$TMP/harness.o"
gcc -o "$OUT" "$TMP"/*.o
rm -rf "$TMP"
echo "oracle built: $OUT"
