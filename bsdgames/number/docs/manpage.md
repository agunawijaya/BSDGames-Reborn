# `number` — Man Page Mirror + Annotation

> Mirror of the original `.6` man page with modern commentary.

---

## Name

`number` — convert Arabic numerals to English.

## Synopsis

```sh
number [-l] [number ...]
```

## Description

The `number` utility prints the English equivalent of the number to the standard output, with each 10^3 magnitude displayed on a separate line. If no argument is specified, `number` reads lines from the standard input.

## Options

- `-l` — Display the number on a single line.

## Bugs

Although `number` understand fractions, it doesn't understand exponents.

## Examples

```sh
$ number 123
one hundred twenty-three.

$ number -l 12345
twelve thousand three hundred forty-five
```

## Annotation

The original man page is minimal. Notable implementation details not covered:

- The 65-digit input limit (`MAXNUM`).
- Fractional handling and pluralisation (`pfract`).
- The `...` separator printed between multiple inputs in both modes (`-l` keeps it).

These are documented in [`architecture.md`](./architecture.md) and [`spec.md`](./spec.md).

"Each 10^3 magnitude displayed on a separate line" means `number 12345` prints `twelve thousand.` and `three hundred forty-five.` on two lines; `-l` joins them but keeps the `...` separators between inputs.

## See Also

- [`how-to-play.md`](./how-to-play.md)
- [`architecture.md`](./architecture.md)
- [`spec.md`](./spec.md)
