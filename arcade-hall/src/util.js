// Small DOM and text helpers shared by the Directory, the panel and the reader.

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

/** Tagged template that escapes interpolations unless they are raw(). */
export function html(strings, ...vals) {
  let out = '';
  strings.forEach((s, i) => {
    out += s;
    if (i < vals.length) {
      const v = vals[i];
      if (v == null || v === false) return;
      if (Array.isArray(v)) out += v.map((x) => (x && x.__raw ? x.html : esc(x))).join('');
      else out += v && v.__raw ? v.html : esc(v);
    }
  });
  return { __raw: true, html: out };
}
export const raw = (s) => ({ __raw: true, html: String(s ?? '') });
export function setHTML(el, tpl) { el.innerHTML = tpl.__raw ? tpl.html : esc(tpl); return el; }

/** Resolve a (possibly relative) link against a repo-relative file path. */
export function resolveRepoPath(href, fromFile) {
  const u = new URL(href, 'https://repo.invalid/' + fromFile);
  return decodeURIComponent(u.pathname.replace(/^\//, '')) + (u.hash || '');
}

export function announce(text) {
  const a = document.getElementById('announcer');
  if (!a) return;
  a.textContent = '';
  requestAnimationFrame(() => { a.textContent = text; });
}

export const prefersReducedMotion = () =>
  document.body.classList.contains('reduce-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;

export function store(key, value) {
  try {
    if (value === undefined) return JSON.parse(localStorage.getItem('bsd-hall:' + key));
    localStorage.setItem('bsd-hall:' + key, JSON.stringify(value));
  } catch { return undefined; }
  return value;
}

/** Stable 32-bit hash for seeding per-game procedural art and jingles. */
export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
}

const textCache = new Map();
export function fetchText(path) {
  if (!textCache.has(path)) {
    textCache.set(path, fetch(path, { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw new Error(`${r.status} ${path}`);
      return r.text();
    }).catch((e) => { textCache.delete(path); throw e; }));
  }
  return textCache.get(path);
}
