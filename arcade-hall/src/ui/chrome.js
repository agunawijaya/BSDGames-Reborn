// Top-bar chrome: live counters, settings popover, help popover.

import { $, $$, html, setHTML, store } from '../util.js';

export function renderCounters(m) {
  const c = m.counts;
  setHTML($('#counters'), html`
    <a class="counter playable" href="#/directory?state=playable" title="Programs with at least one released port"><i></i><b>${c.playable}</b> playable</a>
    <a class="counter soon" href="#/directory?state=coming-soon,bundle" title="No released port yet (includes ${c.bundleProposed} bundle proposals)"><i></i><b>${c.comingSoon}</b> coming soon</a>
    <a class="counter planned" href="#/directory?state=not-planned" title="Will not be ported — shown as museum exhibits"><i></i><b>${c.notPlanned}</b> not planned</a>
    <span class="counter total"><b>${c.total}</b> programs</span>
    <span class="counter total nports"><b>${c.ports}</b> ports</span>`);
  $$('#counters a').forEach((a) => { a.style.textDecoration = 'none'; });
}

export function initSettings({ tier, reason, onTier, onMotion, onContrast }) {
  const el = $('#settings');
  const motion = store('motion') ?? 'system';
  const contrast = store('contrast') ?? 'normal';
  const radio = (name, value, label, checked) => html`<label><input type="radio" name="${name}" value="${value}" ${checked ? 'checked' : ''}> ${label}</label>`;
  setHTML(el, html`
    <h2>Display</h2>
    <fieldset><legend>Hall quality</legend>
      <div class="seg">
        ${radio('tier', 'high', 'High', tier === 'high')}
        ${radio('tier', 'low', 'Low', tier === 'low')}
        ${radio('tier', 'lite', 'Lite', tier === 'lite')}
        ${radio('tier', 'directory', 'Directory only', tier === 'directory')}
      </div>
      <p class="fine" id="tier-reason">${reason}</p>
    </fieldset>
    <fieldset><legend>Motion</legend>
      <div class="seg">${radio('motion', 'system', 'Follow system', motion === 'system')}${radio('motion', 'reduce', 'Reduce', motion === 'reduce')}</div>
    </fieldset>
    <fieldset><legend>Contrast</legend>
      <div class="seg">${radio('contrast', 'normal', 'Normal', contrast === 'normal')}${radio('contrast', 'high', 'High', contrast === 'high')}</div>
    </fieldset>`);
  el.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'tier') { store('tier', t.value); onTier(t.value); }
    if (t.name === 'motion') { store('motion', t.value); applyMotion(t.value); onMotion?.(); }
    if (t.name === 'contrast') { store('contrast', t.value); applyContrast(t.value); onContrast?.(); }
  });
  applyMotion(motion);
  applyContrast(contrast);
  popover('#btn-settings', el);
}

export function setTierInSettings(tier, reason) {
  const r = $(`#settings input[name="tier"][value="${tier}"]`);
  if (r) r.checked = true;
  if (reason) $('#tier-reason').textContent = reason;
}

function applyMotion(v) { document.body.classList.toggle('reduce-motion', v === 'reduce'); }
function applyContrast(v) { document.body.classList.toggle('high-contrast', v === 'high'); }

export function initHelp() {
  const el = $('#help');
  setHTML(el, html`
    <h2 id="help-title">Controls</h2>
    <table>
      <tr><td><kbd>←</kbd> <kbd>→</kbd> · <kbd>A</kbd> <kbd>D</kbd></td><td>Previous / next exhibit</td></tr>
      <tr><td><kbd>PgUp</kbd> <kbd>PgDn</kbd> · <kbd>Q</kbd> <kbd>E</kbd></td><td>Previous / next zone</td></tr>
      <tr><td><kbd>Enter</kbd> · click</td><td>Open the exhibit (Play from its panel)</td></tr>
      <tr><td><kbd>Esc</kbd></td><td>Step back: panel → zone → entrance</td></tr>
      <tr><td><kbd>↑</kbd> <kbd>↓</kbd> · <kbd>W</kbd> <kbd>S</kbd></td><td>Walk in / out</td></tr>
      <tr><td>drag · wheel</td><td>Look around · walk</td></tr>
      <tr><td>swipe · tap</td><td>Next / previous · open</td></tr>
      <tr><td>gamepad</td><td>D-pad or stick: move · A: open · B: back · LB/RB: zone</td></tr>
      <tr><td><kbd>H</kbd></td><td>Heritage corner — the BSDGames story</td></tr>
      <tr><td><kbd>/</kbd></td><td>Search (opens the Directory)</td></tr>
      <tr><td><kbd>M</kbd></td><td>Sound on / off (off by default)</td></tr>
      <tr><td><kbd>?</kbd></td><td>This help</td></tr>
    </table>
    <p class="fine">While a port is playing, all keys belong to the port. Use the <b>◂ Hall</b> tab on the left edge of the screen, or the browser's Back button, to return.</p>
    <p class="fine">The <b>Directory</b> lists all 43 programs and works without WebGL. Each zone has its own colour — see <a href="#/read/arcade-hall/docs/art-direction.md">art direction</a>.</p>`);
  popover('#btn-help', el);
}

const popovers = [];
function popover(btnSel, el) {
  const btn = $(btnSel);
  popovers.push({ btn, el });
  btn.setAttribute('aria-expanded', 'false');
  btn.addEventListener('click', (e) => { e.stopPropagation(); toggle(el); });
  el.addEventListener('click', (e) => e.stopPropagation());
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); closePopovers(); btn.focus(); } });
}
export function toggle(el, force) {
  const open = force ?? el.hidden;
  closePopovers();
  if (open) {
    el.hidden = false;
    const p = popovers.find((x) => x.el === el);
    p?.btn.setAttribute('aria-expanded', 'true');
    (el.querySelector('input:checked, a, button, input') ?? el).focus?.();
  }
}
export function closePopovers() {
  for (const p of popovers) { p.el.hidden = true; p.btn.setAttribute('aria-expanded', 'false'); }
}
export const popoverOpen = () => popovers.some((p) => !p.el.hidden);
document.addEventListener('click', () => closePopovers());
