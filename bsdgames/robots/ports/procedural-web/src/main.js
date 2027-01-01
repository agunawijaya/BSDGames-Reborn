// The host: owns the game, feeds it keys, and hands each turn to the views.
//   engine (src/engine)  -> events per turn
//   stage  (src/render)  -> the forme, animated
//   classic (classic.js) -> the original screen
//   audio  (audio.js)    -> synthesised sound
//   panels (ui/panels.js)-> setup, help, hints, override, scores, replays
// Keys are queued like a terminal's typeahead and consumed by the engine
// exactly as the original's getchar() would; the queue is flushed where the
// original calls flush_in() (level start, after a teleport).

import {
  newGame, advance, tick, arrange as arrangeGame, predictSteps, dangerMap, simClone, simStep,
  setCheat, skipLevel, setLevel, overrideActive, liveRobots, screenRows,
} from './engine/game.js';
import { frameOf, makeReplay, runReplay } from './engine/replay.js';
import { hint } from './engine/hints.js';
import { translate, keyForDelta } from './input/keymap.js';
import { Classic } from './classic.js';
import { clock } from './render/clock.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const MANUAL = params.has('manual');
if (MANUAL) { clock.manual = true; clock.t = 1000; }

// ------------------------------------------------------------- settings

const SKEY = 'robots.pied-type.settings.v1';
const reduceQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
export const settings = {
  view: 'modern', preview: true, danger: true, palette: 'standard', contrast: false, quality: 'auto', sound: false,
  reducedMotion: reduceQuery.matches, jump: false, name: 'player',
  ...(() => { try { return JSON.parse(localStorage.getItem(SKEY)) || {}; } catch { return {}; } })(),
};
if (params.get('view')) settings.view = params.get('view');
if (params.get('quality')) settings.quality = params.get('quality');
if (params.get('palette')) settings.palette = params.get('palette');
if (params.get('contrast')) settings.contrast = params.get('contrast') === '1';
if (params.get('motion')) settings.reducedMotion = params.get('motion') === 'reduce';
export function saveSettings() { try { localStorage.setItem(SKEY, JSON.stringify(settings)); } catch { /* private mode */ } }

// ------------------------------------------------------------- state

export const host = {
  game: null,
  stage: null,
  classic: null,
  audio: null,
  panels: null,
  queue: [],
  pumping: false,
  hover: null,
  hintOn: false,
  hinted: false,
  lastHint: null,
  rtTimer: 0,
  gameOver: null,
  replaying: false,
  webgl: true,
};

const classic = new Classic($('#classic'), $('#term'), $('#cursor'));
host.classic = classic;

// ------------------------------------------------------------- boot

async function boot() {
  applyBodyClasses();
  const fontReady = document.fonts ? Promise.race([
    Promise.all([document.fonts.load('64px "Alfa Slab One"', '+@*'), document.fonts.load('16px "IBM Plex Mono"'), document.fonts.load('16px "Libre Caslon Text"'), document.fonts.load('32px "Caveat"')]),
    new Promise((r) => setTimeout(r, 2500)),
  ]) : Promise.resolve();
  await fontReady;
  host.webgl = hasWebGL2();
  const quality = pickQuality();
  if (host.webgl) {
    try {
      const { Stage } = await import('./render/renderer.js');
      host.stage = new Stage($('#scene'), { quality, palette: paletteName(), reducedMotion: settings.reducedMotion });
      await host.stage.init();
      host.stage.on('crash', onCrash);
      host.stage.on('land', ({ x }) => host.audio && host.audio.land(x));
      host.stage.on('turnStart', (t) => host.audio && host.audio.turnStart(t, host.game));
      host.quality = quality;
    } catch (err) {
      console.error('WebGL stage failed, falling back to the classic view', err);
      host.stage = null;
      host.webgl = false;
    }
  }
  if (!host.webgl) { settings.view = 'classic'; document.body.classList.add('no-webgl'); }
  try {
    const { Sound } = await import('./audio.js');
    host.audio = new Sound(settings);
  } catch (err) { console.warn('audio unavailable', err); }
  try {
    const { Panels } = await import('./ui/panels.js');
    host.panels = new Panels(host, settings, { startGame, saveSettings, applySettings, setOverride, playReplay });
  } catch (err) { console.warn('panels unavailable', err); }
  bindInput();
  applySettings();
  window.addEventListener('resize', layout);
  layout();
  startGame(optionsFromUrl());
  window.__ready = true;
}

function hasWebGL2() {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

function pickQuality() {
  if (settings.quality !== 'auto') return settings.quality;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
    if (/swiftshader|llvmpipe|software|basic render/i.test(name)) return 'lite';
  } catch { /* ignore */ }
  return window.devicePixelRatio > 1.5 && Math.min(screen.width, screen.height) < 800 ? 'low' : 'high';
}

const paletteName = () => (settings.contrast ? 'contrast' : settings.palette);

function optionsFromUrl() {
  const o = {};
  if (params.get('w') === 'risky') o.safeWait = false;
  if (params.get('seed')) o.seed = Number(params.get('seed'));
  if (params.get('ai')) o.ai = params.get('ai');
  if (params.get('a')) o.startLevel = 4;
  if (params.get('t')) o.autoTeleport = true;
  if (params.get('A')) o.autoBot = true;
  if (params.get('r')) o.realTime = true;
  return o;
}

// ------------------------------------------------------------- game

export function startGame(opts = {}) {
  clearTimeout(host.rtTimer);
  const seed = opts.seed ?? ((Math.random() * 2 ** 31) >>> 0);
  // Safe wait is the page's default (owner decision 2026-09-25, ADR 005);
  // the original risky w is one option away in Setup (&w=risky in the URL).
  opts = { safeWait: true, ...opts };
  host.lastOpts = { ...opts, seed: undefined };
  host.game = newGame({ ...opts, seed, jump: settings.jump });
  host.queue.length = 0;
  host.hinted = false;
  host.gameOver = null;
  host.replaying = false;
  if (host.stage) {
    host.stage.clearDeath();
    host.stage.resetChain();
    host.stage.setPressure(host.game.level);
    if (MANUAL || settings.reducedMotion || settings.view === 'classic') host.stage.setFrame(frameOf(host.game));
    else { host.introducing = host.stage.levelTransition(frameOf(host.game), {}); showSlug(host.game, []); }
  }
  if (host.audio) host.audio.levelStart(host.game, true);
  host.panels && host.panels.onGameStart(host.game);
  $('#badge').hidden = true;
  afterChange();
  pump();
}

const auto = (g) => g.waiting || g.running || g.count > 0 || g.opts.autoBot;

export async function pump() {
  if (host.pumping || !host.game || host.replaying) return;
  host.pumping = true;
  try {
    for (let guard = 0; guard < 100000; guard++) {
      const g = host.game;
      if (g.phase !== 'play') break;
      const wasAuto = auto(g);
      const r = advance(g, () => (host.queue.length ? host.queue.shift() : null));
      noticeEvents(r.events);
      if (r.status === 'blocked') { idle(); break; }
      await showTurn(r, wasAuto || auto(g));
      if (r.status === 'over' || r.status === 'quit') break;
    }
  } finally {
    host.pumping = false;
  }
}

// Events that do not need the stage: beeps, prompts, counts.
function noticeEvents(events) {
  for (const e of events) {
    if (e.t === 'beep') {
      if (host.audio) host.audio.beep(e.why);
      classic.bell();
      toast(e.why === 'unsafeWait' ? 'Not safe to wait: a robot is next to you' : e.why === 'unsafe' ? (e.dy === 0 && e.dx === 0 ? 'Not safe to stay: a robot is next to you' : 'That square is covered — a robot would reach you') : `Unknown command ${JSON.stringify(String.fromCharCode(e.c))}`);
    } else if (e.t === 'prompt') {
      if (e.text) toast(`${e.text}  y / n`, 60000); else hideToast();
    } else if (e.t === 'countDropped') {
      toast('Run blocked: the rest of the count is dropped (the original would hang here)');
    } else if (e.t === 'waitStop') {
      toast('Wait stopped: a robot is about to reach you — your move');
    }
  }
}

async function showTurn(r, isAuto) {
  const g = host.game;
  const ev = r.events;
  const after = frameOf(g);
  const speed = speedFor(isAuto);
  const tp = ev.find((e) => e.t === 'teleport');
  if (tp) host.queue.length = 0; // flush_in() after a teleport (move.c:185)
  updateClassic(tp ? { y: 22, x: 62, text: 'Teleport!' } : null);
  if (host.audio) host.audio.turn(ev, g, speed);
  announce(ev, g);
  const rob = ev.find((e) => e.t === 'robots');
  if (rob && !rob.killed) host.stage && host.stage.resetChain();
  if (host.stage && settings.view !== 'classic') {
    await host.stage.playTurn({ events: ev, speed, turn: g.turn });
  } else if (!(isAuto && g.opts.jump)) {
    await wait(tp ? 1000 : isAuto ? 90 : 0); // the original sleeps 1 s on a teleport
  }
  const clear = ev.find((e) => e.t === 'levelClear');
  const over = ev.find((e) => e.t === 'gameOver');
  if (clear) await levelChange(ev, after);
  if (over) await death(over, after, ev);
  if (!clear && !over && tp && host.stage) host.stage.setFrame(after, { keepStains: true });
  afterChange();
}

function speedFor(isAuto) {
  const g = host.game;
  if (isAuto && g.opts.jump) return 0.12;
  let s = isAuto ? 0.55 : 1;
  if (host.queue.length >= 2) s *= 0.5;
  if (settings.reducedMotion) s *= 0.8;
  return s;
}

async function levelChange(ev, after) {
  const bonus = ev.filter((e) => e.t === 'bonus');
  const lv = ev.find((e) => e.t === 'level');
  host.queue.length = 0; // flush_in() at the start of play_level
  if (host.audio) host.audio.levelClear(bonus);
  showSlug(host.game, bonus);
  if (host.stage && settings.view !== 'classic') {
    await host.stage.levelTransition(after, { reducedMotion: settings.reducedMotion });
  } else if (host.stage) { host.stage.setPressure(lv.level); host.stage.setFrame(after); }
  if (host.audio) host.audio.levelStart(host.game, false);
}

async function death(over, after, ev = []) {
  host.queue.length = 0;
  clearTimeout(host.rtTimer);
  if (host.audio) host.audio.death(settings.reducedMotion);
  const g = host.game;
  host.gameOver = { score: g.score, level: over.level, at: over.at };
  const rob = ev.find((e) => e.t === 'robots');
  const killers = rob ? rob.moves.filter((m) => m.fate === 'kill').map((m) => m.from) : [];
  if (host.stage) {
    const { printProof, printBite, FONT_TYPE } = await import('./render/renderer.js');
    host.lastProof = printProof({ ...after, epitaph: over.at }, {
      font: FONT_TYPE, pal: host.stage.pencil, cheated: g.cheated,
      meta: `level ${over.level} · score ${g.score} · seed ${g.opts.seed}${g.opts.ai !== 'classic' ? ' · ' + g.opts.ai : ''}`,
    });
    const bite = printBite({ ...after, epitaph: over.at }, { font: FONT_TYPE });
    if (settings.view !== 'classic') await host.stage.death(over, killers, host.lastProof, { reducedMotion: settings.reducedMotion, bite });
  }
  if (host.panels) host.panels.gameOver(g, over);
  else toast(`AARRrrgghhhh....  Score ${g.score}. Another game? y / n`, 60000);
}

function idle() {
  afterChange();
  const g = host.game;
  clearTimeout(host.rtTimer);
  if (g.opts.realTime && g.phase === 'play') {
    host.rtTimer = setTimeout(async () => {
      if (host.pumping || host.game !== g || g.phase !== 'play') return;
      const r = tick(g);
      if (r.ignored) return;
      host.pumping = true;
      try { await showTurn(r, false); } finally { host.pumping = false; }
      pump();
    }, 3000);
  }
}

function afterChange() {
  updateHud();
  updateClassic();
  refreshOverlay();
  if (host.panels) host.panels.refresh(host.game);
}

// ------------------------------------------------------------- views

function updateClassic(overlay = null) {
  if (settings.view === 'modern' && host.webgl) return;
  const g = host.game;
  if (!g) return;
  let rows = screenRows(g);
  if (host.gameOver && host.panels && host.panels.classicScores) rows = host.panels.classicScores(rows);
  // curses leaves the cursor on you while get_move waits for a key
  classic.show(rows, { y: g.scr.y, x: g.scr.x, visible: g.phase === 'play' && g.awaitingKey }, overlay);
}

function refreshOverlay() {
  const st = host.stage, g = host.game;
  if (!st || !g) return;
  if (g.phase !== 'play') { st.setOverlay(null); return; }
  let py = g.my.y, px = g.my.x;
  if (host.hover) { py = host.hover.y; px = host.hover.x; }
  const o = { from: { ...g.my } };
  if (settings.danger) o.danger = dangerMap(g);
  if (settings.preview) {
    o.pred = predictSteps(g, py, px);
    const n = g.cheats.revealTurns;
    if (n > 0) {
      const sim = simClone(g);
      sim.my.y = py; sim.my.x = px;
      simStep(sim, 0, 0, { checked: false });
      o.reveal = [];
      for (let k = 1; k < n + 1 && sim.numRobots > 0 && !sim.dead; k++) {
        const p = predictSteps(sim, sim.my.y, sim.my.x);
        o.reveal.push(p);
        simStep(sim, 0, 0, { checked: false });
      }
    }
  }
  if (host.hintOn) {
    host.lastHint = hint(g);
    if (host.lastHint && host.lastHint.bait) o.bait = host.lastHint.bait;
    host.hinted = true;
  }
  st.setOverlay(o);
}

function updateHud() {
  const g = host.game;
  if (!g) return;
  const lv = g.phase === 'over' ? g.level - 1 : g.level;
  $('#f-level').textContent = `Level ${lv}`;
  $('#f-robots').textContent = `${g.numRobots} robot${g.numRobots === 1 ? '' : 's'}`;
  $('#f-score').textContent = `Score ${g.score}`;
  $('#f-wait').textContent = g.phase !== 'play' ? '' : g.waiting ? `waiting · bonus ${g.waitBonus}` : g.waitBonus ? `bonus ${g.waitBonus}` : '';
  $('#f-count').textContent = g.gm === 'digits' || (g.count > 0 && !host.pumping) ? `${g.count}_` : '';
  const tags = [];
  if (g.opts.ai !== 'classic') tags.push(g.opts.ai === 'hunter' ? 'Hunter-killer' : 'Coordinated');
  if (g.opts.startLevel > 1) tags.push('-a');
  if (g.opts.autoTeleport) tags.push('-t');
  if (g.opts.realTime) tags.push('-r');
  if (g.opts.autoBot) tags.push('auto-bot');
  if (!g.opts.safeWait) tags.push('original w');
  tags.push(`seed ${g.opts.seed}`);
  $('#f-mode').textContent = tags.join(' · ');
  $('#badge').hidden = !overrideActive(g);
}

function applyBodyClasses() {
  const b = document.body;
  b.classList.remove('view-modern', 'view-classic', 'view-split');
  b.classList.add(`view-${host.webgl === false ? 'classic' : settings.view}`);
  b.classList.toggle('hc', settings.contrast);
  b.classList.toggle('pal-colorblind', settings.palette === 'colorblind');
}

export function applySettings() {
  applyBodyClasses();
  if (host.stage) {
    host.stage.setPalette(paletteName());
    host.stage.setReducedMotion(settings.reducedMotion);
  }
  if (host.audio) host.audio.setEnabled(settings.sound);
  const vb = $('#b-view');
  vb.textContent = { modern: 'Modern', classic: 'Classic', split: 'Split' }[settings.view];
  $('#b-preview').setAttribute('aria-pressed', String(settings.preview));
  $('#b-sound').setAttribute('aria-pressed', String(settings.sound));
  $('#b-sound').textContent = settings.sound ? 'Sound on' : 'Sound off';
  layout();
  afterChange();
}

function layout() {
  const box = $('#classic');
  const w = window.innerWidth, h = window.innerHeight;
  if (settings.view === 'classic' || !host.webgl) classic.fit(Math.min(w - 24, 1400), h - 110);
  else if (settings.view === 'split') classic.fit(w - 24, h * 0.43 - 56);
  if (host.stage) {
    host.stage.margins = settings.view === 'split' ? { top: 6, bottom: 6 } : { top: 52, bottom: 46 };
    host.stage.resize();
  }
  box.style.transform = settings.view === 'classic' ? 'translate(-50%, -50%)' : settings.view === 'split' ? 'translateX(-50%)' : '';
  updateClassic();
}

// ------------------------------------------------------------- input

function bindInput() {
  window.addEventListener('keydown', onKey);
  const cv = $('#scene');
  cv.addEventListener('pointermove', (e) => {
    const g = host.game;
    if (!host.stage || !g || g.phase !== 'play') return;
    const c = host.stage.pick(e.clientX, e.clientY);
    const near = c && Math.max(Math.abs(c.y - g.my.y), Math.abs(c.x - g.my.x)) <= 1 ? c : null;
    if ((near && (!host.hover || near.y !== host.hover.y || near.x !== host.hover.x)) || (!near && host.hover)) {
      host.hover = near;
      if (!host.pumping) refreshOverlay();
    }
  });
  cv.addEventListener('pointerleave', () => { if (host.hover) { host.hover = null; refreshOverlay(); } });
  cv.addEventListener('click', (e) => {
    const g = host.game;
    if (!host.stage || !g || g.phase !== 'play') return;
    const c = host.stage.pick(e.clientX, e.clientY);
    if (!c) return;
    const k = keyForDelta(c.y - g.my.y, c.x - g.my.x);
    if (k) feed(k.charCodeAt(0));
  });
  for (const b of document.querySelectorAll('[data-key]')) b.addEventListener('click', () => feed(b.dataset.key.charCodeAt(0)));
  $('#b-view').addEventListener('click', () => ui('view'));
  $('#b-preview').addEventListener('click', () => ui('preview'));
  $('#b-sound').addEventListener('click', () => ui('mute'));
  $('#b-help').addEventListener('click', () => ui('help'));
  $('#b-hint').addEventListener('click', () => ui('hints'));
  $('#b-override').addEventListener('click', () => ui('override'));
  $('#b-new').addEventListener('click', () => host.panels && host.panels.open('setup'));
  $('#b-settings').addEventListener('click', () => host.panels && host.panels.open('settings'));
}

function onKey(e) {
  if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  const panelOpen = host.panels ? host.panels.isOpen() : false;
  const t = translate(e, { panelOpen });
  if (!t) return;
  if (host.panels && host.panels.captures(e)) return;
  e.preventDefault();
  if (host.audio) host.audio.unlock();
  if (t.ui) { ui(t.ui); return; }
  if (host.stage && host.stage.dying) { host.stage.hurry(); return; }
  if (host.gameOver) {
    if (t.game === 121 || t.game === 89) startGame(host.lastOpts || {}); // y: another game
    else if (t.game === 110 || t.game === 78 || t.game === 113) host.panels && host.panels.open('setup');
    return;
  }
  feed(t.game);
}

export function feed(byte) {
  const g = host.game;
  if (!g || g.phase !== 'play' || host.replaying) return;
  if (host.queue.length < 24) host.queue.push(byte);
  if (host.stage && host.stage.animating && host.queue.length > 1) host.stage.hurry();
  pump();
}

function ui(action) {
  switch (action) {
    case 'view': {
      const order = host.webgl ? ['modern', 'classic', 'split'] : ['classic'];
      settings.view = order[(order.indexOf(settings.view) + 1) % order.length];
      saveSettings();
      applySettings();
      break;
    }
    case 'preview': settings.preview = !settings.preview; saveSettings(); applySettings(); break;
    case 'mute': settings.sound = !settings.sound; saveSettings(); applySettings(); if (settings.sound && host.audio) host.audio.unlock(); break;
    case 'hints': host.hintOn = !host.hintOn; $('#b-hint').setAttribute('aria-pressed', String(host.hintOn)); host.panels && host.panels.toggle('hints', host.hintOn); refreshOverlay(); break;
    case 'override': host.panels && host.panels.toggle('override'); break;
    case 'help': host.panels && host.panels.toggle('help'); break;
    case 'status': announceStatus(); break;
    case 'close': host.panels && host.panels.closeAll(); if (host.hintOn) ui('hints'); break;
  }
}

// ------------------------------------------------------------- override

function setOverride(key, value) {
  const g = host.game;
  if (!g || g.phase !== 'play') return;
  if (key === 'skipLevel' || key === 'setLevel') {
    const r = key === 'skipLevel' ? skipLevel(g) : setLevel(g, value);
    if (host.stage) host.stage.setFrame(frameOf(g));
    host.queue.length = 0;
    if (r && r.status === 'over') death(r.events.find((e) => e.t === 'gameOver'), frameOf(g));
  } else setCheat(g, key, value);
  afterChange();
}

// ------------------------------------------------------------- replays

async function playReplay(rep) {
  if (!rep) return;
  host.replaying = true;
  clearTimeout(host.rtTimer);
  if (host.panels) host.panels.replayViewer(runReplay(rep), rep);
}

// ------------------------------------------------------------- feedback

// The level card: a slug of type set above the forme while it is re-set.
let slugTimer = 0;
function showSlug(g, bonus) {
  const el = $('#slug');
  if (!el) return;
  const n = g.numRobots;
  el.innerHTML = `<span class="lv">Level ${g.level}</span><span class="n">${n} robots</span>` +
    bonus.map((b) => `<span class="b">${b.kind === 'wait' ? 'Wait' : 'Advance'} bonus +${b.amount}</span>`).join('') +
    (n >= 40 ? '<span class="full">full forme</span>' : '');
  el.classList.add('on');
  clearTimeout(slugTimer);
  slugTimer = setTimeout(() => el.classList.remove('on'), settings.reducedMotion ? 1400 : 2200);
}

let toastTimer = 0;
export function toast(text, ms = 1800) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), ms);
}
function hideToast() { $('#toast').classList.remove('on'); }

let comboTimer = 0;
function onCrash(evt) {
  const { chain, at } = evt;
  const el = $('#combo');
  if (chain >= 2) {
    el.innerHTML = `×${chain}${chain >= 6 ? '<small>stet!</small>' : ''}`;
    el.style.left = `${at.x}px`;
    el.style.top = `${at.y}px`;
    el.classList.add('on');
    clearTimeout(comboTimer);
    comboTimer = setTimeout(() => el.classList.remove('on'), 1300);
  }
  if (host.audio) host.audio.crash(evt);
}

function announce(ev, g) {
  const parts = [];
  const mv = ev.find((e) => e.t === 'move');
  if (mv) parts.push(`moved ${dirName(mv.to.y - mv.from.y, mv.to.x - mv.from.x)}`);
  if (ev.some((e) => e.t === 'teleport')) parts.push('teleported');
  const rob = ev.find((e) => e.t === 'robots');
  if (rob && rob.killed) parts.push(`${rob.killed} robot${rob.killed > 1 ? 's' : ''} crashed`);
  if (ev.some((e) => e.t === 'levelClear')) parts.push('level cleared');
  if (ev.some((e) => e.t === 'gameOver')) parts.push('a robot got you');
  if (parts.length) $('#live').textContent = `${parts.join(', ')}. ${g.numRobots} left, score ${g.score}.`;
}

function dirName(dy, dx) {
  return { '-1,-1': 'up-left', '-1,0': 'up', '-1,1': 'up-right', '0,-1': 'left', '0,1': 'right', '1,-1': 'down-left', '1,0': 'down', '1,1': 'down-right' }[`${dy},${dx}`] || 'nowhere';
}

function announceStatus() {
  const g = host.game;
  if (!g) return;
  const rs = liveRobots(g).map((r) => ({ ...r, d: Math.max(Math.abs(r.y - g.my.y), Math.abs(r.x - g.my.x)) })).sort((a, b) => a.d - b.d).slice(0, 3);
  const txt = `Level ${g.level}, ${g.numRobots} robots, score ${g.score}. You are at row ${g.my.y}, column ${g.my.x}. ` +
    rs.map((r) => `A robot ${r.d} square${r.d > 1 ? 's' : ''} ${dirName(Math.sign(r.y - g.my.y), Math.sign(r.x - g.my.x))}`).join('. ') + '.';
  $('#live').textContent = txt;
  toast(txt, 4000);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------- test hooks

window.__robots = {
  host, settings, clock, startGame, feed, pump, frameOf, makeReplay, runReplay,
  arrange(spec) {
    arrangeGame(host.game, spec);
    if (host.stage) host.stage.setFrame(frameOf(host.game));
    afterChange();
  },
  keys(str) { for (const c of str) host.queue.push(c.charCodeAt(0)); return pump(); },
  // advance one engine turn without waiting for the animation (screenshots)
  turnNoWait(str) {
    for (const c of str) host.queue.push(c.charCodeAt(0));
    const g = host.game;
    const r = advance(g, () => (host.queue.length ? host.queue.shift() : null));
    noticeEvents(r.events);
    if (r.status !== 'blocked' && host.stage) return host.stage.playTurn({ events: r.events, speed: 1, turn: g.turn });
    return null;
  },
  step(ms) { if (host.stage) host.stage.step(ms); },
  setView(v) { settings.view = v; applySettings(); },
  ui,
  refresh: afterChange,
};

boot();
