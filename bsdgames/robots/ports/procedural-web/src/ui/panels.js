// Panels: sheets of proof paper over the composing room.
//   setup     — a new game: AI mode, the original's flags (-a -t -r -j -A),
//               the safe-wait extension, a seed; high scores and replays
//   settings  — view, preview, danger hatching, palettes, contrast, motion,
//               quality, sound, your name
//   help      — keys, rules, scoring, the printer's words used here
//   hints     — the backtick panel (port ADR 006, first layer)
//   override  — the second layer: flags that bend the rules; cheated games
//               are stamped and never recorded
//   gameover  — the proof, the score, the table, "Another game?"
//   replay    — the viewer: play, pause, step, scrub
import { hint } from '../engine/hints.js';
import { makeReplay } from '../engine/replay.js';
import { insertScore, parseTable, classicTableLines, qualifies } from '../engine/scores.js';
import { overrideActive } from '../engine/game.js';

const SCORES = 'robots.pied-type.scores.v1';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const AI_NAME = { classic: 'Classic', coordinated: 'Coordinated', hunter: 'Hunter-killer' };

export class Panels {
  constructor(host, settings, api) {
    this.host = host;
    this.settings = settings;
    this.api = api;
    this.root = document.getElementById('panels');
    this.open_ = new Set();
    this.els = {};
    this.table = this.loadScores();
    this.setupOpts = { ai: 'classic', startLevel: 1, autoTeleport: false, realTime: false, riskyWait: false, autoBot: false, seed: '' };
  }

  // ------------------------------------------------------------ plumbing

  loadScores() { try { return parseTable(localStorage.getItem(SCORES) || '[]'); } catch { return []; } }
  saveScores() { try { localStorage.setItem(SCORES, JSON.stringify(this.table)); } catch { /* full or private */ } }

  el(name, cls, html) {
    let e = this.els[name];
    if (!e) {
      e = document.createElement('section');
      e.className = `panel ${cls}`;
      e.setAttribute('role', 'dialog');
      e.setAttribute('aria-label', name);
      e.hidden = true;
      this.root.appendChild(e);
      this.els[name] = e;
    }
    if (html !== undefined) e.innerHTML = `<button class="close" aria-label="Close" data-close>×</button>${html}`;
    e.querySelectorAll('[data-close]').forEach((b) => { b.onclick = () => this.close(name); });
    return e;
  }

  isOpen() { return this.open_.size > 0; }
  captures() { return false; }

  open(name) {
    const render = this[`render_${name}`];
    if (!render) return;
    if (name === 'setup') this.close('gameover');
    render.call(this);
    this.els[name].hidden = false;
    this.open_.add(name);
    const f = this.els[name].querySelector('[autofocus], button.primary');
    if (f && name !== 'hints' && name !== 'override') f.focus();
  }

  close(name) {
    const e = this.els[name];
    if (e) e.hidden = true;
    this.open_.delete(name);
    // closing the game-over strip also takes the proof off the forme
    if (name === 'gameover' && this.host.stage) this.host.stage.clearDeath({ keepKnock: true });
    if (name === 'hints' && this.host.hintOn) { this.host.hintOn = false; document.getElementById('b-hint').setAttribute('aria-pressed', 'false'); this.api.applySettings(); }
    if (name === 'override') document.getElementById('b-override').setAttribute('aria-pressed', 'false');
    if (name === 'replay') this.stopReplay();
  }

  toggle(name, force) {
    const on = force ?? !this.open_.has(name);
    if (on) this.open(name); else this.close(name);
    if (name === 'override') document.getElementById('b-override').setAttribute('aria-pressed', String(on));
  }

  closeAll() { for (const n of [...this.open_]) this.close(n); }

  onGameStart() {
    this.close('gameover');
    this.close('setup');
    this.refresh(this.host.game);
  }

  refresh(g) {
    if (this.open_.has('hints')) this.render_hints();
    if (this.open_.has('override')) this.render_override();
  }

  // ------------------------------------------------------------ setup

  render_setup() {
    const o = this.setupOpts;
    const row = (k, label, note) => `<label><input type="checkbox" data-opt="${k}" ${o[k] ? 'checked' : ''}> ${label}</label>${note ? `<span class="note">${note}</span>` : ''}`;
    const e = this.el('setup', 'center', `
      <h2>Set a new forme</h2>
      <h3>Robots</h3>
      <div class="row">${Object.entries(AI_NAME).map(([k, v]) => `<label><input type="radio" name="ai" value="${k}" ${o.ai === k ? 'checked' : ''}> ${v}</label>`).join('')}</div>
      <p class="note">Classic is the original's two lines of AI. Coordinated robots sidestep scrap (crash them into each other). Hunter-killer: the farthest robot wears a brass band and takes two steps.</p>
      <h3>The original's options</h3>
      <div class="row"><label><input type="checkbox" data-opt="advance" ${o.startLevel > 1 ? 'checked' : ''}> <kbd>-a</kbd> start on level 4 (+600 when you clear it)</label></div>
      <div class="row">${row('autoTeleport', '<kbd>-t</kbd> teleport automatically when trapped')}</div>
      <div class="row">${row('realTime', '<kbd>-r</kbd> real time: robots step after 3 s without a key')}</div>
      <div class="row">${row('autoBot', '<kbd>-A</kbd> watch the auto-bot play')}</div>
      <div class="row"><label><input type="checkbox" data-set="jump" ${this.settings.jump ? 'checked' : ''}> <kbd>-j</kbd> jump: don't animate runs, counts and waits</label></div>
      <h3>Wait (<kbd>w</kbd>)</h3>
      <div class="row">${row('riskyWait', 'Original <kbd>w</kbd>: never stops — you die if a robot reaches you (the 1984 rule)')}</div>
      <p class="note">Off: <kbd>w</kbd> stops by itself just before a robot can reach you (this port's default). The robots still crash and the wait bonus still counts.</p>
      <div class="row"><label>Seed <input id="seed" type="text" inputmode="numeric" size="11" placeholder="random" value="${esc(o.seed)}"></label><span class="note">seed N = <code>srand(N)</code> in the original C</span></div>
      <div class="row"><button class="primary" id="go">Start</button> <button data-close>Cancel</button></div>
      ${this.scoresHtml()}`);
    e.querySelectorAll('input[name=ai]').forEach((r) => { r.onchange = () => { o.ai = r.value; }; });
    e.querySelectorAll('[data-opt]').forEach((c) => {
      c.onchange = () => { if (c.dataset.opt === 'advance') o.startLevel = c.checked ? 4 : 1; else o[c.dataset.opt] = c.checked; };
    });
    e.querySelector('[data-set=jump]').onchange = (ev) => { this.settings.jump = ev.target.checked; this.api.saveSettings(); };
    e.querySelector('#seed').oninput = (ev) => { o.seed = ev.target.value.replace(/\D/g, ''); };
    e.querySelector('#go').onclick = () => this.start();
    this.bindReplays(e);
  }

  start() {
    const o = this.setupOpts;
    const opts = { ai: o.ai, startLevel: o.startLevel, autoTeleport: o.autoTeleport, realTime: o.realTime, safeWait: !o.riskyWait, autoBot: o.autoBot };
    if (o.seed !== '') opts.seed = Number(o.seed) >>> 0;
    this.close('setup');
    this.api.startGame(opts);
  }

  scoresHtml(highlight = -1) {
    if (!this.table.length) return '<h3>High scores</h3><p class="note">None yet. Scores of games that used the Override are never recorded.</p>';
    return `<h3>High scores</h3><table><tr><th>#</th><th>Score</th><th>Name</th><th>Level</th><th>Mode</th><th></th></tr>${this.table.map((s, i) => `
      <tr${i === highlight ? ' style="background:#b8322a22"' : ''}><td>${i + 1}</td><td><b>${s.score}</b></td><td>${esc(s.name || 'player')}${s.hinted ? ' <span class="tag" title="used the hint panel">✎</span>' : ''}</td><td>${s.level}</td>
      <td>${esc(this.modeTag(s))}</td><td>${s.replay ? `<button data-replay="${i}" title="Watch this game">▶</button>` : ''}</td></tr>`).join('')}</table>
      <p class="note">Level is the level you died on (the original records one more — see the diff log).</p>`;
  }

  modeTag(s) {
    const t = [AI_NAME[s.ai] || 'Classic'];
    if (s.advance) t.push('-a');
    if (s.autoTeleport) t.push('-t');
    if (s.realTime) t.push('-r');
    if (s.autoBot) t.push('auto-bot');
    if (s.safeWait === false) t.push('original w');
    return t.join(' ');
  }

  bindReplays(e) {
    e.querySelectorAll('[data-replay]').forEach((b) => { b.onclick = () => { const s = this.table[+b.dataset.replay]; this.closeAll(); this.close('gameover'); this.api.playReplay(s.replay); }; });
  }

  // ------------------------------------------------------------ settings

  render_settings() {
    const s = this.settings;
    const chk = (k, label) => `<label><input type="checkbox" data-s="${k}" ${s[k] ? 'checked' : ''}> ${label}</label>`;
    const e = this.el('settings', 'side', `
      <h2>Settings</h2>
      <h3>View</h3>
      <div class="row">${['modern', 'classic', 'split'].map((v) => `<label><input type="radio" name="view" value="${v}" ${s.view === v ? 'checked' : ''} ${!this.host.webgl && v !== 'classic' ? 'disabled' : ''}> ${v}</label>`).join('')}</div>
      <div class="row">${chk('preview', 'Next-turn preview (pencil ghosts)')}</div>
      <div class="row">${chk('danger', 'Danger hatching (squares a robot reaches)')}</div>
      <h3>Accessibility</h3>
      <div class="row"><label><input type="radio" name="pal" value="standard" ${s.palette === 'standard' ? 'checked' : ''}> Standard inks</label>
      <label><input type="radio" name="pal" value="colorblind" ${s.palette === 'colorblind' ? 'checked' : ''}> Colour-blind safe (Okabe–Ito)</label></div>
      <div class="row">${chk('contrast', 'High contrast')}</div>
      <div class="row">${chk('reducedMotion', 'Reduce motion')}</div>
      <p class="note">Press <kbd>s</kbd> any time to hear where the nearest robots are (screen readers).</p>
      <h3>Quality</h3>
      <div class="row">${['auto', 'high', 'low', 'lite'].map((q) => `<label><input type="radio" name="q" value="${q}" ${s.quality === q ? 'checked' : ''}> ${q}</label>`).join('')}</div>
      <p class="note">Now: ${esc(this.host.quality || 'text')}. A change reloads the page.</p>
      <h3>Sound</h3>
      <div class="row">${chk('sound', 'Sound (synthesised, starts muted)')}</div>
      <h3>Your name</h3>
      <div class="row"><input id="pname" type="text" maxlength="8" value="${esc(s.name)}"> <span class="note">8 letters, like the original's score file</span></div>`);
    e.querySelectorAll('[data-s]').forEach((c) => { c.onchange = () => { s[c.dataset.s] = c.checked; this.api.saveSettings(); this.api.applySettings(); }; });
    e.querySelectorAll('input[name=view]').forEach((r) => { r.onchange = () => { s.view = r.value; this.api.saveSettings(); this.api.applySettings(); }; });
    e.querySelectorAll('input[name=pal]').forEach((r) => { r.onchange = () => { s.palette = r.value; this.api.saveSettings(); this.api.applySettings(); }; });
    e.querySelectorAll('input[name=q]').forEach((r) => { r.onchange = () => { s.quality = r.value; this.api.saveSettings(); location.reload(); }; });
    e.querySelector('#pname').oninput = (ev) => { s.name = ev.target.value.slice(0, 8) || 'player'; this.api.saveSettings(); };
  }

  // ------------------------------------------------------------ help

  render_help() {
    this.el('help', 'center', `
      <h2>robots — set in wood &amp; lead</h2>
      <p>The robots want you dead but have no brains: every turn each one takes one step straight at you. Two robots on one square wreck each other into a heap of scrap, and a robot that walks into scrap is scrap. You have no weapon — only your feet, a random teleporter, and their stupidity.</p>
      <h3>Keys (the original's)</h3>
      <table>
        <tr><td><kbd>y</kbd> <kbd>k</kbd> <kbd>u</kbd> / <kbd>h</kbd> <kbd>l</kbd> / <kbd>b</kbd> <kbd>j</kbd> <kbd>n</kbd></td><td>step (arrows, numpad, Home/End/PgUp/PgDn, or click a square next to you)</td></tr>
        <tr><td><kbd>.</kbd> or space</td><td>stay one turn</td></tr>
        <tr><td><kbd>H J K L Y U B N</kbd></td><td>run until something is in the way (Shift + arrow / numpad)</td></tr>
        <tr><td><kbd>&gt;</kbd></td><td>stay put until a robot is next to you</td></tr>
        <tr><td><kbd>t</kbd></td><td>teleport to a random empty square — it may be next to a robot</td></tr>
        <tr><td><kbd>w</kbd></td><td>stop moving and let the robots come until the level is clear; +1 bonus per robot that dies while you wait. It stops by itself just before a robot can reach you (in the original it never stops — choose <i>Original w</i> in Setup)</td></tr>
        <tr><td><kbd>5l</kbd></td><td>a count repeats a command</td></tr>
        <tr><td><kbd>q</kbd></td><td>quit (asks first; a quit game is not scored)</td></tr>
      </table>
      <p class="note">The program saves you from typos: a move is refused if a robot could reach the square. Only teleporting (and the original <kbd>w</kbd>) can kill you.</p>
      <h3>This port's keys</h3>
      <table>
        <tr><td><kbd>v</kbd></td><td>view: modern / classic / split</td><td><kbd>p</kbd></td><td>preview</td></tr>
        <tr><td><kbd>\`</kbd></td><td>hints</td><td><kbd>\\</kbd></td><td>Override</td></tr>
        <tr><td><kbd>m</kbd></td><td>sound</td><td><kbd>s</kbd></td><td>speak the situation</td></tr>
        <tr><td><kbd>?</kbd></td><td>this help</td><td><kbd>Esc</kbd></td><td>close a panel</td></tr>
      </table>
      <h3>Scoring</h3>
      <p>10 per robot. Wait bonus: +1 per robot that died while you waited (10 % of its 10 points), paid when you clear the level. <kbd>-a</kbd>: +600 when you clear level 4. Level N has min(10 N, 40) robots.</p>
      <h3>On the forme</h3>
      <p class="note">Pencil ghosts show where each robot steps next; cross-hatching marks squares a robot reaches; red-pencil rings are crashes the next turn will cause; the blue path is the hint's bait. <i>Pied type</i> is spilled, jumbled type — the heaps. <i>Deleatur</i> is the proofreader's delete mark.</p>
      <p class="note">Original <code>robots</code> by Ken Arnold (1980s BSD); auto-bot by Christos Zoulas. Source: github.com/vattam/BSDGames. This port: every pixel and sound is made by code.</p>`);
  }

  // ------------------------------------------------------------ hints

  render_hints() {
    const g = this.host.game;
    const h = g && g.phase === 'play' ? (this.host.lastHint || hint(g)) : null;
    const e = this.el('hints', 'left', h ? `
      <h2>Hint</h2>
      <div class="advice ${h.advice.tone}">${esc(h.advice.text)}</div>
      ${h.bait ? `<p>Bait: walk <kbd>${esc(h.bait.path)}</kbd> to the blue circle — ${h.bait.kills} robot${h.bait.kills > 1 ? 's' : ''} crash on the way.</p>` : ''}
      <h3>Forecasts</h3>
      <table>
        <tr><td><kbd>w</kbd></td><td>${h.wait.outcome === 'clear' ? `clears the level in ${h.wait.turns} turns, bonus +${h.wait.bonus}` : h.wait.outcome === 'death' ? `<b class="cheat">you die</b> in ${h.wait.turns} turn${h.wait.turns > 1 ? 's' : ''} (${h.wait.kills} crash first)` : h.wait.outcome === 'stops' ? `robots advance ${h.wait.turns} turn${h.wait.turns === 1 ? '' : 's'}${h.wait.kills ? ` (${h.wait.kills} crash)` : ''}, then it stops` : h.wait.outcome === 'refused' ? 'refused: a robot is next to you' : 'never ends'}</td></tr>
        <tr><td><kbd>&gt;</kbd></td><td>${h.stand.turns} turn${h.stand.turns === 1 ? '' : 's'} before a robot is next to you${h.stand.kills ? `, ${h.stand.kills} crash meanwhile` : ''}</td></tr>
        <tr><td><kbd>t</kbd></td><td>${Math.round(h.teleportRisk * 100)} % chance to land where a robot reaches you</td></tr>
      </table>
      <h3>Moves</h3>
      <p>${h.options.map((o) => `<kbd title="${o.legal ? `${o.planKills} crash in the best plan` : 'refused'}" style="${o.legal ? '' : 'opacity:0.35;text-decoration:line-through'}">${esc(o.key)}</kbd>`).join(' ')}</p>
      <p class="note">Hints read the robots' certain future; they never change the game. Scores keep a small ✎.</p>` : '<h2>Hint</h2><p>No game in play.</p>');
    return e;
  }

  // ------------------------------------------------------------ override

  render_override() {
    const g = this.host.game;
    const c = g ? g.cheats : {};
    const flag = (k, label, note) => `<div class="row"><label><input type="checkbox" data-c="${k}" ${c[k] ? 'checked' : ''}> ${label}</label> <span class="note">${note}</span></div>`;
    const e = this.el('override', 'side', `
      <h2 class="cheat">Override</h2>
      <p class="note">Anything here stamps the game <b>CHEATED</b>: it is never recorded as a high score or a replay.</p>
      ${flag('invulnerable', 'Invulnerable', 'a robot that would land on you stays put')}
      ${flag('safeTeleport', 'Safe teleports', 'never land within a robot\'s reach')}
      ${flag('freezeRobots', 'Freeze robots', 'they stop moving')}
      <div class="row"><label>Reveal next <input type="number" id="reveal" min="0" max="9" value="${c.revealTurns || 0}" style="width:3em"> turns</label> <span class="note">pencil paths if you stand still</span></div>
      <div class="row"><button id="skip">Skip level</button> <label>Level <input type="number" id="lvl" min="1" max="99" value="${g ? g.level : 1}" style="width:3.5em"></label> <button id="setlvl">Set</button></div>
      ${g && g.cheated ? '<p class="cheat"><b>This game is cheated.</b></p>' : ''}`);
    e.querySelectorAll('[data-c]').forEach((x) => { x.onchange = () => this.api.setOverride(x.dataset.c, x.checked); });
    e.querySelector('#reveal').onchange = (ev) => this.api.setOverride('revealTurns', Number(ev.target.value));
    e.querySelector('#skip').onclick = () => this.api.setOverride('skipLevel');
    e.querySelector('#setlvl').onclick = () => this.api.setOverride('setLevel', Number(e.querySelector('#lvl').value));
    return e;
  }

  // ------------------------------------------------------------ game over

  gameOver(g, over) {
    const cheated = g.cheated || overrideActive(g);
    let rank = -1;
    const flags = { ai: g.opts.ai, advance: g.opts.startLevel > 1, autoTeleport: g.opts.autoTeleport, realTime: g.opts.realTime, autoBot: g.opts.autoBot, safeWait: g.opts.safeWait };
    if (!cheated && qualifies(this.table, g.score)) {
      const entry = { name: this.settings.name || 'player', score: g.score, level: over.level, date: Date.now(), seed: g.opts.seed, hinted: !!this.host.hinted, ...flags, replay: makeReplay(g) };
      const r = insertScore(this.table, entry);
      this.table = r.table;
      rank = r.rank;
      this.saveScores();
    }
    this.lastRank = rank;
    this.lastReplay = cheated ? null : makeReplay(g);
    const proofInPanel = !this.host.stage || this.settings.view === 'classic';
    const e = this.el('gameover', 'bottom', `
      <div class="row" style="justify-content:space-between"><h2 style="margin:0">Score ${g.score}</h2>
      <span>level ${over.level}${rank >= 0 ? ` · <b>#${rank + 1}</b> on the table` : ''}${cheated ? ' · <b class="cheat">CHEATED — not recorded</b>' : ''}</span></div>
      <div id="proofbox"></div>
      <div class="row"><button class="primary" id="again">Another game? <kbd>y</kbd></button><button id="setupbtn">Setup <kbd>n</kbd></button>
      ${this.host.lastProof ? '<button id="keep">Keep the proof</button>' : ''}${this.lastReplay ? '<button id="watch">Watch the replay</button>' : ''}</div>
      <details ${rank >= 0 ? 'open' : ''}><summary>High scores</summary>${this.scoresHtml(rank)}</details>`);
    const box = e.querySelector('#proofbox');
    if (this.host.lastProof && proofInPanel) {
      const c = this.host.lastProof;
      c.style.width = '100%';
      c.style.boxShadow = '0 4px 18px #0005';
      box.appendChild(c);
    }
    e.querySelector('#again').onclick = () => this.api.startGame(this.host.lastOpts || {});
    e.querySelector('#setupbtn').onclick = () => { this.close('gameover'); this.open('setup'); };
    const keep = e.querySelector('#keep');
    if (keep) keep.onclick = () => this.host.lastProof.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `robots-proof-${g.opts.seed}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); });
    const watch = e.querySelector('#watch');
    if (watch) watch.onclick = () => { this.close('gameover'); this.api.playReplay(this.lastReplay); };
    this.bindReplays(e);
    this.els.gameover.hidden = false;
    this.open_.add('gameover');
    e.querySelector('#again').focus();
  }

  // The classic view after a death: the original prints its table over the
  // field at row 1, column 15 — only when the score made the table.
  classicScores(rows) {
    if (this.lastRank < 0) return rows;
    const out = rows.slice();
    const lines = classicTableLines(this.table.slice(0, 20));
    lines.forEach((l, i) => {
      const y = 1 + i;
      if (y > 22) return;
      out[y] = out[y].slice(0, 15) + l + out[y].slice(15 + l.length);
    });
    return out;
  }

  // ------------------------------------------------------------ replays

  replayViewer(result, rep) {
    const frames = result.frames;
    const st = { i: 0, playing: false, speed: 1 };
    this.replay = st;
    const e = this.el('replay', 'center', `
      <h2>Replay</h2>
      <p class="note">${esc(AI_NAME[rep.opts.ai] || 'Classic')} · seed ${rep.opts.seed} · ${frames.length - 1} turns · score ${rep.score}. Rebuilt from the seed and ${rep.log.length} keystrokes.</p>
      <div class="row"><button id="rp-back">◀</button><button class="primary" id="rp-play">Play</button><button id="rp-fwd">▶</button>
      <label>Speed <select id="rp-speed"><option value="0.5">½×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select></label>
      <span id="rp-at" class="note"></span></div>
      <input id="rp-scrub" type="range" min="0" max="${frames.length - 1}" value="0" style="width:100%">
      <div class="row"><button data-close>Close and start a new game</button></div>`);
    e.style.top = 'auto';
    e.style.bottom = '52px';
    e.style.transform = 'translateX(-50%)';
    const show = (i) => {
      st.i = Math.max(0, Math.min(frames.length - 1, i));
      const f = frames[st.i];
      this.host.stage && this.host.stage.setFrame(f);
      e.querySelector('#rp-scrub').value = st.i;
      e.querySelector('#rp-at').textContent = `turn ${f.turn} · level ${f.level} · score ${f.score}`;
      this.host.replayFrame = f;
      this.host.classic.show(f.screen, null);
      this.api.applySettings();
    };
    const tick = async () => {
      while (st.playing && st.i < frames.length - 1 && this.replay === st) {
        const f = frames[st.i + 1];
        const stage = this.host.stage;
        const lvl = f.events.some((x) => x.t === 'level') && st.i > 0;
        if (stage && this.settings.view !== 'classic' && !lvl) await stage.playTurn({ events: f.events, speed: 1 / st.speed, turn: f.turn });
        else await new Promise((r) => setTimeout(r, 120 / st.speed));
        st.i++;
        if (lvl || !stage) show(st.i); else { e.querySelector('#rp-scrub').value = st.i; e.querySelector('#rp-at').textContent = `turn ${f.turn} · level ${f.level} · score ${f.score}`; this.host.classic.show(f.screen, null); }
      }
      st.playing = false;
      e.querySelector('#rp-play').textContent = 'Play';
    };
    e.querySelector('#rp-play').onclick = () => { st.playing = !st.playing; e.querySelector('#rp-play').textContent = st.playing ? 'Pause' : 'Play'; if (st.playing) tick(); };
    e.querySelector('#rp-back').onclick = () => { st.playing = false; show(st.i - 1); };
    e.querySelector('#rp-fwd').onclick = () => { st.playing = false; show(st.i + 1); };
    e.querySelector('#rp-scrub').oninput = (ev) => { st.playing = false; show(Number(ev.target.value)); };
    e.querySelector('#rp-speed').onchange = (ev) => { st.speed = Number(ev.target.value); };
    e.hidden = false;
    this.open_.add('replay');
    show(0);
  }

  stopReplay() {
    if (!this.replay) return;
    this.replay.playing = false;
    this.replay = null;
    this.host.replaying = false;
    this.api.startGame(this.host.lastOpts || {});
  }
}
