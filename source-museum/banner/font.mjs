// Reads banner.c's font straight out of the original source: asc_ptr[] (where each character starts) and
// data_table[] (the run-length encoded glyphs). Shared by make-sb3.mjs and the checker.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SRC = fileURLToPath(new URL('../../BSDGames-master/banner/banner.c', import.meta.url));
export const CHARS = [...' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!?.,-\'&'];

function numbers(text, name) {
  const body = text.slice(text.indexOf(`${name}[`)).split('{')[1].split('};')[0];
  return body.replace(/\/\*[\s\S]*?\*\//g, ' ').split(/[,\s]+/).filter(Boolean).map(Number);
}
const source = readFileSync(SRC, 'utf8');
export const ascPtr = numbers(source, 'asc_ptr');
export const dataTable = numbers(source, 'data_table');

// the bytes of one character: from asc_ptr to the repeat byte above 192 that ends it
export function glyphBytes(ch) {
  const start = ascPtr[ch.charCodeAt(0)];
  let pc = start;
  for (;;) {
    const x = dataTable[pc];
    if (x >= 128) { pc++; if (x > 192) break; } else pc += 2;
  }
  return dataTable.slice(start, pc);
}

// banner.c's main loop for one character: a list of printed lines, each a list of [column, length] runs
export function glyphLines(ch) {
  const bytes = glyphBytes(ch), lines = [];
  let runs = [];
  for (let pc = 0; pc < bytes.length;) {
    const x = bytes[pc];
    if (x >= 128) { for (let n = x & 63; n > 0; n--) lines.push(runs); runs = []; pc++; }
    else { runs = [...runs, [x, bytes[pc + 1]]]; pc += 2; }
  }
  return lines;
}
