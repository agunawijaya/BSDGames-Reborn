// build-manifest — scans the repository and writes arcade-hall/data/games.json.
//
// Nothing about a game is typed in by hand here. Every field comes from a
// file that already exists for another reason:
//
//   docs/catalog.md                 names, categories, one-line descriptions, multiplayer markers
//   docs/progress.md                canonical status, owner, complexity, every port row (status, owner, live URL)
//   bsdgames/<game>/README.md       original authors and first-release year (header line), tagline
//   bsdgames/<game>/docs/about.md   authors / year fallback when the README header has none
//   bsdgames/<game>/docs/decisions  game-level skip ADRs (dm-001 → NOT PLANNED, confirmed)
//   bsdgames/<game>/media/*.txt     raw text captures of the original binary
//   bsdgames/<game>/ports/<port>/   entry point, build system, tech, screenshots, README title
//   arcade-hall/docs/port-triage.md triage outcome + the one-line reason shown in the hall
//   docs/heritage.md, docs/timeline.md   the heritage corner
//
// Output is deterministic (no timestamps) so a stale games.json shows up as
// a diff, and tests/manifest.test.mjs can regenerate and compare.
//
// Usage:  node scripts/build-manifest.mjs [--check]
//   --check  exit 1 if data/games.json differs from a fresh scan (CI use)

import { readFileSync, writeFileSync, readdirSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, resolve, dirname, relative, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const HALL = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const REPO = resolve(HALL, '..');
export const MANIFEST_PATH = join(HALL, 'data', 'games.json');

const RASTER = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif']);
const STATUS = {
  '🔴': { key: 'unclaimed', label: 'Unclaimed' },
  '🟡': { key: 'claimed', label: 'Claimed' },
  '🟠': { key: 'in-progress', label: 'In Progress' },
  '🟢': { key: 'released', label: 'Released' },
  '✨': { key: 'complete', label: 'Complete' },
};
const RELEASED = new Set(['released', 'complete']);
const NOT_HERO = /title|setup|help|how-to-play|settings|controls|no-webgl|no-gpu|cpu|lite|mobile|phone|contrast|colou?rblind|override|hints|coach|terminal|classic|text-mode|compare|gif$/i;

// ───────────────────────────── small helpers ─────────────────────────────

const read = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const readIf = (p) => (existsSync(p) ? read(p) : null);
const posix = (p) => p.replaceAll('\\', '/');
const rel = (p) => posix(relative(REPO, p));
const isDir = (p) => existsSync(p) && statSync(p).isDirectory();
const listDirs = (p) => (isDir(p) ? readdirSync(p).filter((n) => isDir(join(p, n))).sort() : []);
const listFiles = (p) => (isDir(p) ? readdirSync(p).filter((n) => !isDir(join(p, n))).sort() : []);

/** Split a markdown table row into cells, honouring escaped pipes. */
function cells(line) {
  const parts = [];
  let cur = '';
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '\\' && line[i + 1] === '|') { cur += '|'; i++; continue; }
    if (c === '|') { parts.push(cur); cur = ''; continue; }
    cur += c;
  }
  parts.push(cur);
  return parts.slice(1, -1).map((s) => s.trim());
}
const isRow = (l) => /^\s*\|/.test(l) && !/^\s*\|[\s:|-]+\|\s*$/.test(l);

/** Markdown → plain text (enough for one-liners and names). */
export function plain(md) {
  return String(md ?? '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1$2')
    .replace(/<br\s*\/?>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const slugify = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ───────────────────────────── catalog.md ─────────────────────────────

export function parseCatalog(md) {
  const lines = md.split('\n');
  const games = [];
  const categories = [];
  let current = null;
  // Short names come from the Summary table, in section order.
  const summary = [];
  let inSummary = false;
  for (const line of lines) {
    const h = line.match(/^## (.+)$/);
    if (h) {
      const title = h[1].trim();
      inSummary = /^Summary$/i.test(title);
      if (/Summary|Multiplayer|Highlights|Package Overview/i.test(title)) { current = null; continue; }
      const name = title.replace(/\s*\(.*\)\s*$/, '').trim();
      current = { name, heading: title, programs: [] };
      categories.push(current);
      continue;
    }
    if (inSummary && isRow(line)) {
      const c = cells(line);
      if (c[0] && !/^Category$/i.test(c[0]) && !/Total/i.test(c[0])) summary.push({ name: plain(c[0]), count: Number(plain(c[1])) });
      continue;
    }
    if (current && isRow(line)) {
      const c = cells(line);
      const m = c[0].match(/^\*\*([a-z]+)\*\*\s*(.*)$/);
      if (!m) continue;
      const name = m[1];
      const marks = m[2];
      const multiplayer = marks.includes('🌐') ? 'network' : marks.includes('👥') ? 'hot-seat' : 'single';
      current.programs.push(name);
      games.push({ name, category: current.name, descriptionMd: c[1], description: plain(c[1]), multiplayer });
    }
  }
  categories.forEach((cat, i) => {
    cat.shortName = summary[i]?.name ?? cat.name;
    cat.expected = summary[i]?.count ?? null;
    cat.id = slugify(cat.shortName);
  });
  return { games, categories };
}

// ───────────────────────────── progress.md ─────────────────────────────

export function parseProgress(md) {
  const lines = md.split('\n');
  const games = new Map();
  const ports = [];
  let section = null;
  let headers = null;
  let summaryReleased = null;
  for (const line of lines) {
    const h = line.match(/^##+ (.+)$/);
    if (h) { section = h[1].trim(); headers = null; continue; }
    if (!isRow(line)) { if (!/^\s*\|/.test(line)) headers = headers && line.trim() === '' ? headers : headers; continue; }
    const c = cells(line);
    if (!headers) { headers = c.map((x) => plain(x).toLowerCase()); continue; }
    const col = (name) => c[headers.indexOf(name)] ?? '';
    if (/^Summary$/i.test(section)) {
      if (/Released/.test(c[0])) {
        const names = [...c.join(' ').matchAll(/`([a-z]+)`/g)].map((m) => m[1]);
        summaryReleased = { count: Number(plain(c[1]).match(/\d+/)?.[0] ?? NaN), names };
      }
      continue;
    }
    if (/^Port Tracking/i.test(section)) {
      const status = statusOf(col('status'));
      ports.push({
        game: plain(col('game')),
        slug: plain(col('port')),
        status,
        owner: plain(col('owner')) || null,
        liveUrl: urlOf(col('live url')),
        notes: col('notes'),
        releasedOn: col('notes').match(/Released (\d{4}-\d{2}-\d{2})/)?.[1] ?? null,
      });
      continue;
    }
    // Per-category game tables (first column header varies: Game / Utility / Toy / Program).
    const first = plain(c[0]);
    if (/^[a-z]+$/.test(first) && headers.includes('status')) {
      games.set(first, {
        section,
        status: statusOf(col('status')),
        owner: plain(col('owner')) || null,
        complexity: plain(col('complexity')) || null,
        notes: plain(col('notes')),
      });
    }
  }
  return { games, ports, summaryReleased };
}

function statusOf(cell) {
  for (const [emoji, s] of Object.entries(STATUS)) if (cell.includes(emoji)) return { emoji, ...s };
  return { emoji: '', key: 'unknown', label: plain(cell) || 'Unknown' };
}
function urlOf(cell) {
  const m = String(cell ?? '').match(/https?:\/\/[^\s)>*]+/);
  return m ? m[0] : null;
}

// ───────────────────────────── triage ─────────────────────────────

export function parseTriage(md) {
  const start = md.indexOf('<!-- triage-table:start');
  const end = md.indexOf('<!-- triage-table:end');
  if (start < 0 || end < 0) throw new Error('port-triage.md: triage table markers not found');
  const rows = md.slice(start, end).split('\n').filter(isRow);
  const headers = cells(rows.shift()).map((h) => plain(h).toLowerCase());
  const at = (c, name) => c[headers.indexOf(name)] ?? '';
  const out = new Map();
  for (const r of rows) {
    const c = cells(r);
    const name = plain(at(c, 'program'));
    const raw = plain(at(c, 'outcome'));
    const proposed = /\(proposed\)/i.test(raw);
    const outcome = raw.replace(/\(.*?\)/g, '').trim().toUpperCase();
    out.set(name, {
      outcome,
      proposed,
      reason: plain(at(c, 'hall reason')),
      category: plain(at(c, 'category')),
      criteria: { browser: plain(at(c, 'b')), visual: plain(at(c, 'v')), unix: plain(at(c, 'u')), overlap: plain(at(c, 'o')), history: plain(at(c, 'h')) },
    });
  }
  return out;
}

// ───────────────────────────── credits (authors / year) ─────────────────────────────

const AUTHOR_KEY = /^(?:original\s+)?(?:bsd\s+)?(?:authors?|author\(s\)|creator)(?:\s*\([^)]*\))?$/i;
const YEAR_KEY = /^(?:first released|original release|release year|first release|first bsd release|first shipped|release date|release era|released)$/i;
const INSTITUTION = /\b(?:University|UC|Berkeley|Regents|NetBSD|Public|Unknown|Laborator|College|Corp|AT&T|Bell|Labs|Department|Dept|Institute|School|staff|programmers|Project|CSRG)\b/;

/**
 * "**Key:** value" pairs from markdown metadata: bold-key lines and bullets
 * (with wrapped continuation lines), "·"-separated header lines, and
 * two-column tables whose first cell is bold.
 */
export function metaPairs(md, { readmeHeader = false } = {}) {
  let lines = String(md ?? '').split('\n');
  if (readmeHeader) {
    // Before the first "## " heading, plus an "## At a Glance" section.
    const region = [];
    let seenH2 = false, glance = false;
    for (const l of lines) {
      if (/^## /.test(l)) { seenH2 = true; glance = /at a glance/i.test(l); continue; }
      if (!seenH2 || glance) region.push(l);
    }
    lines = region;
  }
  const joined = [];
  for (const l of lines) {
    const prev = joined[joined.length - 1];
    if (prev != null && /^\s{2,}\S/.test(l) && !/^\s+[-*]\s/.test(l) && /^\s*(?:[-*]\s|\*\*)/.test(prev)) joined[joined.length - 1] += ' ' + l.trim();
    else joined.push(l);
  }
  const pairs = [];
  joined.forEach((line, i) => {
    if (/^\s*\|/.test(line)) {
      const c = cells(line);
      const k = c[0]?.match(/^\*\*([^*]+)\*\*$/);
      if (k && c.length >= 2) pairs.push({ key: k[1].replace(/:$/, '').trim(), value: c[1], line: i });
      return;
    }
    for (const piece of line.split(/(?:^|\s)·\s/)) {
      const m = piece.match(/^\s*(?:[-*]\s+)?\*\*([^*]+?)\*\*\s*(:?)\s*(.*)$/);
      if (!m || !(m[1].trim().endsWith(':') || m[2] === ':')) continue;
      let value = m[3].trim();
      if (!value) {
        // "- **Author(s):**" followed by nested bullets.
        const subs = [];
        for (let k = i + 1; k < joined.length && /^\s+[-*]\s/.test(joined[k]); k++) subs.push(joined[k].replace(/^\s+[-*]\s/, '').trim());
        value = subs.join('; ');
      }
      pairs.push({ key: m[1].replace(/:$/, '').trim(), value, line: i });
    }
  });
  return pairs;
}

const firstYear = (s) => {
  const m = String(s ?? '').replace(/\x60[^\x60]*\x60/g, '').match(/\b(19[5-9]\d|20[0-2]\d)\b/);
  return m ? Number(m[1]) : null;
};

/** Person names out of a credit line; institutions and non-author roles dropped. */
export function namesFrom(text) {
  const t = plain(text).replace(/\s(?:---|##).*$/, '');
  const names = [];
  for (let seg of t.split(';')) {
    if (/man(?:ual)? page|lineage|tracing back/i.test(seg)) continue;
    seg = seg.replace(/\([^)]*\)/g, ' ').replace(/\s+—\s+.*$/, '').replace(/[\x60"*]/g, '');
    // Cut at the first sentence end (not after an initial like "F.") or a trailing clause.
    seg = seg.split(/(?<![A-Z])\.\s|,\s*(?:[Ll]ater|[Tt]hen|[Bb]ased on|[Dd]erived|[Ww]ho|a |an )/)[0];
    if (/man(?:ual)? page|maintenance|maintainer|lineage|tracing back|licensed/i.test(seg)) continue;
    if (/\bby\s+[A-Z]/.test(seg)) seg = seg.slice(seg.search(/\bby\s+[A-Z]/) + 3);
    for (let n of seg.split(/,|\band\b|&|\+/)) {
      n = n.replace(/^\s*(?:the|by)\s+/i, '').replace(/\s+/g, ' ').replace(/\.$/, '').trim();
      if (!n || INSTITUTION.test(n)) continue;
      if (!/^[A-Z][\w.'-]*(?:\s+(?:[A-Z][\w.'-]*|de|van|von))*\s+[A-Z][\w'-]+$/.test(n)) continue;
      if (!names.includes(n)) names.push(n);
    }
  }
  return names;
}

export function extractCredits(game, readme, about) {
  const r = { authors: [], authorsText: null, year: null, yearText: null, sources: {} };
  const README = 'bsdgames/' + game + '/README.md';
  const ABOUT = 'bsdgames/' + game + '/docs/about.md';
  const setAuthors = (v, src) => { if (!r.authorsText && plain(v)) { r.authorsText = plain(v).replace(/\s(?:---|##).*$/, ''); r.sources.authors = src; } };
  const setYear = (v, src) => { const y = firstYear(v); if (!r.year && y) { r.year = y; r.yearText = plain(v).replace(/\.$/, '').slice(0, 120); r.sources.year = src; } };

  const rp = metaPairs(readme, { readmeHeader: true });
  const ap = metaPairs(about);
  // Rank author keys: a BSD-specific credit beats a generic one, which beats "creator" (often the
  // designer of the tabletop game the program implements, e.g. mille's Edmond Dujardin).
  const rank = (k) => (/bsd/i.test(k) ? 0 : /creator/i.test(k) ? 2 : 1);
  for (const [pairs, src] of [[rp, README], [ap, ABOUT]]) {
    const authorPairs = pairs.filter((p) => AUTHOR_KEY.test(p.key)).sort((a, b) => rank(a.key) - rank(b.key));
    if (authorPairs[0]) setAuthors(authorPairs[0].value, src);
    for (const p of pairs) if (YEAR_KEY.test(p.key)) { setYear(p.value, src); if (r.year) break; }
  }
  // Keys that carry the year themselves: "Author (1986)", "Original Creator (1975–1976)".
  if (!r.year) for (const p of [...rp, ...ap]) if (AUTHOR_KEY.test(p.key) && firstYear(p.key)) { setYear(p.key.match(/\(([^)]*)\)/)?.[1] ?? p.key, ABOUT); break; }

  // Prose fallback: "written in **1979** by **Ken Arnold**", "authored in **1980** by **A** and **B**".
  const prose = String(about ?? '').replace(/\n(?!\n)/g, ' ');
  if (!r.authorsText) {
    const all = [...prose.matchAll(/(?:written|authored|developed|created)\s+in\s+\*\*(\d{4})\*\*\s+by\s+((?:\*\*[^*]+\*\*(?:,\s*|\s+and\s+)?)+)/gi)];
    const m = all.find((x) => /BSD|Unix|Berkeley/.test(prose.slice(Math.max(0, x.index - 90), x.index))) ?? all[0];
    const w = prose.match(/\b([A-Z][a-z]+ [A-Z][a-z]+) wrote it at Berkeley in (\d{4})/);
    if (m) { setAuthors(m[2], ABOUT); setYear(m[1], ABOUT); }
    else if (w) { setAuthors(w[1], ABOUT); setYear(w[2], ABOUT); }
  }
  // Last resorts for the year: inside the author credit, then "BSD Integration".
  if (!r.year && r.authorsText) setYear(r.authorsText, r.sources.authors);
  if (!r.year) for (const p of ap) if (/bsd integration/i.test(p.key)) { setYear(p.value, ABOUT); break; }

  if (r.authorsText) r.authors = namesFrom(r.authorsText);
  // A short credit for plaques: the people, or the institution when no person is credited.
  r.creditLine = r.authors.length
    ? (r.authors.length > 3 ? r.authors.slice(0, 3).join(', ') + ' et al.' : r.authors.join(r.authors.length === 2 ? ' & ' : ', '))
    : r.authorsText ? r.authorsText.replace(/\s*\([^)]*\d[^)]*\)/g, '').split(/;|\.\s|,\s*\d{4}|\s—\s/)[0].replace(/^The /, '').replace(/\.$/, '').trim() : null;
  return r;
}

// ───────────────────────────── ports ─────────────────────────────

/** A human title for a port: README H1 italic, else the <title> minus game/slug noise. */
export function portTitle(game, slug, readme, html) {
  const h1 = (readme ?? '').split('\n').find((l) => /^# /.test(l)) ?? '';
  const it = h1.match(/(?:^|[^*])\*([^*]+)\*(?!\*)/);
  if (it) return it[1].trim();
  const t = (html ?? '').match(/<title>([^<]*)<\/title>/i)?.[1] ?? '';
  const norm = (s) => s.toLowerCase().replace(/[\s_-]+/g, ' ').trim();
  const drop = new Set([norm(game), norm(slug), 'poc', 'mockup', 'animation mockup', 'port']);
  const parts = t
    .split(/\s+[—–·]\s+|:\s+/)
    .map((s) => s.trim())
    .filter((s) => s && !drop.has(norm(s)) && !/^bsd\s+\w+\(\d\)$/i.test(s));
  return parts.length ? parts.join(' — ') : null;
}

function scanText(dir, exts, limitBytes = 4_000_000) {
  // Concatenate runtime sources (not tests, not vendor, not node_modules) for tech sniffing.
  let out = '';
  const skip = new Set(['node_modules', 'tests', 'test-results', 'dist', 'docs', 'scripts', 'vendor', 'media', 'references', 'debug-screenshots', 'poc']);
  const walk = (d) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (isDir(p)) { if (!skip.has(n)) walk(p); continue; }
      if (exts.includes(extname(n)) && out.length < limitBytes) out += read(p) + '\n';
    }
  };
  walk(dir);
  return out;
}

export function scanPort(game, slug) {
  const dir = join(REPO, 'bsdgames', game, 'ports', slug);
  const pkg = existsSync(join(dir, 'package.json')) ? JSON.parse(read(join(dir, 'package.json'))) : null;
  const readme = readIf(join(dir, 'README.md'));
  const html = readIf(join(dir, 'index.html'));
  const deps = { ...(pkg?.dependencies ?? {}), ...(pkg?.devDependencies ?? {}) };
  const runtimeDeps = pkg?.dependencies ?? {};
  const viteConfig = listFiles(dir).find((f) => /^vite\.config\.(t|j|mj)s$/.test(f)) ?? null;
  const entryModule = html?.match(/<script[^>]+type=["']module["'][^>]+src=["']([^"']+)["']/i)?.[1] ?? null;
  const needsBuild = Boolean(viteConfig && /\.(tsx?|jsx)$/.test(entryModule ?? ''));
  const src = scanText(dir, ['.js', '.mjs', '.ts', '.tsx', '.jsx', '.html']);
  const decisions = listFiles(join(dir, 'docs', 'decisions'));
  const zeroRaster = decisions.some((f) => /zero-raster/i.test(f)) || existsSync(join(dir, 'scripts', 'check-no-raster.mjs'));
  const importmapThree = /"three"\s*:\s*"\.\/?src\/vendor\/three/.test(html ?? '');

  const tech = [];
  if (existsSync(join(dir, 'tsconfig.json'))) tech.push('TypeScript');
  if (runtimeDeps.react) tech.push('React');
  if (runtimeDeps['@react-three/fiber']) tech.push('React Three Fiber');
  if (runtimeDeps.three || importmapThree) tech.push(importmapThree ? 'Three.js (vendored)' : 'Three.js');
  const webgl2 = /getContext\(\s*['"]webgl2['"]/.test(src);
  if (webgl2 && !runtimeDeps.three && !importmapThree) tech.push('raw WebGL2');
  if (/getContext\(\s*['"]2d['"]/.test(src)) tech.push('Canvas 2D');
  if (/<svg[\s>]/.test(src) && !runtimeDeps.three && !importmapThree) tech.push('SVG');
  if (/(?:new\s+(?:window\.)?(?:AudioContext|webkitAudioContext)|\bAudioContext\b)/.test(src)) tech.push('Web Audio');
  if (!needsBuild && !runtimeDeps.react) tech.push('vanilla JS');
  tech.push(needsBuild ? 'Vite build' : 'zero build');
  if (zeroRaster) tech.push('zero raster');

  const webgl = Boolean(runtimeDeps.three || importmapThree || webgl2 || /getContext\(\s*['"]webgl['"]/.test(src));
  const media = listFiles(join(dir, 'media')).filter((f) => RASTER.has(extname(f).toLowerCase()));
  const readmeStatus = readme?.match(/\*\*Status:?\*\*:?\s*([^\n]+)/i)?.[1] ?? readme?.match(/\|\s*\*\*Status\*\*\s*\|\s*([^|]+)\|/)?.[1] ?? readme?.match(/badge\/status-([a-z-]+)-/i)?.[1] ?? null;
  const readmeLive = readme?.match(/\*\*Live URL:?\*\*:?\s*([^\n]+)/i)?.[1] ?? readme?.match(/\|\s*\*\*Live URL\*\*\s*\|\s*([^|]+)\|/)?.[1] ?? null;

  return {
    slug,
    title: portTitle(game, slug, readme, html),
    style: slug.replace(/-(remastered|svelte|phaser|rust|alice)$/, ''),
    path: rel(dir) + '/',
    entry: html ? rel(join(dir, 'index.html')) : null,
    entryExists: Boolean(html),
    readme: readme ? rel(join(dir, 'README.md')) : null,
    needsBuild,
    buildTool: needsBuild ? 'vite' : null,
    tech,
    techSummary: tech.join(' · '),
    webgl,
    zeroRaster,
    screenshots: media.map((f) => rel(join(dir, 'media', f))),
    // The attract-mode lead image: the first screenshot that shows play, not a menu, help, or a fallback mode.
    hero: (media.find((f) => !NOT_HERO.test(f)) ?? media[0]) ? rel(join(dir, 'media', media.find((f) => !NOT_HERO.test(f)) ?? media[0])) : null,
    readmeStatus: readmeStatus ? plain(readmeStatus).slice(0, 80) : null,
    readmeLiveUrl: urlOf(readmeLive),
    license: pkg?.license ?? null,
  };
}

// ───────────────────────────── heritage ─────────────────────────────

export function parseHeritage(heritageMd, timelineMd) {
  const sections = [];
  const re = /^### \d+\.\s+(.+)\n+([\s\S]*?)(?=\n### |\n---|\n## |(?![\s\S]))/gm;
  for (const m of heritageMd.matchAll(re)) {
    const paras = m[2].split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
    const first = paras.find((p) => !p.startsWith('```') && !p.startsWith('>') && !p.startsWith('-')) ?? '';
    let text = plain(first);
    // "…genres we still play today:" → follow with the list's lead phrases.
    if (text.endsWith(':')) {
      const next = paras[paras.indexOf(first) + 1] ?? '';
      let items = [];
      if (next.startsWith('```')) items = next.split('\n').filter((l) => !l.startsWith('```')).map((l) => l.trim()).filter(Boolean);
      else {
        for (const l of next.split('\n')) {
          if (/^\s*-\s/.test(l)) items.push(l.replace(/^\s*-\s*/, ''));
          else if (items.length) items[items.length - 1] += ' ' + l.trim();
        }
        items = items.map((i) => plain(i).split(/\.\s/)[0].replace(/\.$/, ''));
      }
      items = items.slice(0, 4);
      if (items.length) text = text.slice(0, -1) + ': ' + items.join('; ') + '.';
    }
    sections.push({ title: plain(m[1]), text });
  }
  const events = [];
  const tl = timelineMd.match(/```mermaid\s*\ntimeline([\s\S]*?)```/);
  if (tl) {
    for (const line of tl[1].split('\n')) {
      const m = line.match(/^\s*(\d{4}\+?)\s*:\s*(.+)$/);
      if (!m) continue;
      const [label, ...rest] = m[2].split(/<br\/?>/);
      events.push({ year: Number(m[1].replace('+', '')), yearText: m[1], label: plain(label), detail: plain(rest.join(' · ')) });
    }
  }
  const lede = heritageMd.match(/## What Is BSDGames\?\n+([\s\S]*?)\n\n/)?.[1];
  return { lede: plain(lede ?? ''), sections, events, sources: ['docs/heritage.md', 'docs/timeline.md'] };
}

// ───────────────────────────── assemble ─────────────────────────────

export function buildManifest() {
  const diagnostics = [];
  const diag = (level, code, message, extra = {}) => diagnostics.push({ level, code, message, ...extra });

  const catalog = parseCatalog(read(join(REPO, 'docs', 'catalog.md')));
  const progress = parseProgress(read(join(REPO, 'docs', 'progress.md')));
  const triage = parseTriage(read(join(HALL, 'docs', 'port-triage.md')));
  const heritage = parseHeritage(read(join(REPO, 'docs', 'heritage.md')), read(join(REPO, 'docs', 'timeline.md')));

  const folders = listDirs(join(REPO, 'bsdgames'));
  for (const f of folders) if (!catalog.games.some((g) => g.name === f)) diag('error', 'folder-not-in-catalog', `bsdgames/${f}/ has no row in docs/catalog.md`, { game: f });

  const games = [];
  const seenPorts = new Set();
  for (const cg of catalog.games) {
    const name = cg.name;
    const gdir = join(REPO, 'bsdgames', name);
    if (!isDir(gdir)) { diag('error', 'catalog-without-folder', `docs/catalog.md lists ${name} but bsdgames/${name}/ does not exist`, { game: name }); continue; }
    const readme = readIf(join(gdir, 'README.md'));
    const about = readIf(join(gdir, 'docs', 'about.md'));
    const credits = extractCredits(name, readme, about);
    if (!credits.authorsText) diag('warn', 'credits-authors', `no parseable original authors in bsdgames/${name}/README.md or docs/about.md`, { game: name });
    if (!credits.year) diag('warn', 'credits-year', `no parseable first-release year in bsdgames/${name}/README.md or docs/about.md`, { game: name });

    const pg = progress.games.get(name);
    if (!pg) diag('error', 'progress-missing-game', `docs/progress.md has no status row for ${name}`, { game: name });

    // Ports: union of folders on disk and rows in progress.md.
    const rows = progress.ports.filter((p) => p.game === name);
    const onDisk = listDirs(join(gdir, 'ports'));
    const slugs = [...new Set([...onDisk, ...rows.map((r) => r.slug)])].sort();
    const ports = [];
    for (const slug of slugs) {
      const row = rows.find((r) => r.slug === slug) ?? null;
      const exists = onDisk.includes(slug);
      if (!exists) {
        if (row && RELEASED.has(row.status.key)) diag('error', 'released-port-missing', `progress.md lists ${name}/${slug} as ${row.status.label} but bsdgames/${name}/ports/${slug}/ does not exist`, { game: name, port: slug });
        else diag('info', 'port-reserved', `progress.md reserves ${name}/${slug} (${row?.status.label ?? '?'}) — no folder yet`, { game: name, port: slug });
        continue;
      }
      seenPorts.add(`${name}/${slug}`);
      const scan = scanPort(name, slug);
      if (!row) diag('warn', 'port-not-in-progress', `bsdgames/${name}/ports/${slug}/ exists but docs/progress.md has no Port Tracking row`, { game: name, port: slug });
      const status = row?.status ?? { emoji: '', key: 'unlisted', label: 'Not in progress.md' };
      const released = RELEASED.has(status.key);
      if (released && !scan.entryExists) diag('error', 'released-entry-missing', `${name}/${slug} is ${status.label} in progress.md but has no index.html entry point`, { game: name, port: slug });
      if (released && scan.screenshots.length === 0) diag('warn', 'released-without-media', `${name}/${slug} is Released but its media/ has no screenshots (AGENTS.md §6.6 baseline)`, { game: name, port: slug });
      if (scan.readmeStatus && released && /in.?progress|🟠/i.test(scan.readmeStatus)) diag('warn', 'readme-status-mismatch', `${name}/${slug}: README says "${scan.readmeStatus}" but progress.md says ${status.label}`, { game: name, port: slug });
      if (scan.readmeStatus && !released && /released|🟢/i.test(scan.readmeStatus)) diag('warn', 'readme-status-mismatch', `${name}/${slug}: README says "${scan.readmeStatus}" but progress.md says ${status.label}`, { game: name, port: slug });
      const { readmeStatus, readmeLiveUrl, ...rest } = scan;
      ports.push({
        ...rest,
        status,
        released,
        owner: row?.owner ?? null,
        releasedOn: row?.releasedOn ?? null,
        liveUrl: row?.liveUrl ?? readmeLiveUrl ?? null,
        readmeStatus,
      });
    }
    const releasedPorts = ports.filter((p) => p.released && p.entryExists);
    const defaultPort = [...releasedPorts].sort((a, b) => (b.releasedOn ?? '').localeCompare(a.releasedOn ?? '') || a.slug.localeCompare(b.slug))[0]?.slug ?? null;

    // Game-level skip ADRs (confirmed NOT PLANNED).
    const decisions = listFiles(join(gdir, 'docs', 'decisions')).filter((f) => f !== 'README.md');
    const skipAdr = decisions.find((f) => /skip/i.test(f) && /\*\*Accepted\*\*|Status:\*\*\s*Accepted|^Accepted/im.test(read(join(gdir, 'docs', 'decisions', f))));

    const t = triage.get(name);
    if (!t) diag('error', 'triage-missing', `arcade-hall/docs/port-triage.md has no row for ${name}`, { game: name });

    let state = 'coming-soon';
    if (releasedPorts.length) state = 'playable';
    else if (skipAdr || t?.outcome === 'NOT PLANNED') state = 'not-planned';

    if (t) {
      if (t.outcome === 'PORTED' && !releasedPorts.length) diag('warn', 'triage-stale', `port-triage.md says ${name} is PORTED but no released port with an entry point was found`, { game: name });
      if (t.outcome !== 'PORTED' && releasedPorts.length) diag('warn', 'triage-stale', `port-triage.md says ${name} is ${t.outcome} but a released port exists — the hall shows it as playable`, { game: name });
    }

    const notPlanned = state === 'not-planned'
      ? {
          confirmed: Boolean(skipAdr) || (t && !t.proposed),
          reason: t?.reason ?? null,
          link: skipAdr ? `bsdgames/${name}/docs/decisions/${skipAdr}` : 'arcade-hall/docs/port-triage.md',
          linkLabel: skipAdr ? `ADR ${basename(skipAdr, '.md').replace(/-.*$/, '')}-${basename(skipAdr, '.md').split('-')[1]}` : 'Port triage',
        }
      : null;
    const bundle = state === 'coming-soon' && t?.outcome === 'BUNDLE' ? { name: 'Terminal Toybox', proposed: t.proposed, reason: t.reason } : null;

    // Original-binary text captures (the hall renders these as text, never as images).
    const mediaDir = join(gdir, 'media');
    const captures = listFiles(mediaDir)
      .filter((f) => f.endsWith('.txt'))
      .map((f) => ({ txt: rel(join(mediaDir, f)), png: existsSync(join(mediaDir, f.replace(/\.txt$/, '.png'))) ? rel(join(mediaDir, f.replace(/\.txt$/, '.png'))) : null }));

    const tagline = plain(readme?.match(/^>\s*(.+(?:\n>\s*.+)*)/m)?.[1]?.replace(/\n>\s*/g, ' ') ?? '');
    const docFile = (f) => (existsSync(join(gdir, 'docs', f)) ? `bsdgames/${name}/docs/${f}` : null);

    const cat = catalog.categories.find((c) => c.name === cg.category);
    games.push({
      name,
      category: cat.shortName,
      categoryId: cat.id,
      description: cg.description,
      tagline: tagline && !/^brochure/i.test(tagline) ? tagline : null,
      year: credits.year,
      yearText: credits.yearText,
      authors: credits.authors,
      authorsText: credits.authorsText,
      creditLine: credits.creditLine,
      creditSources: credits.sources,
      multiplayer: cg.multiplayer,
      canonical: pg ? { status: pg.status, owner: pg.owner, complexity: pg.complexity, notes: pg.notes } : null,
      complexity: pg?.complexity ?? null,
      owner: pg?.owner ?? null,
      state,
      triage: t ? { outcome: t.outcome, proposed: t.proposed, reason: t.reason, criteria: t.criteria } : null,
      notPlanned,
      bundle,
      docs: { readme: readme ? `bsdgames/${name}/README.md` : null, about: docFile('about.md'), howToPlay: docFile('how-to-play.md') },
      // the source museum's exhibit for this program, if it has one
      museum: existsSync(join(REPO, 'source-museum', name, 'index.html')) ? `source-museum/${name}/index.html` : null,
      captures,
      ports,
      defaultPort,
      upstream: `https://github.com/vattam/BSDGames/tree/master/${name}`,
    });
  }

  // Any port folder on disk the loop above did not reach is a manifest bug.
  for (const g of folders) for (const p of listDirs(join(REPO, 'bsdgames', g, 'ports'))) {
    if (!seenPorts.has(`${g}/${p}`)) diag('error', 'port-folder-missed', `bsdgames/${g}/ports/${p}/ is not in the manifest`, { game: g, port: p });
  }

  // progress.md internal consistency: summary "Released" list vs table rows.
  if (progress.summaryReleased) {
    const tableReleased = [...progress.games].filter(([, v]) => RELEASED.has(v.status.key)).map(([k]) => k).sort();
    const summary = [...progress.summaryReleased.names].sort();
    const onlyTable = tableReleased.filter((n) => !summary.includes(n));
    const onlySummary = summary.filter((n) => !tableReleased.includes(n));
    if (onlyTable.length || onlySummary.length || progress.summaryReleased.count !== tableReleased.length) {
      diag('warn', 'progress-summary-mismatch', `progress.md Summary lists ${progress.summaryReleased.count} released (${summary.join(', ')}); the game tables mark ${tableReleased.length} 🟢 (${tableReleased.join(', ')}).` + (onlySummary.length ? ` Only in Summary: ${onlySummary.join(', ')}.` : '') + (onlyTable.length ? ` Only in tables: ${onlyTable.join(', ')}.` : ''));
    }
  }
  for (const g of games) {
    if (g.state === 'playable' && g.canonical && !RELEASED.has(g.canonical.status.key)) {
      diag('info', 'game-status-lags-port', `${g.name}: a port is Released but the game row in progress.md is ${g.canonical.status.label} (allowed by AGENTS.md §6.6 while canonical docs are incomplete)`, { game: g.name });
    }
  }
  for (const c of catalog.categories) if (c.expected != null && c.expected !== c.programs.length) diag('warn', 'catalog-count', `catalog.md Summary says ${c.shortName} has ${c.expected} programs; its table lists ${c.programs.length}`);

  const count = (s) => games.filter((g) => g.state === s).length;
  const allPorts = games.flatMap((g) => g.ports);
  const manifest = {
    schema: 1,
    title: 'BSD Arcade Hall',
    repo: 'https://github.com/agunawijaya/BSDGames-Reborn',
    upstream: 'https://github.com/vattam/BSDGames',
    sources: ['docs/catalog.md', 'docs/progress.md', 'docs/heritage.md', 'docs/timeline.md', 'arcade-hall/docs/port-triage.md', 'bsdgames/*/README.md', 'bsdgames/*/docs/about.md', 'bsdgames/*/docs/decisions/', 'bsdgames/*/media/*.txt', 'bsdgames/*/ports/*/'],
    counts: {
      total: games.length,
      playable: count('playable'),
      comingSoon: count('coming-soon'),
      notPlanned: count('not-planned'),
      bundleProposed: games.filter((g) => g.bundle?.proposed).length,
      ports: allPorts.length,
      releasedPorts: allPorts.filter((p) => p.released).length,
    },
    categories: catalog.categories.map((c) => ({ id: c.id, name: c.shortName, heading: c.name, programs: c.programs })),
    games,
    heritage,
    diagnostics,
  };
  return manifest;
}

export function serialize(m) {
  return JSON.stringify(m, null, 2) + '\n';
}

// ───────────────────────────── CLI ─────────────────────────────

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const m = buildManifest();
  const text = serialize(m);
  if (process.argv.includes('--check')) {
    const current = readIf(MANIFEST_PATH);
    if (current !== text) { console.error('data/games.json is stale — run: npm run manifest'); process.exit(1); }
    console.log('data/games.json is up to date');
  } else {
    mkdirSync(dirname(MANIFEST_PATH), { recursive: true });
    writeFileSync(MANIFEST_PATH, text);
    const c = m.counts;
    console.log(`games.json: ${c.total} programs · ${c.playable} playable · ${c.comingSoon} coming soon (${c.bundleProposed} bundle proposals) · ${c.notPlanned} not planned · ${c.ports} ports (${c.releasedPorts} released)`);
  }
  const errors = m.diagnostics.filter((d) => d.level === 'error');
  for (const d of m.diagnostics) console.log(`  [${d.level}] ${d.code}: ${d.message}`);
  if (errors.length) process.exitCode = 1;
}
