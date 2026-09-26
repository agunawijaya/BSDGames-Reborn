// Marquee art — every program's name set in its family's display face over a
// small procedural motif that evokes it (art-direction.md §Per-game motifs).
// Painted on a runtime canvas; lit marquees glow, unlit ones are the same
// print seen by room light. A program without a motif of its own gets its
// zone's motif, so a new game never breaks the hall.

import { drawVector } from './vectorfont.js';
import { rng, hash } from '../util.js';

const FACE = {
  'adventure-and-rpg': '800 {s}px Fraunces, Georgia, serif',
  'board-games': '800 {s}px Fraunces, Georgia, serif',
  'card-games': 'italic 800 {s}px Fraunces, Georgia, serif',
  'puzzle-and-word-games': '400 {s}px Bungee, Impact, sans-serif',
  'arcade-and-action': '400 {s}px Bungee, Impact, sans-serif',
  'simulation-and-strategy': '800 {s}px "Big Shoulders Stencil Display", Impact, sans-serif',
  'cryptography-text-toys': '600 {s}px "IBM Plex Mono", monospace',
  'math-number-utilities': '600 {s}px "IBM Plex Mono", monospace',
  'display-toys': 'vector',
  'fun-fortune-info': '800 {s}px Fraunces, Georgia, serif',
  administration: '800 {s}px "Big Shoulders Stencil Display", Impact, sans-serif',
};

/** Paint a marquee into `canvas` (2:… aspect, typically 1024×256). */
export function paintMarquee(canvas, g) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const c = g.zone.color;
  const R = rng(hash(g.name));
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  // Backlit panel: deep dark with the zone colour bleeding in from below.
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#07080b');
  bg.addColorStop(0.6, mix('#07080b', c, 0.1));
  bg.addColorStop(1, mix('#07080b', c, 0.26));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Motif on the left third, faded behind the title.
  const draw = MOTIF[g.name] ?? ZONE_MOTIF[g.categoryId] ?? ZONE_MOTIF.default;
  ctx.save();
  ctx.translate(H * 0.12, H * 0.12);
  const box = { w: H * 1.45, h: H * 0.76, c, R, W, H };
  ctx.globalAlpha = 0.95;
  draw(ctx, box);
  ctx.restore();

  // Title.
  const face = FACE[g.categoryId] ?? FACE['cryptography-text-toys'];
  const title = g.name.toUpperCase();
  const x0 = H * 1.72;
  const maxW = W - x0 - H * 0.16;
  if (face === 'vector') {
    let size = H * 0.4;
    const need = title.length * size;
    if (need > maxW) size = maxW / title.length;
    drawVector(ctx, title, x0, H * 0.64, { size, color: c, core: '#fff6e8', width: 0.1, glow: 1.2 });
  } else {
    let size = H * 0.46;
    ctx.font = face.replace('{s}', size);
    let w = ctx.measureText(title).width;
    if (w > maxW) { size *= maxW / w; ctx.font = face.replace('{s}', size); w = ctx.measureText(title).width; }
    ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = c;
    ctx.shadowBlur = H * 0.08;
    ctx.fillStyle = c;
    ctx.fillText(title, x0, H * 0.64);
    ctx.shadowBlur = 0;
    ctx.fillStyle = mix(c, '#ffffff', 0.3);
    ctx.fillText(title, x0, H * 0.64);
  }
  // Sub-line: year · original credit.
  ctx.font = `500 ${Math.round(H * 0.1)}px "IBM Plex Mono", monospace`;
  ctx.fillStyle = mix(c, '#ffffff', 0.35);
  ctx.globalAlpha = 0.85;
  const sub = `${g.year ?? ''} · ${(g.creditLine ?? '').toUpperCase()}`;
  fitText(ctx, sub, x0 + 2, H * 0.84, maxW);
  // Chrome: a thin frame and corner screws.
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,.12)';
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 6, W - 12, H - 12);
  ctx.fillStyle = 'rgba(255,255,255,.28)';
  for (const [x, y] of [[18, 18], [W - 18, 18], [18, H - 18], [W - 18, H - 18]]) { ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  void R;
}

function fitText(ctx, text, x, y, maxW) {
  let t = text;
  while (ctx.measureText(t).width > maxW && t.length > 4) t = t.slice(0, -2);
  if (t !== text) t = t.replace(/\s*\S?$/, '…');
  ctx.fillText(t, x, y);
}

export function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (s) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

// ───────────── motif toolkit ─────────────

const line = (ctx, pts, c, w = 3, a = 1) => { ctx.globalAlpha = a; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.globalAlpha = 1; };
const dot = (ctx, x, y, r, c, a = 1) => { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; };
const ring = (ctx, x, y, r, c, w = 3, a = 1) => { ctx.globalAlpha = a; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; };
const glyph = (ctx, ch, x, y, size, c, a = 1) => { ctx.globalAlpha = a; ctx.font = `600 ${size}px "IBM Plex Mono", monospace`; ctx.fillStyle = c; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ch, x, y); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1; };
const rect = (ctx, x, y, w, h, c, a = 1, fill = false, lw = 3) => { ctx.globalAlpha = a; if (fill) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); } else { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.strokeRect(x, y, w, h); } ctx.globalAlpha = 1; };
const glow = (ctx, c, blur) => { ctx.shadowColor = c; ctx.shadowBlur = blur; };

const MOTIF = {
  // ── Adventure & RPG
  adventure: (ctx, b) => motifAdventure(ctx, b),
  battlestar(ctx, { w, h, c, R }) {
    for (let i = 0; i < 40; i++) dot(ctx, R() * w, R() * h * 0.6, R() * 1.8 + 0.4, '#ffffff', 0.6);
    ctx.fillStyle = c; ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.moveTo(w * 0.1, h * 0.95); ctx.quadraticCurveTo(w * 0.45, h * 0.62, w * 0.85, h * 0.95); ctx.fill(); ctx.globalAlpha = 1;
    line(ctx, [[w * 0.5, h * 0.72], [w * 0.52, h * 0.5], [w * 0.58, h * 0.44]], c, 3);
    for (const a of [-0.9, -0.4, 0.2, 0.7]) line(ctx, [[w * 0.58, h * 0.44], [w * 0.58 + Math.cos(a) * 26, h * 0.44 + Math.sin(a) * 14]], c, 3);
    line(ctx, [[w * 0.12, h * 0.3], [w * 0.3, h * 0.24], [w * 0.14, h * 0.18]], '#ffffff', 2.5, 0.8);
  },
  hack(ctx, { w, h, c }) {
    rect(ctx, w * 0.08, h * 0.12, w * 0.6, h * 0.76, c, 0.9);
    rect(ctx, w * 0.62, h * 0.45, w * 0.3, h * 0.12, c, 0.6);
    glyph(ctx, '@', w * 0.3, h * 0.5, h * 0.34, '#ffffff');
    glyph(ctx, 'd', w * 0.46, h * 0.62, h * 0.24, c);
    glyph(ctx, '$', w * 0.18, h * 0.3, h * 0.2, c, 0.8);
    glyph(ctx, '>', w * 0.56, h * 0.26, h * 0.2, c, 0.8);
  },
  phantasia(ctx, { w, h, c }) {
    ring(ctx, w * 0.45, h * 0.5, h * 0.42, c, 2.5, 0.5);
    ring(ctx, w * 0.45, h * 0.5, h * 0.33, c, 1.5, 0.35);
    line(ctx, [[w * 0.2, h * 0.9], [w * 0.7, h * 0.1]], '#ffffff', 4);
    line(ctx, [[w * 0.62, h * 0.08], [w * 0.74, h * 0.2]], '#ffffff', 4);
    line(ctx, [[w * 0.7, h * 0.9], [w * 0.2, h * 0.1]], c, 4);
    line(ctx, [[w * 0.14, h * 0.2], [w * 0.28, h * 0.08]], c, 4);
  },
  // ── Board games
  backgammon(ctx, { w, h, c }) {
    for (let i = 0; i < 6; i++) {
      const x = i * (w / 6);
      ctx.fillStyle = i % 2 ? c : '#f4e7cf'; ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.moveTo(x + 2, 0); ctx.lineTo(x + w / 6 - 2, 0); ctx.lineTo(x + w / 12, h * 0.46); ctx.fill();
      ctx.fillStyle = i % 2 ? '#f4e7cf' : c;
      ctx.beginPath(); ctx.moveTo(x + 2, h); ctx.lineTo(x + w / 6 - 2, h); ctx.lineTo(x + w / 12, h * 0.54); ctx.fill();
    }
    ctx.globalAlpha = 1;
    dot(ctx, w * 0.25, h * 0.08, h * 0.08, '#ffffff'); dot(ctx, w * 0.25, h * 0.24, h * 0.08, '#ffffff');
    dot(ctx, w * 0.58, h * 0.92, h * 0.08, '#111111'); ring(ctx, w * 0.58, h * 0.92, h * 0.08, c, 2);
  },
  dab(ctx, { w, h, c }) {
    const n = 5, sx = w / (n - 1) * 0.9, sy = h / (n - 1) * 0.9;
    rect(ctx, 0, 0, sx, sy, c, 0.35, true);
    rect(ctx, sx * 2, sy, sx, sy, '#f4e7cf', 0.25, true);
    const edges = [[0, 0, 1, 0], [0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1], [2, 1, 3, 1], [2, 1, 2, 2], [3, 1, 3, 2], [2, 2, 3, 2], [1, 2, 1, 3], [3, 3, 4, 3]];
    for (const [a, b2, c2, d] of edges) line(ctx, [[a * sx, b2 * sy], [c2 * sx, d * sy]], c, 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) dot(ctx, x * sx, y * sy, 4.5, '#ffffff');
  },
  gomoku(ctx, { w, h, c }) {
    const n = 7, s = h / (n - 1);
    for (let i = 0; i < n; i++) { line(ctx, [[0, i * s], [(n - 1) * s, i * s]], '#d8b777', 1.5, 0.6); line(ctx, [[i * s, 0], [i * s, h]], '#d8b777', 1.5, 0.6); }
    for (let k = 0; k < 5; k++) dot(ctx, (1 + k) * s, (5 - k) * s, s * 0.42, '#101010'), ring(ctx, (1 + k) * s, (5 - k) * s, s * 0.42, c, 2);
    dot(ctx, 2 * s, 2 * s, s * 0.42, '#f4efe4'); dot(ctx, 4 * s, 5 * s, s * 0.42, '#f4efe4');
    line(ctx, [[0.6 * s, 5.4 * s], [5.4 * s, 0.6 * s]], c, 3, 0.9);
  },
  monop(ctx, { w, h, c }) {
    const cols = ['#8b4a2b', '#7fc6e8', '#d3408f', '#f08a24', '#d8352b', '#f2d22e', '#2a9d4a', '#2a4fa0'];
    cols.forEach((col, i) => { rect(ctx, (i % 4) * (w * 0.2), Math.floor(i / 4) * h * 0.3, w * 0.18, h * 0.12, col, 0.9, true); });
    for (const [x, pips] of [[w * 0.18, 5], [w * 0.52, 3]]) {
      rect(ctx, x, h * 0.58, h * 0.36, h * 0.36, '#f4efe4', 1, true);
      const p = [[0.5, 0.5], [0.25, 0.25], [0.75, 0.75], [0.25, 0.75], [0.75, 0.25]].slice(0, pips);
      for (const [px, py] of p) dot(ctx, x + px * h * 0.36, h * 0.58 + py * h * 0.36, 4, '#111');
    }
    void c;
  },
  sail(ctx, { w, h, c }) {
    for (let k = 0; k < 4; k++) {
      const pts = [];
      for (let x = 0; x <= w; x += 6) pts.push([x, h * (0.62 + k * 0.11) + Math.sin(x / 18 + k * 1.7) * 5]);
      line(ctx, pts, k === 0 ? '#ffffff' : c, 3 - k * 0.4, 0.9 - k * 0.15);
    }
    ctx.fillStyle = '#f4ecdc'; ctx.globalAlpha = 0.95;
    for (const [x, top, wd] of [[0.42, 0.05, 0.22], [0.66, 0.14, 0.17]]) {
      ctx.beginPath(); ctx.moveTo(w * x, h * top); ctx.quadraticCurveTo(w * (x + wd * 0.9), h * (top + 0.2), w * x, h * 0.52); ctx.fill();
    }
    ctx.globalAlpha = 1;
    line(ctx, [[w * 0.42, h * 0.02], [w * 0.42, h * 0.6]], '#c8a060', 3);
    line(ctx, [[w * 0.66, h * 0.1], [w * 0.66, h * 0.6]], '#c8a060', 3);
    ctx.fillStyle = '#3a2413'; ctx.beginPath(); ctx.moveTo(w * 0.3, h * 0.58); ctx.lineTo(w * 0.8, h * 0.58); ctx.lineTo(w * 0.74, h * 0.7); ctx.lineTo(w * 0.36, h * 0.7); ctx.fill();
  },
  // ── Card games
  canfield(ctx, { w, h, c }) { fan(ctx, w, h, c, ['K', 'Q', 'J', 'A'], ['♠', '♥', '♣', '♦']); },
  cribbage(ctx, { w, h, c }) {
    rect(ctx, 0, h * 0.2, w, h * 0.6, '#5a3a1e', 0.9, true);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 18; i++) dot(ctx, 10 + i * (w - 20) / 17, h * (0.32 + row * 0.18), 3, '#1a0f07');
    for (const [i, row, col] of [[5, 0, c], [11, 1, '#f4e7cf'], [14, 2, c]]) { dot(ctx, 10 + i * (w - 20) / 17, h * (0.32 + row * 0.18), 6, col); }
  },
  fish(ctx, { w, h, c }) {
    for (const [x, y, s, col] of [[0.28, 0.35, 1, c], [0.62, 0.65, 0.8, '#f4e7cf'], [0.2, 0.78, 0.6, c]]) {
      ctx.fillStyle = col; ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.ellipse(w * x, h * y, 26 * s, 13 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(w * x - 22 * s, h * y); ctx.lineTo(w * x - 40 * s, h * y - 12 * s); ctx.lineTo(w * x - 40 * s, h * y + 12 * s); ctx.fill();
      dot(ctx, w * x + 13 * s, h * y - 3 * s, 2.6 * s, '#111');
    }
    ctx.globalAlpha = 1;
    rect(ctx, w * 0.66, h * 0.05, w * 0.22, h * 0.4, '#f4efe4', 1, true);
    glyph(ctx, '7', w * 0.77, h * 0.25, h * 0.24, '#b0201a');
  },
  mille(ctx, { w, h, c }) {
    ctx.fillStyle = '#2a2d33'; ctx.beginPath(); ctx.moveTo(w * 0.1, h); ctx.lineTo(w * 0.45, h * 0.1); ctx.lineTo(w * 0.55, h * 0.1); ctx.lineTo(w * 0.95, h); ctx.fill();
    for (let k = 0; k < 5; k++) { const t = k / 5; line(ctx, [[w * 0.5, h * (0.12 + t * 0.88)], [w * 0.5, h * (0.12 + t * 0.88 + 0.06 + t * 0.05)]], '#ffffff', 2 + t * 4); }
    for (const [t, lbl] of [[0.3, '25'], [0.6, '75'], [0.9, '200']]) {
      const x = w * (0.45 - t * 0.35), y = h * (0.1 + t * 0.85), s = 0.5 + t;
      rect(ctx, x - 12 * s, y - 22 * s, 24 * s, 22 * s, '#f4efe4', 1, true);
      rect(ctx, x - 12 * s, y - 22 * s, 24 * s, 7 * s, c, 1, true);
      glyph(ctx, lbl, x, y - 8 * s, 8 * s, '#111');
    }
  },
  // ── Puzzle & word
  arithmetic(ctx, { w, h, c }) {
    glyph(ctx, '7×8', w * 0.36, h * 0.3, h * 0.36, '#ffffff');
    glyph(ctx, '=?', w * 0.62, h * 0.72, h * 0.42, c);
    glyph(ctx, '+', w * 0.12, h * 0.8, h * 0.26, c, 0.6);
    glyph(ctx, '÷', w * 0.88, h * 0.22, h * 0.26, c, 0.6);
  },
  boggle(ctx, { w, h, c, R }) {
    const s = Math.min(w, h) / 4.2, L = 'TQREASNLIOEDPBMU';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const px = w * 0.2 + x * s, py = y * s + 4;
      rect(ctx, px, py, s * 0.9, s * 0.9, '#f4efe4', 0.95, true);
      glyph(ctx, L[y * 4 + x] === 'Q' ? 'Qu' : L[y * 4 + x], px + s * 0.45, py + s * 0.47, s * 0.5, '#1a1a1a');
    }
    line(ctx, [[w * 0.2 + s * 0.45, s * 0.47], [w * 0.2 + s * 1.45, s * 1.47], [w * 0.2 + s * 2.45, s * 1.47], [w * 0.2 + s * 2.45, s * 2.47]], c, 6, 0.75);
    void R;
  },
  hangman(ctx, { w, h, c }) {
    const word = ['B', '', 'D', '', 'A', ''];
    word.forEach((ch, i) => { line(ctx, [[i * w / 6 + 6, h * 0.8], [i * w / 6 + w / 6 - 6, h * 0.8]], '#ffffff', 4); if (ch) glyph(ctx, ch, i * w / 6 + w / 12, h * 0.6, h * 0.3, c); });
    glyph(ctx, 'E  R  S', w * 0.5, h * 0.18, h * 0.16, '#ffffff', 0.45);
    line(ctx, [[w * 0.35, h * 0.08], [w * 0.65, h * 0.35]], '#b33', 3, 0.5);
  },
  quiz(ctx, { w, h, c }) {
    glyph(ctx, '?', w * 0.28, h * 0.5, h * 0.95, c);
    glyph(ctx, '?', w * 0.62, h * 0.4, h * 0.55, '#ffffff', 0.8);
    glyph(ctx, '?', w * 0.86, h * 0.72, h * 0.35, c, 0.6);
  },
  wump(ctx, { w, h, c }) {
    const cx = w * 0.45, cy = h * 0.5, r1 = h * 0.46, r2 = h * 0.28, r3 = h * 0.12;
    const P = (r, k, rot) => [cx + Math.cos(-Math.PI / 2 + k * Math.PI * 2 / 5 + rot) * r, cy + Math.sin(-Math.PI / 2 + k * Math.PI * 2 / 5 + rot) * r];
    for (let k = 0; k < 5; k++) {
      line(ctx, [P(r1, k, 0), P(r1, k + 1, 0)], c, 2.5); line(ctx, [P(r1, k, 0), P(r2, k, 0)], c, 2);
      line(ctx, [P(r2, k, 0), P(r2 * 0.9, k, Math.PI / 5)], c, 2); line(ctx, [P(r2 * 0.9, k, Math.PI / 5), P(r2, k + 1, 0)], c, 2);
      line(ctx, [P(r2 * 0.9, k, Math.PI / 5), P(r3, k, Math.PI / 5)], c, 2); line(ctx, [P(r3, k, Math.PI / 5), P(r3, k + 1, Math.PI / 5)], c, 2);
    }
    for (let k = 0; k < 5; k++) { dot(ctx, ...P(r1, k, 0), 5, '#ffffff'); dot(ctx, ...P(r2, k, 0), 4, '#ffffff'); dot(ctx, ...P(r3, k, Math.PI / 5), 4, '#ffffff'); }
    dot(ctx, ...P(r2 * 0.9, 2, Math.PI / 5), 8, '#d83a2a');
  },
  // ── Arcade & action
  hunt(ctx, { w, h, c }) {
    ctx.save(); glow(ctx, c, 12);
    line(ctx, [[0, h * 0.85], [w * 0.3, h * 0.2], [w * 0.55, h * 0.75], [w * 0.8, h * 0.1], [w, h * 0.55]], c, 4);
    ctx.restore();
    for (const [x, y, a] of [[0.3, 0.2, 1], [0.55, 0.75, -1], [0.8, 0.1, 1]]) line(ctx, [[w * x - 12, h * y - 12 * a], [w * x + 12, h * y + 12 * a]], '#ffffff', 5);
    glyph(ctx, '>', w * 0.06, h * 0.86, h * 0.3, '#ffffff');
    glyph(ctx, '*', w * 0.96, h * 0.52, h * 0.3, '#ffd23a');
  },
  robots(ctx, { w, h, c }) {
    const cx = w * 0.46, cy = h * 0.5;
    for (const [a, r] of [[0.3, 1], [1.4, 0.9], [2.4, 1.05], [3.5, 0.95], [4.6, 1], [5.6, 0.85]]) {
      const x = cx + Math.cos(a) * w * 0.38 * r, y = cy + Math.sin(a) * h * 0.42 * r;
      line(ctx, [[x, y], [cx + (x - cx) * 0.55, cy + (y - cy) * 0.55]], c, 2, 0.4);
      glyph(ctx, '+', x, y, h * 0.3, c);
    }
    glyph(ctx, '@', cx, cy, h * 0.36, '#ffffff');
    glyph(ctx, '*', cx + w * 0.22, cy - h * 0.05, h * 0.3, '#ffcf6a');
  },
  snake(ctx, { w, h, c }) {
    const pts = [];
    for (let t = 0; t <= 1; t += 0.02) pts.push([w * (0.05 + t * 0.7), h * (0.5 + Math.sin(t * Math.PI * 2.2) * 0.3)]);
    line(ctx, pts, c, 12);
    dot(ctx, pts.at(-1)[0], pts.at(-1)[1], 10, c);
    dot(ctx, pts.at(-1)[0] + 3, pts.at(-1)[1] - 4, 2.5, '#111');
    glyph(ctx, '$', w * 0.92, h * 0.3, h * 0.4, '#ffe066');
  },
  tetris(ctx, { w, h, c }) {
    const s = h / 5.2;
    const cells = [[0, 4, c], [1, 4, c], [2, 4, c], [3, 4, c], [0, 3, '#7cd3ff'], [0, 2, '#7cd3ff'], [1, 3, '#7cd3ff'], [4, 4, '#ffb000'], [4, 3, '#ffb000'], [5, 4, '#ffb000'], [5, 3, '#ffb000'], [2, 3, '#c8ff4a'], [3, 3, '#c8ff4a'], [3, 2, '#c8ff4a'], [2, 1, '#ff5a3c'], [3, 1, '#ff5a3c'], [3, 0, '#ff5a3c']];
    for (const [x, y, col] of cells) { rect(ctx, x * s + 2, y * s + 2, s - 4, s - 4, col, 0.95, true); rect(ctx, x * s + 2, y * s + 2, s - 4, s - 4, '#000', 0.3, false, 2); }
  },
  worm(ctx, { w, h, c }) {
    for (let i = 0; i < 12; i++) { const x = w * 0.08 + i * w * 0.055, y = h * 0.62 + Math.sin(i * 0.8) * h * 0.14; dot(ctx, x, y, 9, i === 11 ? '#ffffff' : c, 0.95); }
    glyph(ctx, '7', w * 0.86, h * 0.36, h * 0.38, '#ffe066');
    glyph(ctx, '3', w * 0.3, h * 0.2, h * 0.22, '#ffe066', 0.6);
  },
  // ── Simulation & strategy
  atc(ctx, { w, h, c }) {
    const cx = w * 0.45, cy = h * 0.5;
    for (const r of [0.2, 0.34, 0.48]) ring(ctx, cx, cy, h * r, c, 2, 0.55);
    line(ctx, [[cx - h * 0.5, cy], [cx + h * 0.5, cy]], c, 1, 0.35); line(ctx, [[cx, cy - h * 0.5], [cx, cy + h * 0.5]], c, 1, 0.35);
    ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, h * 0.48, -0.9, -0.3); ctx.fill(); ctx.restore();
    line(ctx, [[cx, cy], [cx + Math.cos(-0.3) * h * 0.48, cy + Math.sin(-0.3) * h * 0.48]], '#ffffff', 2.5);
    glyph(ctx, 'A5', cx + h * 0.2, cy - h * 0.25, h * 0.14, '#ffffff'); glyph(ctx, 'c2', cx - h * 0.28, cy + h * 0.16, h * 0.14, '#e6ff7a');
  },
  trek(ctx, { w, h, c, R }) {
    for (let i = 0; i < 50; i++) dot(ctx, R() * w, R() * h, R() * 1.6 + 0.3, '#ffffff', 0.7);
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath(); ctx.ellipse(w * 0.3, h * 0.42, w * 0.13, h * 0.07, 0, 0, Math.PI * 2); ctx.fill();
    rect(ctx, w * 0.3, h * 0.47, w * 0.12, h * 0.07, '#dfe8ff', 1, true);
    rect(ctx, w * 0.36, h * 0.6, w * 0.22, h * 0.05, '#dfe8ff', 1, true); rect(ctx, w * 0.36, h * 0.72, w * 0.22, h * 0.05, '#dfe8ff', 1, true);
    ctx.save(); glow(ctx, '#ff4a3c', 10); line(ctx, [[w * 0.44, h * 0.42], [w * 0.92, h * 0.25]], '#ff6a4a', 3); ctx.restore();
    glyph(ctx, 'K', w * 0.94, h * 0.24, h * 0.18, c);
  },
  wargames(ctx, { w, h, c }) {
    for (let x = 0; x <= w; x += w / 8) line(ctx, [[x, 0], [x, h]], c, 1, 0.25);
    for (let y = 0; y <= h; y += h / 4) line(ctx, [[0, y], [w, y]], c, 1, 0.25);
    for (const [a, b] of [[[0.1, 0.8], [0.8, 0.7]], [[0.2, 0.75], [0.7, 0.35]], [[0.9, 0.6], [0.15, 0.4]], [[0.75, 0.85], [0.35, 0.3]]]) {
      const mx = (a[0] + b[0]) / 2 * w, my = Math.min(a[1], b[1]) * h - h * 0.35;
      ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a[0] * w, a[1] * h); ctx.quadraticCurveTo(mx, my, b[0] * w, b[1] * h); ctx.stroke();
      dot(ctx, b[0] * w, b[1] * h, 5, c);
    }
    ctx.globalAlpha = 1;
  },
  // ── Crypto & text
  caesar(ctx, { w, h, c }) {
    const cx = w * 0.45, cy = h * 0.5;
    ring(ctx, cx, cy, h * 0.47, c, 2, 0.6); ring(ctx, cx, cy, h * 0.3, c, 2, 0.6);
    const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    for (let i = 0; i < 13; i++) {
      const a = -Math.PI / 2 + i * Math.PI * 2 / 13;
      glyph(ctx, A[i * 2], cx + Math.cos(a) * h * 0.39, cy + Math.sin(a) * h * 0.39, h * 0.11, '#ffffff');
      glyph(ctx, A[(i * 2 + 13) % 26], cx + Math.cos(a) * h * 0.22, cy + Math.sin(a) * h * 0.22, h * 0.09, c);
    }
  },
  morse(ctx, { w, h, c }) {
    const code = ['-...', '...', '-..', '--.', '.-', '--', '.', '...'];
    let y = h * 0.14;
    code.slice(0, 3).forEach((sym) => {
      let x = 6;
      for (const s of sym) { if (s === '.') dot(ctx, x + 6, y, 6, c); else rect(ctx, x, y - 5, 30, 10, c, 1, true); x += s === '.' ? 22 : 42; }
      y += h * 0.32;
    });
    line(ctx, [[w * 0.72, h * 0.9], [w * 0.95, h * 0.9]], '#caa36a', 6); line(ctx, [[w * 0.76, h * 0.78], [w * 0.94, h * 0.72]], '#dddddd', 5); dot(ctx, w * 0.94, h * 0.7, 7, '#222');
  },
  pig(ctx, { w, h, c }) {
    glyph(ctx, 'IG-PAY', w * 0.42, h * 0.3, h * 0.24, c);
    glyph(ctx, 'ATIN-LAY', w * 0.5, h * 0.72, h * 0.24, '#ffffff');
  },
  wtf(ctx, { w, h, c }) {
    ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.ellipse(w * 0.42, h * 0.42, w * 0.38, h * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.22, h * 0.7); ctx.lineTo(w * 0.12, h * 0.95); ctx.lineTo(w * 0.34, h * 0.74); ctx.stroke(); ctx.globalAlpha = 1;
    glyph(ctx, 'W.T.F.?', w * 0.42, h * 0.42, h * 0.22, '#ffffff');
  },
  // ── Math & numbers
  factor(ctx, { w, h, c }) {
    const n = [[0.45, 0.1, '360'], [0.25, 0.42, '8'], [0.65, 0.42, '45'], [0.12, 0.8, '2³'], [0.52, 0.8, '3²'], [0.82, 0.8, '5']];
    for (const [a, b] of [[0, 1], [0, 2], [1, 3], [2, 4], [2, 5]]) line(ctx, [[w * n[a][0], h * n[a][1] + 12], [w * n[b][0], h * n[b][1] - 12]], c, 2, 0.7);
    n.forEach(([x, y, t], i) => glyph(ctx, t, w * x, h * y, h * (i < 3 ? 0.2 : 0.18), i >= 3 ? c : '#ffffff'));
  },
  number(ctx, { w, h, c }) {
    glyph(ctx, '1234', w * 0.45, h * 0.28, h * 0.3, '#ffffff');
    ctx.font = `500 ${h * 0.1}px "IBM Plex Mono", monospace`; ctx.fillStyle = c;
    ctx.fillText('one thousand', 0, h * 0.62); ctx.fillText('two hundred', 0, h * 0.76); ctx.fillText('thirty-four', 0, h * 0.9);
  },
  primes(ctx, { w, h, c }) {
    const isP = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
    let x = 0, y = 0, dx = 1, dy = 0, seg = 1, step = 0, turns = 0;
    const s = Math.min(w, h) / 23, cx = w * 0.45, cy = h * 0.5;
    for (let n = 1; n < 480; n++) {
      if (isP(n)) dot(ctx, cx + x * s, cy + y * s, s * 0.34, n % 10 === 7 ? '#ffffff' : c);
      x += dx; y += dy; step++;
      if (step === seg) { step = 0; [dx, dy] = [-dy, dx]; turns++; if (turns % 2 === 0) seg++; }
    }
  },
  random(ctx, { w, h, c, R }) {
    for (let i = 0; i < 26; i++) dot(ctx, R() * w, R() * h, 2 + R() * 5, R() < 0.3 ? '#ffffff' : c, 0.4 + R() * 0.6);
    rect(ctx, w * 0.3, h * 0.25, h * 0.42, h * 0.42, '#f4efe4', 1, true);
    for (const [px, py] of [[0.25, 0.25], [0.75, 0.75], [0.5, 0.5]]) dot(ctx, w * 0.3 + px * h * 0.42, h * 0.25 + py * h * 0.42, 4, '#111');
  },
  // ── Display toys
  banner(ctx, { w, h, c }) {
    rect(ctx, w * 0.05, 0, w * 0.9, h, '#efe9d8', 0.95, true);
    for (let y = 8; y < h; y += 22) { dot(ctx, w * 0.09, y, 3, '#999'); dot(ctx, w * 0.91, y, 3, '#999'); }
    ctx.font = `700 ${h * 0.12}px "IBM Plex Mono", monospace`; ctx.fillStyle = '#1a1a1a';
    const B = ['######', '#     #', '######', '#     #', '######'];
    B.forEach((row, i) => ctx.fillText(row, w * 0.18, h * (0.2 + i * 0.16)));
    void c;
  },
  bcd(ctx, { w, h, c, R }) {
    ctx.fillStyle = '#eadcb4'; ctx.beginPath(); ctx.moveTo(w * 0.06, 0); ctx.lineTo(w, 0); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.lineTo(0, h * 0.14); ctx.fill();
    for (let col = 0; col < 18; col++) for (let row = 0; row < 8; row++) {
      if (R() < 0.18) rect(ctx, 10 + col * (w - 20) / 18, 8 + row * (h - 16) / 8, 5, 10, '#1a1a1a', 1, true);
      else { ctx.font = `${h * 0.06}px "IBM Plex Mono", monospace`; ctx.fillStyle = '#9a8a60'; ctx.fillText(String(row), 10 + col * (w - 20) / 18, 17 + row * (h - 16) / 8); }
    }
    void c;
  },
  ppt(ctx, { w, h, c, R }) {
    rect(ctx, w * 0.3, 0, w * 0.4, h, '#eadcb4', 1, true);
    for (let y = 6; y < h; y += 14) {
      dot(ctx, w * 0.47, y, 2, '#6a5a3a');
      for (let b = 0; b < 8; b++) if (R() < 0.45) dot(ctx, w * 0.33 + b * w * 0.045 + (b > 2 ? w * 0.03 : 0), y, 4.2, '#1a1a1a');
    }
    void c;
  },
  rain(ctx, { w, h, c }) {
    for (const [x, y, r] of [[0.3, 0.5, 0.42], [0.72, 0.3, 0.26], [0.62, 0.8, 0.18]]) for (let k = 0; k < 3; k++) {
      ctx.globalAlpha = 0.9 - k * 0.25; ctx.strokeStyle = k === 0 ? '#ffffff' : c; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(w * x, h * y, w * r * (0.35 + k * 0.33), h * r * (0.2 + k * 0.19), 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    glyph(ctx, 'o', w * 0.3, h * 0.5, h * 0.18, '#ffffff');
  },
  worms(ctx, { w, h, c }) {
    for (let k = 0; k < 4; k++) {
      const pts = [];
      for (let t = 0; t < 1; t += 0.05) pts.push([w * (0.05 + t * 0.85), h * (0.2 + k * 0.2) + Math.sin(t * 9 + k * 2) * h * 0.08]);
      pts.forEach(([x, y], i) => dot(ctx, x, y, 3 + i * 0.25, k % 2 ? '#ffffff' : c, 0.3 + (i / pts.length) * 0.7));
    }
  },
  // ── Fun / fortune
  fortune(ctx, { w, h, c }) {
    ctx.fillStyle = '#eadcb4';
    ctx.beginPath(); ctx.moveTo(w * 0.08, h * 0.25); ctx.lineTo(w * 0.9, h * 0.2); ctx.lineTo(w * 0.92, h * 0.65); ctx.lineTo(w * 0.1, h * 0.72); ctx.fill();
    ctx.font = `italic 600 ${h * 0.12}px Fraunces, Georgia, serif`; ctx.fillStyle = '#3a2a14';
    ctx.fillText('“You will be', w * 0.15, h * 0.42); ctx.fillText('ported soon.”', w * 0.2, h * 0.58);
    dot(ctx, w * 0.5, h * 0.9, 5, c); dot(ctx, w * 0.62, h * 0.88, 3, c);
  },
  countmail(ctx, { w, h, c }) {
    for (let i = 0; i < 4; i++) {
      const x = w * 0.08 + i * 18, y = h * 0.15 + i * 18;
      rect(ctx, x, y, w * 0.62, h * 0.42, '#f4efe4', 1, true);
      line(ctx, [[x, y], [x + w * 0.31, y + h * 0.24], [x + w * 0.62, y]], '#8a8070', 2);
    }
    glyph(ctx, '99+', w * 0.86, h * 0.78, h * 0.24, c);
  },
  pom(ctx, { w, h, c }) {
    const cx = w * 0.45, cy = h * 0.5, r = h * 0.44;
    const gr = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    gr.addColorStop(0, '#fbf7ec'); gr.addColorStop(1, '#bdb6a6');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    for (const [x, y, s] of [[-0.3, -0.2, 0.18], [0.2, 0.1, 0.12], [-0.05, 0.35, 0.1], [0.35, -0.3, 0.08]]) dot(ctx, cx + x * r, cy + y * r, s * r, '#9e9788', 0.7);
    ctx.fillStyle = 'rgba(6,8,14,.88)'; ctx.beginPath(); ctx.arc(cx, cy, r + 1, Math.PI / 2, -Math.PI / 2); ctx.ellipse(cx, cy, r * 0.45, r + 1, 0, -Math.PI / 2, Math.PI / 2, true); ctx.fill();
    ring(ctx, cx, cy, r + 5, c, 2, 0.6);
  },
  // ── Administration
  dm(ctx, { w, h, c }) {
    for (let i = 0; i < 6; i++) line(ctx, [[w * (0.12 + i * 0.13), 0], [w * (0.12 + i * 0.13), h]], c, 5, 0.8);
    rect(ctx, w * 0.3, h * 0.35, w * 0.34, h * 0.42, '#c9a14a', 1, true);
    ctx.strokeStyle = '#c9a14a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(w * 0.47, h * 0.35, w * 0.11, Math.PI, 0); ctx.stroke();
    dot(ctx, w * 0.47, h * 0.55, 6, '#2a1d08');
  },
};

function motifAdventure(ctx, { w, h, c }) {
  ctx.fillStyle = '#000000'; ctx.globalAlpha = 0.7;
  ctx.beginPath(); ctx.ellipse(w * 0.6, h * 0.95, w * 0.42, h * 0.8, 0, Math.PI, 0); ctx.fill(); ctx.globalAlpha = 1;
  ring(ctx, w * 0.6, h * 0.95, h * 0.78, c, 2.5, 0.5);
  // brass lantern
  const x = w * 0.28, y = h * 0.55;
  const gl = ctx.createRadialGradient(x, y, 2, x, y, h * 0.5);
  gl.addColorStop(0, 'rgba(255,210,120,.9)'); gl.addColorStop(1, 'rgba(255,176,0,0)');
  ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, h * 0.5, 0, Math.PI * 2); ctx.fill();
  rect(ctx, x - 14, y - 22, 28, 40, '#ffe7b0', 1, true);
  rect(ctx, x - 18, y + 18, 36, 7, '#b8862b', 1, true); rect(ctx, x - 12, y - 30, 24, 8, '#b8862b', 1, true);
  ring(ctx, x, y - 38, 8, '#b8862b', 3);
  glyph(ctx, 'XYZZY', w * 0.72, h * 0.18, h * 0.12, c, 0.8);
}

function fan(ctx, w, h, c, ranks, suits) {
  ranks.forEach((r, i) => {
    ctx.save();
    ctx.translate(w * 0.45, h * 1.05);
    ctx.rotate(-0.55 + i * 0.36);
    rect(ctx, -h * 0.2, -h * 0.95, h * 0.42, h * 0.6, '#f7f1e3', 1, true);
    rect(ctx, -h * 0.2, -h * 0.95, h * 0.42, h * 0.6, '#000', 0.25, false, 2);
    const red = suits[i] === '♥' || suits[i] === '♦';
    glyph(ctx, r, -h * 0.1, -h * 0.84, h * 0.14, red ? '#b0201a' : '#111');
    glyph(ctx, suits[i], 0, -h * 0.62, h * 0.2, red ? '#b0201a' : '#111');
    ctx.restore();
  });
  void c;
}

const ZONE_MOTIF = {
  default(ctx, { w, h, c }) { rect(ctx, w * 0.1, h * 0.1, w * 0.8, h * 0.8, c, 0.8); glyph(ctx, '_', w * 0.5, h * 0.5, h * 0.5, c); },
  'adventure-and-rpg': (ctx, b) => motifAdventure(ctx, b),
  'board-games': (ctx, b) => MOTIF.dab(ctx, b),
  'card-games': (ctx, { w, h, c }) => fan(ctx, w, h, c, ['A', 'K', 'Q'], ['♠', '♥', '♦']),
  'puzzle-and-word-games': (ctx, b) => MOTIF.quiz(ctx, b),
  'arcade-and-action': (ctx, b) => MOTIF.robots(ctx, b),
  'simulation-and-strategy': (ctx, b) => MOTIF.atc(ctx, b),
  'cryptography-text-toys': (ctx, b) => MOTIF.caesar(ctx, b),
  'math-number-utilities': (ctx, b) => MOTIF.primes(ctx, b),
  'display-toys': (ctx, b) => MOTIF.worms(ctx, b),
  'fun-fortune-info': (ctx, b) => MOTIF.pom(ctx, b),
  administration: (ctx, b) => MOTIF.dm(ctx, b),
};
