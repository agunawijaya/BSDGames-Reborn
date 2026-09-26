# About `number`

> **The command-line spelling bee for integers.**

---

## What Is `number`?

`number` converts decimal numbers into their English-language equivalents. Ask it for `123` and it prints `one hundred twenty-three`. Feed it `3.14` and it replies `three.`, `and`, `fourteen.`, `hundredths.` — one piece per line, unless `-l` puts them on a single line. It is a small, deterministic text filter that turns cold digits into something a human can read aloud.

## Screenshots

*Screenshots captured via [`docs/scripts/capture-screenshots.sh`](../../../docs/scripts/capture-screenshots.sh).*

![A simple integer](../media/01-command.png)
*Converting a modest integer to English words.*

![Line mode](../media/02-example.png)
*`number -l 12345` — the same number on a single line, without periods.*

![Decimal fraction](../media/03-large.png)
*`number 3.14` — integer part, `and`, fraction and its "hundredths" suffix, one piece per line.*

## Authors & Publisher

- **Author(s):** Unknown (attributed to the Regents of the University of California).
- **Publisher / distributor:** University of California, Berkeley; later NetBSD.
- **Release year:** 1988 (shipped in 4.3BSD).
- **Language:** C.

## The Era

`number` appeared in the late 1980s, when UNIX systems were increasingly used for text processing and shell scripting. The program fits the UNIX small-filter philosophy: read numbers, print words, do one thing well. It was often used to generate cheques, invoices, or any document where numbers needed to be written out in full.

## Why It's Interesting

- **Linguistic precision:** It correctly handles hyphens (`twenty-one`), hundreds, thousands, and scale names up to `vigintillion`.
- **Fraction support:** Decimal input is converted with the right ordinal suffix (`tenths`, `hundredths`, `thousandths`).
- **Batch friendly:** Multiple inputs are separated by `...` so you can pipe a list of numbers through it.
- **Compact algorithm:** The conversion fits in about 300 lines of C using three lookup tables.

## Difficulty & Progression

There is no difficulty or progression. The program processes whatever number it is given, up to a 65-digit limit.

## Making-Of / Anecdotes

The program's scale-name table (`name3[]`) reaches `vigintillion` (10^63), which is far larger than the 65-digit input limit strictly requires. This generous table means the program could be easily extended to handle bigger numbers.

## Cultural Impact

`number` is a direct ancestor of the "spell out number" functions found in accounting software, cheque-printing libraries, and document-generation tools. It also appears in countless programming exercises asking students to convert digits to words.

## Known Bugs (Historical)

- **Zero handling:** `0` prints `zero.` (and `zero` in `-l` mode, like other values), but a negative zero keeps its sign: `number -- -0` prints `minus` / `zero.`.
- **Whitespace handling:** Leading whitespace is skipped; embedded whitespace is treated as an error.
- **Line length:** A stdin line holds at most 254 characters plus its newline (a 256-byte buffer); a longer line, or a last line with no newline at all, stops the program with `line too long.`

## See Also

- [`how-to-play.md`](./how-to-play.md) — for actually using the tool.
- [`architecture.md`](./architecture.md) — for the code side.
- [`lineage.md`](./lineage.md) — for descendants.
- [`references.md`](./references.md) — for source citations.
