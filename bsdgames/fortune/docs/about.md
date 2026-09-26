# About Fortune

> *"Trying to define yourself is like trying to bite your own teeth.
> -- Alan Watts"*

---

## 1. Program Overview

**Fortune** is one of the most famous and enduring text utilities in the history of computing.
Written in **1979** by **Ken Arnold** at the Computer Systems Research Group (CSRG), University of
California, Berkeley, `fortune` prints a random epigram, humorous adage, philosophical aphorism,
or literary quote upon invocation.

For over four decades, `fortune` served as the digital greeting card for millions of UNIX users,
typically placed inside `~/.login`, `~/.profile`, or `~/.bashrc` to deliver a spark of wisdom or wit
each time a programmer opened a terminal session.

Beneath its playful surface lies a masterclass in early systems engineering: to prevent slow disk
head seeks and heavy CPU loads on multi-user VAX and PDP-11 systems, Ken Arnold designed a tripartite
binary indexing architecture (`fortune`, `strfile`, `unstr`) capable of retrieving any quote from
multi-megabyte databases in **constant $O(1)$ time**.

---

## 2. Historical & Cultural Context

```mermaid
flowchart LR
    A["UNIX /etc/motd<br/>(1970s Bell Labs)<br/>Static system announcements"] --> B["Cookie Programs<br/>Early PDP-11 quote scripts"]
    B --> C["BSD Fortune (1979)<br/>Ken Arnold · UC Berkeley<br/>strfile O(1) binary indexer"]
    C --> D["The ROT13 Compromise (1985)<br/>fortunes-o offensive database"]
    C --> E["fortune-mod & Debian (1990s)<br/>Massive multi-lingual expansions"]
    E --> F["Cowsay & Lolcat (1999+)<br/>ASCII bovine companion"]
    F --> G["Discord Bots & Web APIs (2010s)<br/>Daily quote microservices"]
    C --> H["Modern Spiritual Successor<br/>(BSDGames Reborn)"]
    G -.influence.-> H
```

### The Message of the Day Evolution
In the early days of UNIX at Bell Labs, system administrators communicated maintenance schedules
and news via `/etc/motd` (Message of the Day). Students and researchers at UC Berkeley soon began
adding humorous fortune-cookie slips to their login scripts. Recognizing that dozens of concurrent
users opening sequential text files simultaneously bogged down time-sharing disks, Ken Arnold built
a dedicated utility backed by a pre-compiled binary offset index: **`strfile`**.

### The Great ROT13 Compromise
During the mid-1980s, as universities opened their computer labs to diverse undergraduate populations,
certain bawdy, cynical, or politically sharp quotes in the database generated administrative friction.
Rather than censoring the collection, Ken Arnold and the Berkeley team implemented a brilliant
cultural compromise:
- Fortunes were partitioned into two files: standard family-friendly maxims (`fortunes`) and
  potentially offensive quotes (`fortunes-o`).
- The contents of `fortunes-o` were stored on disk **obfuscated with the Caesar cipher ROT13**.
  Anyone browsing the raw files on disk could not read them casually.
- To display offensive fortunes, a user was required to pass explicit opt-in flags: `-o` (offensive only)
  or `-a` (all fortunes). The client decoded the text on-the-fly into terminal memory.

---

## 3. Visual Tour

Below are text captures demonstrating the primary operational modes of BSD Fortune. They are the
upstream binary's own output, re-captured on 2026-09-26 with
`bash docs/scripts/capture-screenshots.sh fortune`, which builds `fortune`, `strfile` and the data
files from `BSDGames-master/fortune/`.

### A Plain Invocation
Executing standard random selection, which draws from the default `fortunes` file:

![A plain fortune run](../media/01-fortune.txt)
*Figure 1: `fortune` with no arguments. The capture routine re-runs it until the fortune is at most two lines long, so that it fits the glass case.*

### ROT13 Obfuscation & Decoding
Demonstration of the offensive database stored obfuscated on disk and rendered in cleartext via `-o`:

![ROT13 Offensive Database](../media/02-offensive.txt)
*Figure 2: A mild entry of the offensive set, a political quip. The first three lines are the entry as stored on disk in the installed `fortunes-o` (generated from the plain-text `fortunes-o.real` by `tr a-zA-Z n-za-mN-ZA-M`), printed with `grep`; the rest is the output of `fortune -o -m 'friendly dog'`. On disk, `fortunes-o` is stored obfuscated with ROT13; `fortune -o` decodes it on the fly.*

### Regular Expression Pattern Query
Utilizing `-m pattern` to search for specific authors or topics in the selected files (by default only `fortunes`):

![Regex Search](../media/03-search.txt)
*Figure 3: `fortune -m 'Ken Thompson'`. Each match follows a `%%` line, and the file name `(fortunes)` is printed once, after the first match. Only the default `fortunes` file is searched.*

---

## 4. Why It's Fun & Cultural Impact

1. **Serendipitous Discovery:** In an era before endless social media feeds, running `fortune` was
   a miniature moment of serendipity. You might encounter a Zen koan, an excerpt from Ambrose Bierce's
   *Devil's Dictionary*, or a classic programming law (like Murphy's Law or Brooks' Law).
2. **Cowsay Synergy:** In the late 1990s, Tony Monroe created `cowsay`, which famously piped `fortune`
   output into an ASCII cow speech bubble (`fortune | cowsay`), becoming an enduring meme of hacker
   culture and Linux desktop configuration.
3. **The Hacker Ethos:** The database served as a living oral history of early computing culture,
   preserving legendary one-liners from Ken Thompson, Dennis Ritchie, Bill Joy, and Edsger Dijkstra.

---

## 5. Content Categorization & Progression

While not a game with levels, `fortune` provides a rich categorization and probability weighting
hierarchy:

| Categorization Mode | Flag / Syntax | Selection Behavior |
|---|---|---|
| **Clean / Standard** | Default | Selects uniformly from the `fortunes` file only; other files are read only when named (or with `-a`). |
| **Offensive Only** | `-o` | Selects strictly from ROT13-obfuscated databases (`fortunes-o`). |
| **All Fortunes** | `-a` | Blends clean and offensive databases into a single unified pool: every file in the fortune directory. |
| **Short Maxims** | `-s` | Filters for dictums strictly shorter than **160 characters**. |
| **Long Dictums** | `-l` | Filters for dictums of **160 characters or longer**. |
| **Weighted Probabilities** | `N% file` | Allows users to allocate explicit probabilities (e.g. `40% humor 60% science`). |
| **Equal File Weight** | `-e` | Treats all database files as having equal probability, regardless of item count. |

---

## 6. Known Bugs and Historical Quirks

1. **Byte Order in Binary `.dat` Files:**
   The upstream `strfile` writes every header field as a 32-bit big-endian (network-order) integer
   through its own `h2nl()`, and every seek offset as a 64-bit big-endian number (`fwrite_be_offt()`);
   `fortune` reads them back with `BE32TOH`/`BE64TOH`, and `strfile(8)` states that "all fields are
   written in big-endian byte order". A `.dat` index built on any CPU therefore reads correctly on any other.
2. **Single-Byte ASCII Assumptions:**
   In 1979, the ROT13 implementation assumed standard 7-bit ASCII characters (`'a'`–`'z'`, `'A'`–`'Z'`).
   Applying ROT13 to multi-byte UTF-8 sequences corrupted high-order byte characters.
3. **Delimiter Clashes:**
   The default quote delimiter is a single percent sign (`%`) on a line by itself. If a quotation
   unintentionally contained `%` at column 0, `strfile` fractured the quotation into two separate entries.
