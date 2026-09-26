// BSD Arcade Hall — boot and routing.
//
// The Directory, panel, reader and play overlay are plain DOM and always
// work. The 3D hall (src/hall/) is loaded on demand, only when the quality
// tier allows it; if it fails for any reason the visitor lands in the
// Directory with a note, never on a blank page.

import { $, $$, html, setHTML, announce, store, prefersReducedMotion } from './util.js';
import { loadData } from './data.js';
import { parse, go, href, onRoute } from './router.js';
import { initDirectory, showDirectory, focusSearch } from './ui/directory.js';
import { initPanel, openPanel, closePanel, isOpen as panelOpen, currentGame } from './ui/panel.js';
import { initReader, openReader, closeReader, readerOpen, openHeritage, closeHeritage, heritageOpen } from './ui/reader.js';
import { initPlay, startPlay, stopPlay, isPlaying } from './ui/play.js';
import { renderCounters, initSettings, setTierInSettings, initHelp, closePopovers, popoverOpen, toggle } from './ui/chrome.js';
import { initialTier, probeGPU } from './quality.js';
import { createAudio } from './audio/audio.js';

const S = {
  m: null,
  view: null,          // 'hall' | 'directory'
  tier: 'high',
  hall: null,          // the 3D hall controller, once loaded
  hallLoading: null,
  hallFailed: null,
  audio: null,
  dirQuery: '',
  stack: [],           // in-app hash history, to decide between history.back() and a replace
};

boot().catch((e) => {
  console.error(e);
  document.body.innerHTML = `<p class="noscript">The Arcade Hall could not start: ${String(e.message).replace(/</g, '&lt;')}. The ports themselves live under <code>bsdgames/&lt;game&gt;/ports/</code>.</p>`;
});

async function boot() {
  S.m = await loadData();
  const t = initialTier();
  S.tier = t.tier;
  S.tierReason = t.reason;
  S.softwareGPU = Boolean(t.softwareGPU);

  renderCounters(S.m);
  initDirectory(S.m);
  initPanel(S.m, { onClosed: () => leaveOverlay(parentOfPanel()) });
  initReader(S.m, { onClosed: () => leaveOverlay(parentOfReader()) });
  initPlay(S.m, {
    pause: () => { S.hall?.pause(); S.audio?.suspend(); },
    resume: () => { S.hall?.resume(); S.audio?.resume(); },
    canGoBack: () => S.stack.length > 1,
  });
  initSettings({ tier: S.tier, reason: S.tierReason, onTier: setTier, onMotion: () => S.hall?.setReducedMotion(prefersReducedMotion()), onContrast: () => S.hall?.setHighContrast(document.body.classList.contains('high-contrast')) });
  initHelp();
  S.audio = createAudio();
  wireAudioButton();
  renderHallA11y();
  wireGlobalKeys();
  wireHallNav();

  onRoute(route);
  S.stack.push(location.hash || '#/');
  window.addEventListener('hashchange', () => {
    const h = location.hash || '#/';
    if (S.stack.length > 1 && S.stack[S.stack.length - 2] === h) S.stack.pop(); else S.stack.push(h);
  });
  await route(parse());
}

// ───────────── views ─────────────

function defaultView() {
  const saved = store('view');
  if (S.tier === 'directory') return 'directory';
  return saved === 'directory' ? 'directory' : 'hall';
}

async function setView(view) {
  if (view === 'hall' && S.tier === 'directory') view = 'directory';
  if (S.view === view && (view !== 'hall' || S.hall || S.hallLoading)) return;
  S.view = view;
  document.body.dataset.view = view;
  $('#hall').hidden = view !== 'hall';
  $('#directory').hidden = view !== 'directory';
  $$('[data-view-link]').forEach((a) => a.setAttribute('aria-current', a.dataset.viewLink === view ? 'page' : 'false'));
  store('view', view);
  if (view === 'hall') { await ensureHall(); S.hall?.resume(); }
  else { S.hall?.pause(); showDirectory(S.dirQuery); }
}

async function ensureHall() {
  if (S.hall) return S.hall;
  if (S.hallFailed) return null;
  if (!S.hallLoading) {
    $('#hall-loading').classList.remove('done');
    S.hallLoading = import('./hall/hall.js')
      .then(({ createHall }) => createHall({
        container: $('#hall-stage'),
        manifest: S.m,
        tier: S.tier === 'directory' ? 'lite' : S.tier,
        software: probeGPU().software,
        reducedMotion: prefersReducedMotion(),
        highContrast: document.body.classList.contains('high-contrast'),
        audio: S.audio,
        onFocus: hallFocused,
        onActivate: (name, o = {}) => go({ name: 'game', game: name }, o),
        onHeritage: () => go({ name: 'heritage' }),
        onTierDrop: (tier, why) => { S.tier = tier; store('tier', tier); setTierInSettings(tier, why); announce(why); },
      }))
      .then((hall) => { S.hall = hall; $('#hall-loading').classList.add('done'); return hall; })
      .catch((e) => {
        console.error('3D hall failed:', e);
        S.hallFailed = e;
        S.tier = 'directory';
        setTierInSettings('directory', `The 3D hall could not start here (${e.message}). The Directory has everything.`);
        $('#hall-loading').classList.add('done');
        setView('directory');
        return null;
      });
  }
  return S.hallLoading;
}

function setTier(tier) {
  const was = S.tier;
  S.tier = tier;
  if (tier === 'directory') { setView('directory'); return; }
  if (S.hall) S.hall.setTier(tier);
  if (was === 'directory' || S.view !== 'hall') go({ name: 'hall' });
}

// ───────────── routing ─────────────

async function route(r) {
  closePopovers();
  if (r.name !== 'play') stopPlay();
  if (r.name !== 'read') closeReader();
  if (r.name !== 'heritage') closeHeritage();

  switch (r.name) {
    case 'home':
      closePanel({ silent: true });
      await setView(defaultView());
      if (S.view === 'hall') S.hall?.goEntrance();
      break;
    case 'hall':
      closePanel({ silent: true });
      await setView('hall');
      S.hall?.goEntrance();
      break;
    case 'zone': {
      closePanel({ silent: true });
      await setView('hall');
      // Closing a panel returns here: stay at the exhibit instead of stepping back to the zone.
      const f = S.hall?.focusedGame();
      const stay = f && S.lastRoute?.name === 'game' && S.m.byName.get(f)?.categoryId === r.zone;
      if (!stay) S.hall?.focusZone(r.zone);
      break;
    }
    case 'directory':
      closePanel({ silent: true });
      S.dirQuery = r.query ?? '';
      await setView('directory');
      showDirectory(S.dirQuery);
      break;
    case 'game': {
      if (!S.view) await setView(defaultView());
      if (!openPanel(r.game, r.port)) { go({ name: 'home' }, { replace: true }); return; }
      if (S.view === 'hall') S.hall?.focusGame(r.game, r.port);
      S.audio?.ui('open');
      break;
    }
    case 'play': {
      if (!S.view) await setView(defaultView());
      const g = S.m.byName.get(r.game);
      const port = r.port ?? g?.defaultPort;
      if (!g || !startPlay(r.game, port)) { go({ name: 'game', game: r.game ?? '' }, { replace: true }); return; }
      if (!panelOpen() || currentGame() !== r.game) openPanel(r.game, port);
      S.audio?.ui('coin');
      break;
    }
    case 'read':
      if (!S.view) await setView(defaultView());
      await openReader(r.path);
      break;
    case 'heritage':
      if (!S.view) await setView(defaultView());
      closePanel({ silent: true });
      if (S.view === 'hall') S.hall?.focusHeritage();
      openHeritage();
      break;
  }
  syncHallA11y(r);
  S.lastRoute = r;
  S.hall?.setPanelOffset(S.view === 'hall' && panelOpen() ? $('#panel').offsetWidth + 20 : 0);
}

/** Close an overlay: go back in history if we got here in-app, else replace with its parent. */
function leaveOverlay(parent) {
  if (S.stack.length > 1) { history.back(); return; }
  go(parent ?? { name: 'home' }, { replace: true });
}
function parentOfPanel() {
  const g = S.m.byName.get(currentGame() ?? '');
  if (S.view === 'directory') return { name: 'directory', query: S.dirQuery };
  return g ? { name: 'zone', zone: g.categoryId } : { name: 'hall' };
}
function parentOfReader() {
  const m = parse().path?.match(/^bsdgames\/([a-z]+)\//);
  return m && S.m.byName.has(m[1]) ? { name: 'game', game: m[1] } : { name: 'home' };
}

// ───────────── hall ↔ DOM ─────────────

function hallFocused(g, zone, row = zone?.games ?? []) {
  const z = $('#hud-zone');
  const f = $('#hud-focus');
  if (zone) {
    z.style.setProperty('--zone', zone.color);
    setHTML(z, html`${zone.name}<small>${zone.games.length} program${zone.games.length > 1 ? 's' : ''}</small>`);
    document.documentElement.style.setProperty('--zone', zone.color);
  } else setHTML(z, html`Arcade floor<small>${S.m.counts.total} programs · ${S.m.zones.length} zones</small>`);
  if (g) {
    setHTML(f, html`<b>${g.name}</b>${g.stateLabel} · ${g.year} · ${g.creditLine ?? ''}`);
    announce(`${g.name}, ${g.zone.name}. ${g.stateLabel}. Press Enter for details.`);
  } else if (zone) {
    setHTML(f, html`<b>${zone.name}</b>${row.map((x) => x.name).join(' · ')}`);
    announce(`${zone.name} zone, left to right: ${row.map((x) => x.name).join(', ')}.`);
  } else {
    setHTML(f, html`<b>BSD Arcade Hall</b>${S.m.counts.playable} playable · ${S.m.counts.comingSoon} coming soon · ${S.m.counts.notPlanned} not planned`);
  }
  setHTML($('#hud-hints'), html`<kbd>←</kbd><kbd>→</kbd> exhibits · <kbd>Q</kbd><kbd>E</kbd> zones · <kbd>Enter</kbd> open · <kbd>H</kbd> heritage · <kbd>?</kbd> help`);
}

/** A screen-reader mirror of the hall: every zone and every exhibit as a link. */
function renderHallA11y() {
  setHTML($('#hall-a11y'), html`
    <h2>Zones and exhibits</h2>
    ${S.m.zones.map((z) => html`
      <h3><a href="${href({ name: 'zone', zone: z.id })}">${z.name} zone</a></h3>
      <ul>${z.games.map((g) => html`<li><a href="${href({ name: 'game', game: g.name })}" data-a11y-game="${g.name}">${g.name}: ${exhibitLabel(g)}</a></li>`)}</ul>`)}
    <p><a href="${href({ name: 'heritage' })}">Heritage corner — the BSDGames story</a></p>`);
}
function exhibitLabel(g) {
  if (g.state === 'playable') return `playable cabinet, ${g.releasedPorts.length} port${g.releasedPorts.length > 1 ? 's' : ''}. ${g.description}`;
  if (g.state === 'not-planned') return `museum exhibit, ${g.stateLabel.toLowerCase()}. ${g.notPlanned.reason}`;
  if (g.kind === 'bundle') return `desk terminal, ${g.stateLabel.toLowerCase()}, Terminal Toybox. ${g.description}`;
  return `cabinet powered off, coming soon. ${g.description}`;
}
function syncHallA11y() { /* the mirror is static; focus follows the router */ }

// ───────────── input ─────────────

function wireGlobalKeys() {
  document.addEventListener('keydown', (e) => {
    if (isPlaying()) return; // the port's iframe owns the keyboard (and receives it)
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') {
      if (popoverOpen()) { closePopovers(); return; }
      if (readerOpen() || heritageOpen()) { e.preventDefault(); leaveOverlay(parentOfReader()); return; }
      if (panelOpen()) { e.preventDefault(); leaveOverlay(parentOfPanel()); return; }
      if (S.view === 'hall' && S.hall) { e.preventDefault(); S.hall.back(); return; }
      return;
    }
    if (typing) return;
    if (e.key === '/') { e.preventDefault(); go({ name: 'directory', query: S.dirQuery }); setTimeout(focusSearch, 30); return; }
    if (e.key === '?') { e.preventDefault(); toggle($('#help')); return; }
    if (e.key === 'm' || e.key === 'M') { toggleSound(); return; }
    if ((e.key === 'h' || e.key === 'H') && !readerOpen()) { go({ name: 'heritage' }); return; }
    if (S.view === 'hall' && S.hall && !readerOpen() && !heritageOpen()) {
      if (S.hall.handleKey(e, { panelOpen: panelOpen() })) e.preventDefault();
    }
  });
  $('#btn-search').addEventListener('click', () => { go({ name: 'directory', query: S.dirQuery }); setTimeout(focusSearch, 30); });
}

function wireHallNav() {
  $('#nav-prev').addEventListener('click', () => S.hall?.prev());
  $('#nav-next').addEventListener('click', () => S.hall?.next());
  $('#nav-zone').addEventListener('click', () => S.hall?.back());
}

function wireAudioButton() {
  $('#btn-sound').addEventListener('click', toggleSound);
}
function toggleSound() {
  const on = S.audio.toggle();
  const b = $('#btn-sound');
  b.setAttribute('aria-pressed', String(on));
  b.setAttribute('aria-label', on ? 'Sound is on — turn sound off (M)' : 'Sound is off — turn sound on (M)');
  announce(on ? 'Sound on.' : 'Sound off.');
  if (on && S.hall) S.hall.syncAudio();
}

// Expose for the Playwright checks (read-only handles).
window.__hall = {
  state: () => ({ view: S.view, tier: S.tier, hall: Boolean(S.hall), playing: isPlaying(), panel: panelOpen() ? currentGame() : null, gpu: probeGPU(), software: S.softwareGPU }),
  hall: () => S.hall,
};
