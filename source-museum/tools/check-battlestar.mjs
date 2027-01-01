// Plays battlestar.sb3 in the real Scratch VM against a JavaScript copy of hash(), install() and lookup() from
// parse.c: after the green flag every bucket must hold the same chain, in the same order, as the C builds; every
// word must be found in its bucket with the same number of comparisons; and a typed word that is not in the
// vocabulary must walk its chain and come back empty.
//   node tools/check-battlestar.mjs battlestar/battlestar.sb3
import { loadSb3 } from './vm.mjs';
import { WORDS, hash, HASHSIZE } from '../battlestar/words.mjs';

const file = process.argv[2] ?? 'battlestar/battlestar.sb3';
const { vm, rt, stage, v, list, words, reply, settle, press, check, finish } = await loadSb3(file);
const setVar = (name, value) => { stage.lookupVariableByNameAndType(name, '').value = value; };
const Nv = (name) => Number(v(name));

// install(): each word goes to the front of its chain, so a chain lists its words newest first
const head = Array(HASHSIZE).fill(0), next = Array(WORDS.length + 1).fill(0);
WORDS.forEach((w, i) => { const h = hash(w.word); next[i + 1] = head[h]; head[h] = i + 1; });
function lookup(s) {
  const h = hash(s.toLowerCase());
  let compares = 0;
  for (let w = head[h]; w; w = next[w]) { compares++; if (WORDS[w - 1].word === s.toLowerCase()) return { h, found: w, compares }; }
  return { h, found: 0, compares };
}
const lookUp = (word) => { setVar('word', word); rt.startHats('event_whenbroadcastreceived', { BROADCAST_OPTION: 'look up' }); settle(); };

check(rt.targets.filter((t) => t.isOriginal).length === 3, `${file} loads: Stage, Parser, Screen`);
vm.greenFlag(); settle(8000);
check(list('head').join() === head.join() && list('next').join() === next.slice(1).join() && Nv('dupes') === 0,
  `install() builds the same 256 chains as the C, newest word first, with no word defined twice (${Nv('used')} buckets used, longest chain ${Nv('longest')})`);

let bad = 0, most = 0;
for (const w of WORDS) {
  lookUp(w.word);
  const want = lookup(w.word);
  most = Math.max(most, want.compares);
  if (Nv('h') !== want.h || Nv('found') !== want.found || Nv('compares') !== want.compares) bad++;
}
check(bad === 0, `all ${WORDS.length} words are found in the right bucket with the same number of comparisons (never more than ${most}, against up to ${WORDS.length} for a plain list)`);

lookUp('knife');
check(Nv('h') === 125 && words('steps').length === 5 && words('steps')[0].startsWith('k  +107'), `knife: k is 107, ... bucket ${Nv('h')}, in ${words('steps').length} steps`);
const odd = ['xyzzy', 'plugh', 'Sword', 'FIGHT'];
let oddBad = 0;
for (const t of odd) { lookUp(t); const want = lookup(t); if (Nv('h') !== want.h || Nv('found') !== want.found || Nv('compares') !== want.compares) oddBad++; }
check(oddBad === 0, `typed words are lower-cased as getcom() does, and unknown ones walk their chain and find nothing: ${odd.join(', ')}`);
press(' '); await reply('shield'); settle();
check(v('word') === 'shield' && Nv('found') === lookup('shield').found, 'space asks for a word, and the answer is looked up');
finish();
