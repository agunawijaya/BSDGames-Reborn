// The reader — renders canonical Markdown (about.md, how-to-play.md, READMEs,
// ADRs, the triage doc) inside the hall.
//
// Zero-raster rule, applied to content: a screenshot of the ORIGINAL binary
// (a PNG under bsdgames/<game>/media/) is replaced by its sibling text capture
// (media/*.txt) — the same screen, as text, accessible and diffable. Port
// screenshots (bsdgames/<game>/ports/<port>/media/…) are shown as images; any
// other image becomes a short text label.

import { Marked } from 'marked';
import { $, $$, html, setHTML, esc, resolveRepoPath, fetchText } from '../util.js';
import { isReadable, githubBlob } from '../data.js';
import { href } from '../router.js';

let M = null;
let lastFocus = null;
let onClose = () => {};

export function initReader(manifest, { onClosed } = {}) {
  M = manifest;
  if (onClosed) onClose = onClosed;
  for (const id of ['#reader', '#heritage']) {
    $(id).addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); }
    });
  }
}

const slug = (s) => String(s).toLowerCase().replace(/<[^>]+>/g, '').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-');

function makeMarked(fromPath) {
  const captures = new Set(M.games.flatMap((g) => g.captures.map((c) => c.png).filter(Boolean)));
  const md = new Marked({ gfm: true, breaks: false });
  md.use({
    renderer: {
      heading(token) {
        const text = this.parser.parseInline(token.tokens);
        return `<h${token.depth} id="${slug(token.text)}">${text}</h${token.depth}>\n`;
      },
      image(token) {
        const alt = token.text ?? '';
        if (/^https?:/i.test(token.href)) return `<span class="missing-shot" title="external image">▣ ${esc(alt || 'image')}</span>`;
        const p = resolveRepoPath(token.href, fromPath).replace(/#.*$/, '');
        if (captures.has(p)) {
          return `<figure class="capture" data-txt="${esc(p.replace(/\.png$/i, '.txt'))}"><pre aria-label="${esc(alt || 'Original terminal screen')} (text capture)">…</pre><figcaption>${esc(alt)} <span class="caption">— the original binary's screen, shown as its text capture</span></figcaption></figure>`;
        }
        if (/^bsdgames\/[a-z]+\/ports\/[a-z0-9-]+\/media\/[^/]+\.(png|jpe?g|gif|webp)$/i.test(p)) {
          return `<img src="${esc(p)}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
        }
        return `<a class="missing-shot" href="${esc(githubBlob(M, p))}" target="_blank" rel="noopener">▣ ${esc(alt || p.split('/').pop())} ↗</a>`;
      },
      code(token) {
        if ((token.lang ?? '').trim() === 'mermaid') {
          return `<details class="diagram"><summary>Diagram (Mermaid source — rendered on GitHub)</summary><pre><code>${esc(token.text)}</code></pre></details>`;
        }
        return `<pre><code>${esc(token.text)}</code></pre>`;
      },
      link(token) {
        const text = this.parser.parseInline(token.tokens);
        const h = token.href ?? '';
        if (/^(https?:|mailto:)/i.test(h)) return `<a href="${esc(h)}" target="_blank" rel="noopener">${text}</a>`;
        if (h.startsWith('#')) return `<a href="#" data-anchor="${esc(h.slice(1))}">${text}</a>`;
        const p = resolveRepoPath(h, fromPath);
        const file = p.replace(/#.*$/, '');
        if (isReadable(file)) return `<a href="${esc(href({ name: 'read', path: file }))}">${text}</a>`;
        if (/^bsdgames\/[a-z]+\/ports\/[a-z0-9-]+\/(index\.html)?$/.test(file)) return `<a href="${esc(file)}" target="_blank" rel="noopener">${text}</a>`;
        return `<a href="${esc(githubBlob(M, file) + (p.includes('#') ? '#' + p.split('#')[1] : ''))}" target="_blank" rel="noopener">${text}</a>`;
      },
      html(token) {
        // Canonical docs are trusted repo content; still, never run scripts or embeds from them.
        return String(token.text ?? token.raw ?? '').replace(/<\s*(script|iframe|object|embed)[\s\S]*?<\s*\/\s*\1\s*>/gi, '').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, '');
      },
    },
  });
  return md;
}

/** Tabs for a game: canonical docs, then each port README, then decisions. */
function tabsFor(path) {
  const m = path.match(/^bsdgames\/([a-z]+)\//);
  const g = m ? M.byName.get(m[1]) : null;
  if (!g) return { title: path.split('/').slice(-1)[0], tabs: [{ label: path.split('/').pop(), path }] };
  const tabs = [];
  if (g.docs.about) tabs.push({ label: 'About', path: g.docs.about });
  if (g.docs.howToPlay) tabs.push({ label: 'How to play', path: g.docs.howToPlay });
  for (const p of g.ports) if (p.readme) tabs.push({ label: `${p.slug} README`, path: p.readme });
  if (g.notPlanned?.link && /\.md$/.test(g.notPlanned.link) && !g.notPlanned.link.startsWith('arcade-hall')) tabs.push({ label: g.notPlanned.linkLabel, path: g.notPlanned.link });
  if (!tabs.some((t) => t.path === path)) tabs.push({ label: path.split('/').pop(), path });
  return { title: g.name, tabs, game: g };
}

export async function openReader(path) {
  const el = $('#reader');
  if (el.hidden) lastFocus = document.activeElement;
  const { title, tabs, game } = tabsFor(path);
  if (game) el.style.setProperty('--zone', game.zone.color);
  setHTML(el, html`
    <header class="reader-head">
      <h2 id="reader-title">${title}</h2>
      <div class="tabs" role="tablist" aria-label="Documents">
        ${tabs.map((t) => html`<a role="tab" class="tab" href="${href({ name: 'read', path: t.path })}" aria-selected="${String(t.path === path)}" ${t.path === path ? 'tabindex="0"' : 'tabindex="-1"'}>${t.label}</a>`)}
      </div>
      <button type="button" class="btn small reader-close" data-close aria-label="Close the reader (Escape)">Close</button>
    </header>
    <div class="reader-body" role="tabpanel" aria-labelledby="reader-title"><article class="md" id="reader-md"><p class="meta">Loading ${path}…</p></article></div>`);
  el.hidden = false;
  $('[data-close]', el).addEventListener('click', onClose);
  el.focus({ preventScroll: true });
  const art = $('#reader-md', el);
  try {
    const text = await fetchText(path);
    art.innerHTML = makeMarked(path).parse(text);
    art.insertAdjacentHTML('beforeend', `<hr><p class="meta">Source: <a href="${esc(githubBlob(M, path))}" target="_blank" rel="noopener">${esc(path)} ↗</a></p>`);
    fillCaptures(art);
    wireAnchors(art, el);
  } catch (e) {
    art.innerHTML = `<p>Could not load <code>${esc(path)}</code> (${esc(e.message)}). <a href="${esc(githubBlob(M, path))}" target="_blank" rel="noopener">Read it on GitHub ↗</a></p>`;
  }
}

export function closeReader() {
  const el = $('#reader');
  if (el.hidden) return;
  el.hidden = true;
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
}
export const readerOpen = () => !$('#reader').hidden;

async function fillCaptures(root) {
  for (const fig of $$('figure.capture', root)) {
    const pre = $('pre', fig);
    try { pre.textContent = (await fetchText(fig.dataset.txt)).replace(/\s+$/, ''); }
    catch { pre.textContent = '(text capture not available)'; }
  }
}

function wireAnchors(root, scroller) {
  $$('a[data-anchor]', root).forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    const t = root.querySelector('#' + CSS.escape(slug(a.dataset.anchor)));
    if (t) t.scrollIntoView({ block: 'start' });
    void scroller;
  }));
}

// ───────────── heritage (DOM mirror of the heritage corner) ─────────────

export function openHeritage() {
  const el = $('#heritage');
  if (el.hidden) lastFocus = document.activeElement;
  const h = M.heritage;
  const programs = [...M.games].sort((a, b) => a.year - b.year || a.name.localeCompare(b.name));
  const events = [...h.events].sort((a, b) => a.year - b.year);
  setHTML(el, html`
    <header class="reader-head">
      <h2 id="heritage-title">The BSDGames story</h2>
      <div class="tabs"><a class="tab" href="${href({ name: 'read', path: 'docs/heritage.md' })}">Full text: heritage.md</a><a class="tab" href="${href({ name: 'read', path: 'docs/timeline.md' })}">timeline.md</a></div>
      <button type="button" class="btn small reader-close" data-close aria-label="Close (Escape)">Close</button>
    </header>
    <div class="reader-body"><article class="md">
      <h1>From one machine room to 43 programs</h1>
      <p>${h.lede}</p>
      ${h.sections.map((s) => html`<h2>${s.title}</h2><p>${s.text}</p>`)}
      <h2>Timeline — the programs and their authors</h2>
      <ol class="timeline">
        ${programs.map((g) => html`<li style="--c:${g.zone.color}"><span class="y">${g.year}</span><a href="${href({ name: 'game', game: g.name })}"><b>${g.name}</b></a> <span class="ev">— ${g.creditLine ?? ''}</span></li>`)}
      </ol>
      <h2>Timeline — the wider story</h2>
      <ol class="timeline">
        ${events.map((e) => html`<li><span class="y">${e.yearText}</span>${e.label} <span class="ev">${e.detail ? '— ' + e.detail : ''}</span></li>`)}
      </ol>
      <p class="meta">Assembled from <code>docs/heritage.md</code>, <code>docs/timeline.md</code> and every game's README / about.md by the manifest generator.</p>
    </article></div>`);
  el.hidden = false;
  $('[data-close]', el).addEventListener('click', onClose);
  el.focus({ preventScroll: true });
}

export function closeHeritage() {
  const el = $('#heritage');
  if (el.hidden) return;
  el.hidden = true;
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
}
export const heritageOpen = () => !$('#heritage').hidden;
