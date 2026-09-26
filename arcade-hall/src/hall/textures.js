// Procedural surface textures, painted on runtime canvases (zero raster files).
//
//   carpet   blacklight arcade carpet (fluorescent inks on near-black)
//   wall     matte black panels
//   glow     soft radial discs for light pools

import * as THREE from 'three';
import { rng } from '../util.js';

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export function canvasTexture(canvas, { repeat = null, srgb = true, aniso = 8, mips = true } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (!mips) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

/** Cheap 2D value noise for canvas painting. */
export function valueNoise(seed = 1) {
  const R = rng(seed);
  const P = new Float32Array(256 * 256).map(() => R());
  const at = (x, y) => P[((y & 255) << 8) | (x & 255)];
  const s = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = s(x - xi), yf = s(y - yi);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
}

/** A soft radial gradient disc — used for light pools on the floor. */
export function glowCanvas(px = 256, stops = [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]) {
  const c = makeCanvas(px, px);
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2);
  for (const [o, col] of stops) grd.addColorStop(o, col);
  g.fillStyle = grd;
  g.fillRect(0, 0, px, px);
  return c;
}

// ───────────── the arcade ─────────────

const CARPET_INKS = ['#ff3fa4', '#2de2e6', '#ffd23f', '#9dff3f', '#8a5cff', '#ff8a2a'];

/**
 * Blacklight arcade carpet: a near-black ground scattered with small rings,
 * stars, squiggles and triangles in fluorescent inks. Returns { map, glow }:
 * `glow` is the same pattern on black, used as an emissive map so the inks
 * fluoresce the way they did under UV tubes. Tiles seamlessly; covers 2 m.
 */
export function carpetCanvases(px = 1024) {
  const R = rng(1987);
  const map = makeCanvas(px, px);
  const glow = makeCanvas(px, px);
  const m = map.getContext('2d');
  const g = glow.getContext('2d');
  m.fillStyle = '#0b0c16'; m.fillRect(0, 0, px, px);
  g.fillStyle = '#000'; g.fillRect(0, 0, px, px);
  // pile texture: fine noise so the ground reads as fibre, not paint
  const n = valueNoise(9);
  const img = m.getImageData(0, 0, px, px);
  for (let i = 0; i < px * px; i++) {
    const x = i % px, y = (i / px) | 0;
    const k = (n(x / 2.2, y / 2.2) - 0.5) * 16 + (R() - 0.5) * 6;
    img.data[i * 4] += k; img.data[i * 4 + 1] += k; img.data[i * 4 + 2] += k * 1.2;
  }
  m.putImageData(img, 0, 0);
  const s = px / 2; // pixels per metre
  const shapes = [];
  for (let i = 0; i < 120; i++) shapes.push({ x: R() * px, y: R() * px, t: Math.floor(R() * 5), c: CARPET_INKS[Math.floor(R() * CARPET_INKS.length)], r: (0.022 + R() * 0.026) * s, a: R() * Math.PI * 2 });
  const draw = (ctx, sh, ox, oy, alpha) => {
    ctx.save();
    ctx.translate(sh.x + ox, sh.y + oy);
    ctx.rotate(sh.a);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = ctx.fillStyle = sh.c;
    ctx.lineWidth = sh.r * 0.22;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (sh.t === 0) { ctx.arc(0, 0, sh.r, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, 0, sh.r * 1.9, sh.r * 0.45, 0.3, 0, Math.PI * 2); ctx.stroke(); }
    else if (sh.t === 1) { for (let k = 0; k < 8; k++) { const rr = k % 2 ? sh.r * 0.3 : sh.r; const a = (k * Math.PI) / 4; k ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(rr, 0); } ctx.closePath(); ctx.fill(); }
    else if (sh.t === 2) { ctx.moveTo(-sh.r * 1.4, 0); for (let k = 1; k <= 6; k++) ctx.lineTo(-sh.r * 1.4 + (k * sh.r * 2.8) / 6, k % 2 ? -sh.r * 0.45 : sh.r * 0.45); ctx.stroke(); }
    else if (sh.t === 3) { ctx.moveTo(0, -sh.r); ctx.lineTo(sh.r * 0.9, sh.r * 0.6); ctx.lineTo(-sh.r * 0.9, sh.r * 0.6); ctx.closePath(); ctx.stroke(); }
    else { ctx.arc(0, 0, sh.r * 0.32, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  };
  for (const sh of shapes) for (const ox of [-px, 0, px]) for (const oy of [-px, 0, px]) {
    draw(m, sh, ox, oy, 0.5);
    draw(g, sh, ox, oy, 0.8);
  }
  return { map, glow };
}

/** Matte black wall panels with faint vertical seams. Canvas covers 2.4 × 2.4 m. */
export function wallPanelCanvas(px = 512) {
  const c = makeCanvas(px, px);
  const g = c.getContext('2d');
  g.fillStyle = '#17181d'; g.fillRect(0, 0, px, px);
  const R = rng(4);
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(255,255,255,${R() * 0.025})`; g.fillRect(R() * px, R() * px, 2, 2); }
  g.fillStyle = '#0a0b0e';
  for (let i = 0; i <= 4; i++) g.fillRect((i * px) / 4 - 2, 0, 4, px);
  return c;
}
