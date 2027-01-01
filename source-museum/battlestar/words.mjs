// Reads battlestar's vocabulary, wlist[] in words.c, in its original order: each word, and its kind (wordtype).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SRC = fileURLToPath(new URL('../../BSDGames-master/battlestar/words.c', import.meta.url));
export const KINDS = ['VERB', 'OBJECT', 'NOUNS', 'PREPS', 'ADJS', 'CONJ'];
export const KIND_NAMES = ['verb', 'object', 'noun', 'preposition', 'adjective', 'conjunction'];
export const WORDS = [...readFileSync(SRC, 'utf8').matchAll(/\{\s*"([^"]*)",\s*\w+,\s*(\w+)/g)].map((m) => ({ word: m[1], kind: KINDS.indexOf(m[2]) }));

// hash() from parse.c
export const HASHSIZE = 256, HASHMUL = 81;
export function hash(s) {
  let h = 0;
  for (const ch of s) { h += ch.charCodeAt(0); h *= HASHMUL; h &= HASHSIZE - 1; }
  return h;
}
