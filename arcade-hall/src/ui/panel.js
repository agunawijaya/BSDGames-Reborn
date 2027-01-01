// The detail panel — one component for both views and all three states.
//
//   playable     port selector, screenshots, credits, Play, standalone link, port README
//   coming soon  status / owner / complexity tag, in-progress ports, "Read about this game"
//                (bundle proposals add the Terminal Toybox note)
//   not planned  the plaque: why, in one or two sentences, and the deciding ADR

import { $, $$, html, setHTML, announce } from '../util.js';
import { go, href } from '../router.js';
import { githubBlob } from '../data.js';

let M = null;
let current = null;
let lastFocus = null;
let onClose = () => {};

export function initPanel(manifest, { onClosed } = {}) {
  M = manifest;
  if (onClosed) onClose = onClosed;
  const panel = $('#panel');
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
  });
}

export function isOpen() { return !$('#panel').hidden; }
export function currentGame() { return current?.game ?? null; }

export function openPanel(name, portSlug) {
  const g = M.byName.get(name);
  const panel = $('#panel');
  if (!g) { panel.hidden = true; return false; }
  const port = g.ports.find((p) => p.slug === portSlug) ?? g.ports.find((p) => p.slug === g.defaultPort) ?? g.releasedPorts[0] ?? null;
  const wasOpen = !panel.hidden && current?.game === name;
  current = { game: name, port: port?.slug ?? null };
  if (!wasOpen) lastFocus = document.activeElement;
  panel.style.setProperty('--zone', g.zone.color);
  setHTML(panel, render(g, port));
  panel.hidden = false;
  wire(panel, g);
  if (!wasOpen) {
    const target = $('[data-autofocus]', panel) ?? panel;
    target.focus({ preventScroll: true });
    announce(`${g.name}. ${g.stateLabel}. ${g.description}`);
  }
  return true;
}

export function closePanel({ silent = false } = {}) {
  const panel = $('#panel');
  if (panel.hidden) return;
  panel.hidden = true;
  current = null;
  if (!silent && lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
}

function close() {
  closePanel();
  onClose();
}

function render(g, port) {
  const zone = g.zone;
  const head = html`
    <header class="panel-head">
      <div class="panel-kicker">${zone.name}</div>
      <h2 class="panel-title" id="panel-title">${g.name}</h2>
      <div class="panel-sub">${g.description}</div>
      <button type="button" class="panel-close" data-close aria-label="Close ${g.name} details (Escape)">×</button>
    </header>`;
  const credits = html`
    <section>
      <h3>Original</h3>
      <dl class="facts">
        <dt>Year</dt><dd>${g.yearText ?? g.year ?? '—'}</dd>
        <dt>Authors</dt><dd>${g.authors.length ? g.authors.join(', ') : g.creditLine ?? '—'}</dd>
        <dt>Players</dt><dd>${{ single: 'Single player', 'hot-seat': 'Hot-seat multiplayer', network: 'Network multiplayer (originally inter-terminal)' }[g.multiplayer]}</dd>
      </dl>
    </section>`;
  const read = html`
    <section>
      <h3>Read about this game</h3>
      <div class="actions">
        ${g.docs.about ? html`<a class="btn small" href="${href({ name: 'read', path: g.docs.about })}">About</a>` : ''}
        ${g.docs.howToPlay ? html`<a class="btn small" href="${href({ name: 'read', path: g.docs.howToPlay })}">How to play</a>` : ''}
        ${g.docs.readme ? html`<a class="btn small" href="${href({ name: 'read', path: g.docs.readme })}">Game README</a>` : ''}
      </div>
    </section>`;
  // Only programs with a source museum exhibit get this; the others simply have no section.
  const museum = g.museum ? html`
    <section>
      <h3>How the code works</h3>
      <p class="note">The original C, the same idea in plain pseudocode, and blocks you can run and change.</p>
      <div class="actions">
        <a class="btn small" href="${g.museum}">Open the code lab</a>
      </div>
    </section>` : '';
  const links = html`
    <nav class="links" aria-label="Sources">
      <a href="${g.upstream}" target="_blank" rel="noopener">Original C source ↗</a>
      <a href="${githubBlob(M, `bsdgames/${g.name}/`).replace('/blob/', '/tree/')}" target="_blank" rel="noopener">Game folder on GitHub ↗</a>
    </nav>`;

  let body;
  if (g.state === 'playable') body = playable(g, port);
  else if (g.state === 'not-planned') body = notPlanned(g);
  else body = comingSoon(g);

  return html`${head}<div class="panel-body">${body}${credits}${read}${museum}${links}</div>`;
}

function playable(g, port) {
  const released = g.releasedPorts;
  const others = g.ports.filter((p) => !released.includes(p));
  const selector = html`
    <section>
      <h3>${released.length > 1 ? `Ports — ${released.length} to choose from` : 'Port'}</h3>
      <div class="ports" role="radiogroup" aria-label="Choose a port of ${g.name}">
        ${released.map((p) => html`
          <label class="port-opt">
            <input type="radio" name="port" value="${p.slug}" ${p.slug === port?.slug ? 'checked' : ''}>
            <span class="slug">${p.slug}</span>
            <span class="st">${p.releasedOn ? 'released ' + p.releasedOn : p.status.label}</span>
            <span class="ttl">${p.title ?? ''}${p.title && p.zeroRaster ? ' · ' : ''}${p.zeroRaster ? 'zero raster' : ''}</span>
          </label>`)}
      </div>
      ${others.length ? html`<p class="note">Also in the works: ${others.map((p) => `${p.slug} (${p.status.label.toLowerCase()})`).join(', ')}.</p>` : ''}
    </section>`;
  const shots = port.screenshots.length
    ? html`<div class="shots" aria-label="Screenshots of ${g.name} ${port.slug}">${port.screenshots.map((s, i) => html`<img src="${s}" alt="${g.name} ${port.slug} screenshot ${i + 1}" loading="lazy" decoding="async">`)}</div>`
    : html`<p class="note">This port has no screenshots in its <code>media/</code> folder yet.</p>`;
  const play = html`
    <section>
      <div class="actions">
        <a class="btn primary" data-autofocus href="${href({ name: 'play', game: g.name, port: port.slug })}" aria-label="Play ${g.name} (${port.slug})">▶ Play</a>
        <a class="btn" href="${port.path}" target="_blank" rel="noopener" aria-label="Open ${g.name} ${port.slug} standalone in a new tab">Standalone ↗</a>
        ${port.readme ? html`<a class="btn" href="${href({ name: 'read', path: port.readme })}">Port README</a>` : ''}
      </div>
    </section>`;
  const facts = html`
    <section>
      <h3>This port</h3>
      <dl class="facts">
        <dt>Title</dt><dd>${port.title ?? port.slug}</dd>
        <dt>Status</dt><dd>${port.status.emoji} ${port.status.label}${port.releasedOn ? ' · ' + port.releasedOn : ''}</dd>
        <dt>Owner</dt><dd>${port.owner ?? '—'}</dd>
        <dt>Tech</dt><dd class="tech">${port.techSummary}</dd>
        ${port.needsBuild ? html`<dt>Build</dt><dd>Vite — built by the hall into its own output</dd>` : ''}
        <dt>Live URL</dt><dd>${port.liveUrl ? html`<a href="${port.liveUrl}" target="_blank" rel="noopener">${port.liveUrl}</a>` : 'not deployed yet'}</dd>
      </dl>
    </section>`;
  return html`${selector}${shots}${play}${facts}`;
}

function comingSoon(g) {
  const c = g.canonical;
  const inProgress = g.ports.filter((p) => !p.released);
  const tag = html`
    <section class="tag-block" aria-label="Status tag">
      <div class="hand">${g.kind === 'bundle' ? 'Terminal Toybox — proposed' : 'Coming soon'}</div>
      <dl>
        <dt>Status</dt><dd>${c ? `${c.status.emoji} ${c.status.label}` : '—'}</dd>
        <dt>Owner</dt><dd>${g.owner ?? 'unclaimed'}</dd>
        <dt>Size</dt><dd>${g.complexity ? `${g.complexity} (${{ XS: '< 1 day', S: '1–3 days', M: '3–7 days', L: '1–3 weeks', XL: '3–6 weeks' }[g.complexity] ?? ''})` : '—'}</dd>
        ${inProgress.length ? html`<dt>Port</dt><dd>${inProgress.map((p) => `${p.slug}${p.title ? ' — ' + p.title : ''} (${p.status.label.toLowerCase()})`).join('; ')}</dd>` : ''}
      </dl>
    </section>`;
  const bundle = g.kind === 'bundle' ? html`
    <section>
      <p class="note"><b>Bundle (proposed).</b> ${g.bundle.reason} The proposal: one <em>Terminal Toybox</em> cabinet — a small shell where the nine stream utilities run and pipe into each other — instead of nine near-empty cabinets.</p>
      <div class="actions"><a class="btn small" href="${href({ name: 'read', path: 'arcade-hall/docs/port-triage.md' })}">Read the triage</a></div>
    </section>` : html`
    <section><p class="note">${g.triage?.reason ?? ''}</p></section>`;
  const notes = c?.notes ? html`<section><h3>Progress notes</h3><p class="note">${c.notes.length > 360 ? c.notes.slice(0, 360) + '…' : c.notes}</p></section>` : '';
  return html`${tag}${bundle}${notes}`;
}

function notPlanned(g) {
  const np = g.notPlanned;
  return html`
    <section class="plaque-block" aria-label="Museum plaque">
      <h3>${np.confirmed ? 'Not planned' : 'Not planned (proposed)'}</h3>
      <p>${np.reason}</p>
      <a class="btn small" data-autofocus href="${href({ name: 'read', path: np.link })}">${np.linkLabel}</a>
    </section>`;
}

function wire(panel, g) {
  $('[data-close]', panel).addEventListener('click', close);
  $$('input[name="port"]', panel).forEach((r) => r.addEventListener('change', () => {
    go({ name: 'game', game: g.name, port: r.value }, { replace: true });
  }));
}
