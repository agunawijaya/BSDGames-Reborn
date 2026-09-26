// Vector-display lettering — single strokes on a 4×6 grid, in the manner of
// oscilloscope and vector-arcade monitors. The hall's signature typeface for
// zone signs, the status board and the heritage printout headers.
//
// Glyph syntax: points "x,y" (y up, cap height 6) joined into strokes; strokes
// separated by "|". Lower case is drawn as upper case.

const G = {
  A: '0,0 0,4 2,6 4,4 4,0|0,3 4,3',
  B: '0,0 0,6 3,6 4,5 4,4 3,3 0,3|3,3 4,2 4,1 3,0 0,0',
  C: '4,1 3,0 1,0 0,1 0,5 1,6 3,6 4,5',
  D: '0,0 0,6 2,6 4,4 4,2 2,0 0,0',
  E: '4,0 0,0 0,6 4,6|0,3 3,3',
  F: '0,0 0,6 4,6|0,3 3,3',
  G: '4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1 4,3 2,3',
  H: '0,0 0,6|4,0 4,6|0,3 4,3',
  I: '1,0 3,0|2,0 2,6|1,6 3,6',
  J: '0,1 1,0 3,0 4,1 4,6',
  K: '0,0 0,6|4,6 0,2.5|1.2,3.5 4,0',
  L: '0,6 0,0 4,0',
  M: '0,0 0,6 2,3 4,6 4,0',
  N: '0,0 0,6 4,0 4,6',
  O: '1,0 0,1 0,5 1,6 3,6 4,5 4,1 3,0 1,0',
  P: '0,0 0,6 3,6 4,5 4,4 3,3 0,3',
  Q: '1,0 0,1 0,5 1,6 3,6 4,5 4,1 3,0 1,0|2.4,1.6 4,-0.2',
  R: '0,0 0,6 3,6 4,5 4,4 3,3 0,3|2,3 4,0',
  S: '4,5 3,6 1,6 0,5 0,4 1,3 3,3 4,2 4,1 3,0 1,0 0,1',
  T: '0,6 4,6|2,6 2,0',
  U: '0,6 0,1 1,0 3,0 4,1 4,6',
  V: '0,6 2,0 4,6',
  W: '0,6 1,0 2,3 3,0 4,6',
  X: '0,0 4,6|0,6 4,0',
  Y: '0,6 2,3 4,6|2,3 2,0',
  Z: '0,6 4,6 0,0 4,0',
  0: '1,0 0,1 0,5 1,6 3,6 4,5 4,1 3,0 1,0|0.4,1 3.6,5',
  1: '1,5 2,6 2,0|1,0 3,0',
  2: '0,5 1,6 3,6 4,5 4,4 0,0 4,0',
  3: '0,5 1,6 3,6 4,5 4,4 3,3 4,2 4,1 3,0 1,0 0,1|1.4,3 3,3',
  4: '3,0 3,6 0,2 4,2',
  5: '4,6 0,6 0,3.4 3,3.4 4,2.4 4,1 3,0 0,0',
  6: '4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1 4,2 3,3 0,3',
  7: '0,6 4,6 1,0',
  8: '1,3 0,4 0,5 1,6 3,6 4,5 4,4 3,3 1,3 0,2 0,1 1,0 3,0 4,1 4,2 3,3',
  9: '0,1 1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,4 1,3 4,3',
  '&': '4,0 1,4 1,5 2,6 3,5 3,4 0,2 0,1 1,0 2,0 4,2.4',
  '/': '0,0 4,6',
  '-': '1,3 3,3',
  '–': '0.5,3 3.5,3',
  '—': '0,3 4,3',
  '·': '1.8,3 2.2,3',
  '.': '1.8,0 2.2,0',
  ':': '2,1.4 2,1.8|2,4.2 2,4.6',
  ',': '2.2,0.4 1.6,-0.9',
  "'": '2,6 2,4.8',
  '"': '1.4,6 1.4,4.8|2.6,6 2.6,4.8',
  '!': '2,6 2,1.8|2,0.4 2,0',
  '?': '0,5 1,6 3,6 4,5 4,4 2,2.6 2,1.6|2,0.4 2,0',
  '(': '3,6 2,5 1.5,3 2,1 3,0',
  ')': '1,6 2,5 2.5,3 2,1 1,0',
  '+': '2,1 2,5|0,3 4,3',
  '#': '1,0 1,6|3,0 3,6|0,2 4,2|0,4 4,4',
  '>': '0,5 4,3 0,1',
  '<': '4,5 0,3 4,1',
  '=': '0,2 4,2|0,4 4,4',
  '%': '0,0 4,6|0.4,5.6 0.9,5.1|3.1,0.9 3.6,0.4',
  '*': '2,1 2,5|0.4,2 3.6,4|0.4,4 3.6,2',
  '@': '4,1 3,0 1,0 0,1 0,5 1,6 3,6 4,5 4,2 2,2 2,4 4,4',
  $: '4,5 1,5 0,4 1,3 3,3 4,2 3,1 0,1|2,6 2,0',
  _: '0,-0.6 4,-0.6',
  '[': '3,6 1,6 1,0 3,0',
  ']': '1,6 3,6 3,0 1,0',
};

const parsed = {};
for (const [ch, def] of Object.entries(G)) {
  parsed[ch] = def.split('|').map((s) => s.trim().split(/\s+/).map((p) => p.split(',').map(Number)));
}

export const ADVANCE = 6; // grid units per character (4 glyph + 2 space)

export function measure(text, size, tracking = 0) {
  const s = size / 6;
  return Math.max(0, text.length * (ADVANCE + tracking) - 2 - tracking) * s;
}

/**
 * Draw vector lettering. `size` is the cap height in pixels. The glow is
 * built from a wide soft pass, a medium pass, and a bright thin core — the
 * way a phosphor trace blooms around a hot centre.
 */
export function drawVector(ctx, text, x, y, { size = 40, color = '#39ff14', core = '#f4fff0', width = 0.11, glow = 1, tracking = 0, align = 'left', alpha = 1 } = {}) {
  const s = size / 6;
  const total = measure(text, size, tracking);
  let ox = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  const paths = [];
  for (const raw of String(text).toUpperCase()) {
    const glyph = parsed[raw];
    if (glyph) for (const stroke of glyph) paths.push(stroke.map(([gx, gy]) => [ox + gx * s, y - gy * s]));
    ox += (ADVANCE + tracking) * s;
  }
  const trace = () => {
    ctx.beginPath();
    for (const p of paths) {
      ctx.moveTo(p[0][0], p[0][1]);
      if (p.length === 1) ctx.lineTo(p[0][0] + 0.01, p[0][1]);
      for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
    }
  };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = alpha;
  if (glow > 0) {
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.globalAlpha = alpha * 0.35 * glow;
    ctx.shadowBlur = size * 0.55;
    ctx.lineWidth = size * width * 2.6;
    trace(); ctx.stroke();
    ctx.globalAlpha = alpha * 0.7;
    ctx.shadowBlur = size * 0.22;
    ctx.lineWidth = size * width * 1.35;
    trace(); ctx.stroke();
  }
  ctx.shadowBlur = glow > 0 ? size * 0.08 : 0;
  ctx.shadowColor = color;
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = glow > 0 ? core : color;
  ctx.lineWidth = size * width * (glow > 0 ? 0.62 : 1);
  trace(); ctx.stroke();
  ctx.restore();
  return total;
}
