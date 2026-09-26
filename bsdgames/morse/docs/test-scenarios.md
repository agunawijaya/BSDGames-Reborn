# `morse` — Manual Test Scenarios

---

## Regression Suite

### T-01 — Encode letter

**Setup:** `echo "A" | morse`
**Expected:** ` dit daw`, a blank line (the input's newline), then SK as ` dit dit dit daw dit daw`.

### T-02 — Decode letter

**Setup:** `echo ".-" | morse -d`
**Expected:** `A`

### T-03 — Encode with dots and dashes

**Setup:** `echo "A" | morse -s`
**Expected:** ` .-`, a line holding one space (the input's newline), then SK as ` ...-.-`.

### T-04 — Decode word

**Setup:** `echo "... --- ..." | morse -d`
**Expected:** `SOS`

### T-05 — Unknown token

**Setup:** `echo "-------" | morse -d`
**Expected:** `x`

## Sign-off Template

```
- [ ] T-01 encode letter
- [ ] T-02 decode letter
- [ ] T-03 encode with dots and dashes
- [ ] T-04 decode word
- [ ] T-05 unknown token
Tested by: [name]
Date: YYYY-MM-DD
Build: [commit hash]
```
