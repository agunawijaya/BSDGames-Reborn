// The 2D Directory — every program as a card, grouped by zone, with search and
// filters. Always one click away; the automatic fallback without WebGL.
//
// Card "screens" are the only images in the Directory: a playable card shows
// the port's own first screenshot (lazy); every other card shows the original
// 1980s terminal as *text*, from the canonical media/*.txt capture.

import { $, $$, html, raw, setHTML, fetchText, store } from '../util.js';
import { KINDS, MULTIPLAYER, STYLE_FACETS, matches, filtersToQuery, filtersFromQuery } from '../data.js';
import { go } from '../router.js';

let M = null;
let filters = null;
let io = null;

export function initDirectory(manifest) {
  M = manifest;
  filters = filtersFromQuery('');
  const root = $('#directory');
  root.dataset.density = store('density') ?? 'grid';
  $$('.density button', root).forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.density === root.dataset.density));
    b.addEventListener('click', () => {
      root.dataset.density = b.dataset.density;
      store('density', b.dataset.density);
      $$('.density button', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    });
  });
  const q = $('#q');
  q.addEventListener('input', () => { filters.q = q.value.trim(); apply(true); });
  q.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const first = $('.card', $('#dir-body'));
      if (first) first.click();
    }
  });
  renderChips();
  const tog = $('#filters-toggle');
  tog.addEventListener('click', () => {
    const open = !$('#chips').classList.contains('open');
    $('#chips').classList.toggle('open', open);
    tog.setAttribute('aria-expanded', String(open));
  });
  io = new IntersectionObserver(onVisible, { root, rootMargin: '300px 0px' });
}

/** Called by the router with the query part of #/directory?… */
export function showDirectory(query) {
  const f = filtersFromQuery(query);
  // Keep the text box in sync without fighting the user's typing.
  filters = f;
  const q = $('#q');
  if (q.value.trim() !== f.q) q.value = f.q;
  syncChips();
  render();
}

function apply(replace) {
  const qs = filtersToQuery(filters);
  history.replaceState(null, '', '#/directory' + (qs ? '?' + qs : ''));
  syncChips();
  render();
  void replace;
}

function renderChips() {
  const kinds = KINDS.map((k) => ({ ...k, n: M.games.filter((g) => g.kind === k.id).length })).filter((k) => k.n > 0);
  const cats = M.zones.map((z) => ({ id: z.id, label: z.name, color: z.color, n: z.games.length }));
  const mp = MULTIPLAYER.map((x) => ({ ...x, n: M.games.filter((g) => g.multiplayer === x.id).length }));
  const styles = STYLE_FACETS.map((s) => ({ ...s, n: M.games.filter((g) => g.ports.some(s.test)).length }));
  const chip = (group, c) => html`<button type="button" class="chip" data-group="${group}" data-id="${c.id}" aria-pressed="false" style="${c.color ? `--c:${c.color}` : ''}">${c.label} <span class="meta">${c.n}</span></button>`;
  setHTML($('#chips'), html`
    <div class="chipgroup" role="group" aria-label="State"><span class="chipgroup-label">State</span>${kinds.map((c) => chip('kinds', c))}</div>
    <div class="chipgroup" role="group" aria-label="Players"><span class="chipgroup-label">Players</span>${mp.map((c) => chip('mp', { ...c, color: 'var(--ink-3)' }))}</div>
    <div class="chipgroup" role="group" aria-label="Port style"><span class="chipgroup-label">Port</span>${styles.map((c) => chip('styles', { ...c, color: 'var(--green)' }))}</div>
    <div class="chipgroup zones" role="group" aria-label="Zone"><span class="chipgroup-label">Zone</span>${cats.map((c) => chip('cats', c))}</div>
    <button type="button" class="chip reset nodot" id="chip-reset">Clear filters</button>`);
  $$('#chips .chip[data-group]').forEach((b) => b.addEventListener('click', () => {
    const set = filters[b.dataset.group];
    if (set.has(b.dataset.id)) set.delete(b.dataset.id); else set.add(b.dataset.id);
    apply();
  }));
  $('#chip-reset').addEventListener('click', () => {
    filters = filtersFromQuery('');
    $('#q').value = '';
    apply();
  });
}

function syncChips() {
  $$('#chips .chip[data-group]').forEach((b) => b.setAttribute('aria-pressed', String(filters[b.dataset.group].has(b.dataset.id))));
  const any = filters.q || filters.kinds.size || filters.cats.size || filters.mp.size || filters.styles.size;
  $('#chip-reset').hidden = !any;
  const n = filters.kinds.size + filters.cats.size + filters.mp.size + filters.styles.size;
  const tog = $('#filters-toggle');
  tog.textContent = n ? `Filters (${n})` : 'Filters';
  tog.dataset.active = String(n > 0);
}

function render() {
  const body = $('#dir-body');
  io.disconnect();
  const shown = M.games.filter((g) => matches(g, filters));
  const sections = M.zones
    .map((z) => ({ z, games: z.games.filter((g) => shown.includes(g)) }))
    .filter((s) => s.games.length);
  $('#result-count').textContent = shown.length === M.games.length
    ? `All ${M.games.length} programs · ${M.counts.playable} playable · ${M.counts.ports} ports`
    : `${shown.length} of ${M.games.length} programs match`;
  if (!sections.length) {
    setHTML(body, html`<p class="empty">No program matches. <button type="button" class="btn small" id="empty-reset">Clear filters</button></p>`);
    $('#empty-reset').addEventListener('click', () => $('#chip-reset').click());
    return;
  }
  setHTML(body, raw(sections.map(({ z, games }) => html`
    <section class="cat" style="--zone:${z.color}" aria-labelledby="cat-${z.id}">
      <header class="cat-head">
        <h2 id="cat-${z.id}">${z.name}</h2>
        <span class="n">${games.length}${games.length !== z.games.length ? ' of ' + z.games.length : ''}</span>
      </header>
      <div class="grid" role="list">${games.map(card)}</div>
    </section>`.html).join('')));
  $$('.card', body).forEach((c) => {
    c.addEventListener('click', () => go({ name: 'game', game: c.dataset.game }));
    io.observe(c);
  });
}

function card(g) {
  const ports = g.ports.length;
  const released = g.releasedPorts.length;
  const portLine = released
    ? `${released} port${released > 1 ? 's' : ''}`
    : g.ports.length ? `${ports} port in progress` : '';
  const mp = g.multiplayer === 'single' ? '' : g.multiplayer === 'network' ? 'network' : 'hot-seat';
  const aria = `${g.name}, ${g.year}. ${g.stateLabel}. ${g.description}`;
  return html`
    <button type="button" class="card" role="listitem" data-game="${g.name}" data-state="${g.state}" style="--zone:${g.zone.color}" aria-label="${aria}">
      <span class="card-screen" data-screen="${g.name}">${g.state === 'not-planned' ? html`<span class="plaque">MUSEUM EXHIBIT<br>NOT PLANNED</span>` : ''}</span>
      <span class="card-body">
        <span class="card-title"><b>${g.name}</b><span>${g.year ?? ''}</span></span>
        <span class="card-credit">${g.creditLine ?? ''}</span>
        <span class="card-desc">${g.description}</span>
        <span class="card-foot">
          <span class="badge ${g.kind}${g.bundle?.proposed ? ' proposed' : ''}">${g.stateLabel}</span>
          ${portLine ? html`<span class="meta">${portLine}</span>` : ''}
          ${mp ? html`<span class="mp">· ${mp}</span>` : ''}
        </span>
      </span>
    </button>`;
}

async function onVisible(entries) {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    io.unobserve(e.target);
    const g = M.byName.get(e.target.dataset.game);
    const screen = e.target.querySelector('.card-screen');
    if (!screen || screen.dataset.filled) continue;
    screen.dataset.filled = '1';
    const port = g.releasedPorts.find((p) => p.slug === g.defaultPort) ?? g.releasedPorts[0];
    const shot = port?.hero ?? g.releasedPorts.map((p) => p.hero).find(Boolean);
    if (shot) {
      const img = new Image();
      img.alt = '';
      img.decoding = 'async';
      img.loading = 'lazy';
      img.src = shot;
      screen.append(img);
    } else if (g.captures.length && g.state !== 'not-planned') {
      try {
        const txt = await fetchText(g.captures[0].txt);
        const pre = document.createElement('pre');
        pre.setAttribute('aria-hidden', 'true');
        pre.textContent = txt.split('\n').slice(0, 14).map((l) => l.slice(0, 82)).join('\n');
        screen.append(pre);
      } catch { /* a missing capture just leaves a dark screen */ }
    }
  }
}

export function focusSearch() {
  $('#q').focus();
  $('#q').select();
}

