# `primes` — Man Page Mirror + Annotation

> Mirror of the original `.6` man page with modern commentary.

---

## Name

`primes` — generate primes.

## Synopsis

```sh
primes [start [stop]]
```

## Description

The `primes` utility prints primes in ascending order, one per line, starting at or above `start` and continuing until, but not including, `stop`.

The `start` value must be at least 0 and not greater than `stop`. The `stop` value must not be greater than 4294967295. The default value of `stop` is 4294967295.

When invoked with no arguments, `start` is read from standard input. `stop` is taken to be 4294967295. The `start` value may be preceded by a single `+` and is terminated by a non-digit character. The input line must not be longer than 255 characters.

## Diagnostics

Out of range or invalid input results in an appropriate error message being written to standard error.

## Bugs

`primes` won't get you a world record.

## Annotation

The man page describes the interface but does not explain the segmented sieve, wheel pattern, or prime table. Those implementation details are covered in [`architecture.md`](./architecture.md).

Two stdin details disagree with this source. `read_num_buf()` reads into a 100-byte buffer (`primes.c:195`), so the input line holds at most 98 characters plus the newline, not 255. And the number must be followed directly by the newline: any other trailing character (`53 `, `53x`) is an `illegal numeric format.` (`primes.c:212-213`).

The 4294967295 cap reflects the original's 32-bit `unsigned long`: `BIG` is `ULONG_MAX` (`primes.h:47`), so a 64-bit build accepts larger values and defaults `stop` to 2^64−1, printing correct primes below 4295098368 (65537² − 1) but crashing with a floating-point exception when a range reaches that bound, as the sieve loop runs past the end of the 65537 prime table (`primes.c:308-322`).

## See Also

- [`how-to-play.md`](./how-to-play.md)
- [`architecture.md`](./architecture.md)
- [`spec.md`](./spec.md)
