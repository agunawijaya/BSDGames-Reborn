# Fortune — Original Code Architecture

A technical deep-dive into Ken Arnold's tripartite systems architecture, binary seek-table compilation
(`strfile`), $O(1)$ random-access retrieval (`fortune`), and stream decompilation (`unstr`).

---

## 1. Upstream Module Map

The upstream source code resides in [`vattam/BSDGames/tree/master/fortune`](https://github.com/vattam/BSDGames/tree/master/fortune):

```
vattam/BSDGames/tree/master/fortune/
├── fortune/                # Main retrieval client
│   ├── fortune.c           # CLI parsing, directory walking, weighted random selection, regex
│   ├── fortune.6.in        # UNIX troff manual page
│   └── pathnames.h.in      # Default directory paths (/usr/share/games/fortune)
│
├── strfile/                # Binary index compiler
│   ├── strfile.c           # Single-pass delimiter parser, offset table builder, endian conversion
│   ├── strfile.h           # Binary STRFILE header struct definition and flag macros
│   └── strfile.8           # System administrator manual page
│
├── unstr/                  # Index decompiler
│   └── unstr.c             # Reads .dat table and emits clean human-readable source text
│
└── datfiles/               # Authentic BSD quotation databases
    ├── fortunes            # Standard family-friendly quotes & aphorisms
    ├── fortunes2           # Extended aphorisms
    └── fortunes-o.real     # Offensive/risqué maxims in plain text (the build ROT13s them into fortunes-o)
```

---

## 2. System Architecture & Control Flow

```mermaid
flowchart TD
    subgraph COMPILATION ["1. Index Compilation Phase (strfile)"]
        TXT["Raw Text File (quotes.txt)<br/>Delimited by '%'"] --> STRFILE["strfile Compiler<br/>strfile.c:main()"]
        STRFILE --> SCAN["One fgets() loop<br/>Record each ftell() offset · count quotes<br/>track min/max length"]
        SCAN --> WRITE_DAT["Write Binary Header + Offsets<br/>strfile.c:main() · fwrite_be_offt()<br/>generates quotes.dat"]
    end

    subgraph RUNTIME ["2. Runtime Selection Phase (fortune)"]
        CLI["User Invocation<br/>fortune [-s] [-l] [-o]"] --> PARSE_ARGS["Parse Flags & Weighted Paths<br/>fortune.c:main()"]
        PARSE_ARGS --> SCAN_DIRS["Scan Directory / Read .dat Headers<br/>fortune.c:add_dir() / add_file()"]
        SCAN_DIRS --> PICK_FILE["Pick Database File via Probability<br/>fortune.c:pick_file()"]
        PICK_FILE --> PICK_QUOTE["Generate Uniform Random Index r in [0, N-1]<br/>fortune.c:get_fort()"]
        PICK_QUOTE --> SEEK["Read Seek Offset Table[r]<br/>fseek(txt_fp, Offset, SEEK_SET)"]
        SEEK --> CHECK_FILTER{"Length / Regex Filter Passes?<br/>(-s, -l, -m)"}
        CHECK_FILTER -->|No| PICK_QUOTE
        CHECK_FILTER -->|Yes| CHECK_ROT{"STR_ROTATED Active?<br/>(str_flags & 0x04)"}
        CHECK_ROT -->|Yes| DECODE_ROT["Decode ROT13 on the fly<br/>fortune.c:display()"]
        CHECK_ROT -->|No| PRINT["Print Quote to stdout"]
        DECODE_ROT --> PRINT
    end

    subgraph DECOMPILE ["3. Decompilation Phase (unstr)"]
        DAT["quotes.dat"] --> UNSTR["unstr Decompiler<br/>unstr.c:main()"]
        UNSTR --> EMIT["Emit Clean Text to stdout"]
    end

    WRITE_DAT -.used by.-> RUNTIME
    WRITE_DAT -.used by.-> DECOMPILE
```

---

## 3. High-Performance $O(1)$ Retrieval (`fortune.c:get_fort`)

In `fortune.c` ([`fortune.c:1031-1035`](https://github.com/vattam/BSDGames/tree/master/fortune/fortune/fortune.c#L1031)),
random quotation extraction is completely independent of database size:

1. **Table Offset Seek:**
   To retrieve quotation $i$, `fortune` seeks directly into the `.dat` file:
   ```c
   /* Seek directly to the 64-bit offsets of string i and string i+1 */
   (void) lseek(fp->datfd,
                (off_t) (sizeof fp->tbl + fp->pos * sizeof Seekpts[0]), SEEK_SET);
   read(fp->datfd, Seekpts, sizeof Seekpts);   /* u_int64_t Seekpts[2] */
   BE64TOH(Seekpts[0]);                        /* Convert from big-endian (network) order */
   BE64TOH(Seekpts[1]);
   ```
2. **Text File Seek:**
   With the exact byte position known, `fortune` jumps directly to that byte in the text file:
   ```c
   (void) fseek(fp->inf, (long)Seekpts[0], SEEK_SET);
   /* Read until the delimiter character ('%') or next offset */
   ```

Because both operations are direct seeks, retrieving a quote from a 100-megabyte file containing
one million entries takes **under 1 millisecond**.

---

## 4. Single-Pass Compiler Architecture (`strfile.c`)

In `strfile.c` ([`strfile.c:211-238`](https://github.com/vattam/BSDGames/tree/master/fortune/strfile/strfile.c#L211)),
Ken Arnold avoided loading the entire text file into RAM:

- **One `fgets` loop** (`strfile.c:211-238`) scans the text file sequentially. At each delimiter
  (`%`) it records the exact `ftell()` offset of the next quotation, counts the strings to determine
  $N$, and tracks the lengths of the longest and shortest strings (`str_longlen`, `str_shortlen`).
  With `-o` or `-r` the offsets go into an array of $N+1$ `off_t` pointers to be sorted or shuffled;
  otherwise each is written out at once, after space reserved for the header.
- **After the loop,** it converts the header fields to network byte order with its own `h2nl()`, and
  flushes the header (and, with `-o` or `-r`, the offset table) to disk, each offset as a 64-bit
  big-endian number (`fwrite_be_offt()`).

---

## 5. Regular Expression Query Mode (`fortune.c:find_matches`)

When invoked with `-m pattern` ([`fortune.c:750`](https://github.com/vattam/BSDGames/tree/master/fortune/fortune/fortune.c#L750)):
1. Compiles the pattern using POSIX `regcomp()`, honoring the `-i` (case-insensitive) flag.
2. Iterates across all database files, scanning each quote using the offset table.
3. Prints every matching quotation preceded by its origin file header, functioning as a specialized
   aphorism search engine.
