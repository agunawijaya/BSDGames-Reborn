# The sculpts

Every figure on the stage is sculpted in code: signed distance shapes (`sdf.h`) posed on a skeleton, blended,
turned into meshes, with capes and coat skirts settled by a small cloth simulation. Nothing here runs in the
browser; the game loads the finished `models/*.pak`.

| File | Holds |
| --- | --- |
| `sdf.h` | The kit: shapes, blending, meshing, baked shade, cloth |
| `count.h`, `poses.h` | Count Nachtvorn and his poses (`lunge`, `rise`, `grip`, `strike`, `hand`), and the `skull` |
| `wolf.h` | The werewolf (`wstand`, `whowl`, `wsnarl`, `wthroat`) |
| `captain.h` | Captain Blackrot (`klamp`, `kstartle`, `khug`, `kreach`, `ksink`, `kbow`) and his hat (`khat`) |
| `doktor.h` | Doktor Formalin (`dpour`, `drecoil`, `dshield`, `dcough`, `dkneel`, `dfaint`, `dtoast`) |
| `tomb.h` | Amun-Rekh (`mpeek`, `mwalk`, `mgrab`), the priest (`pcalm`, `plook`, `pward`, `psink`, `ppraise`), the `jackal` and the `coffin` lid |
| `astro.h` | The last of the crew (`stype`, `slook`, `sshield`, `scling`, `sdrift`, `ssalute`) |
| `main.cpp` | `bake <name>` writes `out/<name>.bin` |
| `pack.mjs` | Thins, quantises and compresses a `.bin` into a `.pak` (needs `npm i meshoptimizer`; `Q` is the share of triangles kept) |

```bash
mkdir -p out
g++ -O3 -ffast-math -std=c++17 -pthread -DWOLF main.cpp -o bake
./bake klamp && Q=.42 node pack.mjs out/klamp.bin && cp out/klamp.pak ../models/
```

`Q` is .5 for the crypt's figures and .42 for the captain, the Doktor and the spacesuit, .4 for the tomb. The werewolf's coat and the Doktor's hair are grown in the browser
(`src/stage/werewolf.mjs`), not baked.
