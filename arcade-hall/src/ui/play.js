// Playing a port: a full-window same-origin iframe over the paused hall
// (ADR-007 D5). The port runs untouched; the hall only
//   - moves keyboard focus into the frame once it has loaded,
//   - keeps a small "Back to hall" control in a corner (it dims after a moment),
//   - relies on a history entry so the browser's Back also returns,
//   - never listens for keys inside the port (a port owns Escape and every key).

import { $, html, setHTML, announce } from '../util.js';
import { href } from '../router.js';

let M = null;
let hooks = { pause() {}, resume() {} };
let dimTimer = 0;
let playing = null;

export function initPlay(manifest, h) {
  M = manifest;
  hooks = { ...hooks, ...h };
}

export const isPlaying = () => playing !== null;
export const playingNow = () => playing;

export function startPlay(gameName, portSlug) {
  const g = M.byName.get(gameName);
  const port = g?.ports.find((p) => p.slug === portSlug && p.released && p.entryExists);
  if (!g || !port) return false;
  if (playing && playing.game === gameName && playing.port === portSlug) return true;
  stopPlay({ silent: true });
  const el = $('#play');
  setHTML(el, html`
    <div class="play-bar" id="play-bar" role="toolbar" aria-label="Arcade Hall">
      <a class="back" href="${href({ name: 'game', game: g.name, port: port.slug })}" id="play-back" aria-label="Back to the hall">◂ Hall</a>
      <span class="label">${g.name} · ${port.slug}</span>
      <a class="standalone" href="${port.path}" target="_blank" rel="noopener" aria-label="Open ${g.name} ${port.slug} standalone in a new tab">Standalone ↗</a>
    </div>
    <div class="play-loading" id="play-loading">Loading ${g.name} · ${port.slug}…</div>`);
  const frame = document.createElement('iframe');
  frame.title = `${g.name} — ${port.title ?? port.slug} (BSDGames Reborn port)`;
  frame.setAttribute('allow', 'fullscreen; autoplay; gamepad; clipboard-write; screen-wake-lock');
  frame.setAttribute('allowfullscreen', '');
  frame.src = port.path; // served at the same path as in the repository
  frame.addEventListener('load', () => {
    $('#play-loading')?.remove();
    try { frame.contentWindow.focus(); } catch { /* cross-origin would refuse; ours is same-origin */ }
    frame.focus();
  });
  el.append(frame);
  el.hidden = false;
  document.body.dataset.playing = 'true';
  playing = { game: g.name, port: port.slug, frame };
  hooks.pause();
  announce(`Playing ${g.name}, ${port.slug}. The Back to hall tab is on the left edge of the screen; the browser's Back button also returns.`);
  $('#play-back').addEventListener('click', (e) => { if (hooks.canGoBack?.()) { e.preventDefault(); history.back(); } });
  const bar = $('#play-bar');
  const wake = () => { bar.classList.remove('dim'); clearTimeout(dimTimer); dimTimer = setTimeout(() => bar.classList.add('dim'), 2600); };
  wake();
  bar.addEventListener('pointerenter', wake);
  bar.addEventListener('focusin', wake);
  return true;
}

export function stopPlay({ silent = false } = {}) {
  if (!playing) return;
  const el = $('#play');
  // Removing the iframe tears down the port: its loops, WebGL context and audio.
  playing.frame.src = 'about:blank';
  el.replaceChildren();
  el.hidden = true;
  delete document.body.dataset.playing;
  const was = playing;
  playing = null;
  clearTimeout(dimTimer);
  hooks.resume();
  if (!silent) announce(`Back in the hall, at ${was.game}.`);
}
