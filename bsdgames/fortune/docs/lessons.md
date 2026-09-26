# Lessons from Fortune & Strfile

Pedagogical analysis of systems programming techniques, binary index structures,
portable serialization, and text obfuscation in the BSD C implementation of Fortune.

---

## 1. $O(1)$ Binary Indexing for Variable-Length Text (`fortune.c:1050`, `strfile.c:210`)

### The Technique
Reading a random line from a variable-length text file is an $O(N)$ operation if done sequentially:
to read the 10,000th line, you must parse 9,999 newline characters.

Ken Arnold decoupled the index from the text:
```
Text File (fortunes):       [Variable length strings delimited by '%']
Binary Index (fortunes.dat): [Header] + [Offset 0][Offset 1][Offset 2]...
```
Because every offset in `.dat` is a fixed-width 64-bit integer (8 bytes), seeking to quote $k$ is
a trivial arithmetic multiplication:
$$\text{Offset Address} = \text{sizeof}(\text{STRFILE}) + (k \times 8)$$
The application performs exactly two seeks:
1. `fseek(dat_fp, offset_address, SEEK_SET)` $\rightarrow$ reads 8-byte byte offset $P$.
2. `fseek(txt_fp, P, SEEK_SET)` $\rightarrow$ reads the raw quotation.

### Why It Matters
This pattern—separating fixed-width metadata from variable-width payload—is the foundational
architecture of modern databases (B-Trees, SSTables in RocksDB, and database indices). It turns
an expensive sequential disk scan into two instantaneous constant-time seeks.

---

## 2. Endianness Portability in Binary Formats (`strfile.c:69-82, 266-276, 498-510`, `strfile.h:45`)

### The Technique
Early binary file formats often failed when transferred across different CPU architectures:
- Big-Endian (Motorola 68000, SPARC): Most significant byte stored first.
- Little-Endian (Intel x86, VAX): Least significant byte stored first.

To make `.dat` files portable across all hardware running BSD, the upstream `strfile` enforces **Network Byte Order**
(Big-Endian standard) — 32-bit header fields and 64-bit seek offsets:
- **When writing (`strfile.c`):**
  ```c
  Tbl.str_numstr = h2nl(Num_pts - 1);     /* h2nl(): a hand-rolled htonl() */
  (void) fwrite((char *) &Tbl, sizeof Tbl, 1, outf);
  fwrite_be_offt(*p, outf);               /* each offset: 8 bytes, big-endian */
  ```
- **When reading (`fortune.c`):**
  ```c
  BE32TOH(fp->tbl.str_numstr);
  read(fp->datfd, Seekpts, sizeof Seekpts);
  BE64TOH(Seekpts[0]);
  ```

### Why It Matters
A binary file format that omits explicit endian specifications is broken by design. Using `htonl()`
and `ntohl()` (host-to-network and network-to-host long) guarantees that binary assets can be built
on one machine and deployed onto any architecture worldwide.

---

## 3. The Involutory Symmetry of ROT13 (`fortune.c:280-294`)

### The Technique
To prevent casual viewing of sensitive fortunes without burdening systems with key-management
cryptography, Arnold used ROT13 (Caesar rotation by 13 positions in the 26-letter Latin alphabet).

Because $13 + 13 = 26 \equiv 0 \pmod{26}$, ROT13 is an **involution**:
$$f(f(x)) = x$$
```c
/* Upstream ROT13 transform, fortune.c:280-294: rotates a string in place */
void
rot13(line, len)
	char *line;
	int len;
{
	char	*p, ch;

	if (len == 0)
		len = strlen(line);

	for (p = line; (ch = *p) != 0; ++p)
		if (isupper((unsigned char)ch))
			*p = 'A' + (ch - 'A' + 13) % 26;
		else if (islower((unsigned char)ch))
			*p = 'a' + (ch - 'a' + 13) % 26;
}
```

### Why It Matters
The encoder is literally identical to the decoder! Involutory algorithms eliminate the need for
separate decryption routines, reducing binary footprint while providing an effective social contract
against accidental exposure of spoilers or offensive material.

---

## 4. Mixed Percentage Command-Line Grammar (`fortune.c:320-410`)

### The Technique
Many command-line utilities accept simple flags, but `fortune` features a flexible inline grammar:
```bash
fortune 60% computing 40% literature
```
In `fortune.c`, the argument parser inspects each token:
- If a token ends with `%`, it strips the symbol, parses the preceding integer as a probability weight,
  and attaches that weight to the *subsequent* file path argument.
- If tokens omit percentages, the remaining probability mass is divided proportionally among them.

### Why It Matters
Demonstrates how careful CLI ergonomics can allow users to specify complex probabilistic distributions
intuitively without requiring rigid, convoluted configuration files.
