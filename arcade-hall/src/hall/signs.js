// Signage for the arcade: glass-tube neon on black acrylic backers (zone
// names above each half-row, the title and HALL OF FAME on the back wall),
// and an LED dot-matrix scoreboard over the entrance with the live counts.

import * as THREE from 'three';
import { makeCanvas, canvasTexture } from './textures.js';
import { mix } from './marquee.js';

const NEON_FONT = '"Tilt Neon", "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
const wireMat = new THREE.MeshStandardMaterial({ color: 0x6a6f78, roughness: 0.4, metalness: 0.8 });
const backerMat = new THREE.MeshStandardMaterial({ color: 0x060608, roughness: 0.18, metalness: 0.2 });

/** Paint neon tubes: a soft halo, the coloured tube, a hot core — plus the unlit tube's shadow on the backer. */
export function paintNeon(ctx, text, x, y, { size, color, align = 'center', maxW = Infinity }) {
  ctx.save();
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  let s = size;
  ctx.font = `400 ${s}px ${NEON_FONT}`;
  const w = ctx.measureText(text).width;
  if (w > maxW) { s *= maxW / w; ctx.font = `400 ${s}px ${NEON_FONT}`; }
  ctx.fillStyle = 'rgba(255,255,255,.07)';
  ctx.fillText(text, x + s * 0.05, y + s * 0.07); // the tube's shadow on the acrylic
  ctx.shadowColor = color;
  ctx.shadowBlur = s * 0.55;
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = s * 0.18;
  ctx.globalAlpha = 1;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 0;
  ctx.fillStyle = mix(color, '#ffffff', 0.62);
  ctx.globalAlpha = 0.85;
  ctx.fillText(text, x, y);
  ctx.restore();
  return s;
}

function neonPanel(canvas, width, { backer = true, boost = 1.3, wires = 0 } = {}) {
  const group = new THREE.Group();
  const h = width * canvas.height / canvas.width;
  if (backer) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, h + 0.06, 0.02), backerMat);
    b.position.z = -0.012;
    group.add(b);
  }
  const tex = canvasTexture(canvas);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(boost, boost, boost) }));
  group.add(face);
  if (wires > 0) {
    for (const sx of [-1, 1]) {
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, wires, 4), wireMat);
      wire.position.set(sx * width * 0.4, h / 2 + wires / 2, -0.01);
      group.add(wire);
    }
  }
  return { group, height: h };
}

/** A zone's name in neon on a black backer, hung above its half-row. */
export function zoneSign(zone, { width = 2.2, ceiling = 3.7, y = 2.62 } = {}) {
  const c = makeCanvas(1024, 240);
  const ctx = c.getContext('2d');
  paintNeon(ctx, zone.name, 512, 124, { size: 118, color: zone.color, maxW: 940 });
  const p = neonPanel(c, width, { wires: ceiling - y - (width * 240 / 1024) / 2 });
  p.group.position.y = y;
  return { group: p.group, update() {} };
}

/** A wall-mounted neon line (the title, HALL OF FAME). */
export function wallSign(text, color, { width = 5, sub = null, size = 150 } = {}) {
  const c = makeCanvas(2048, sub ? 420 : 300);
  const ctx = c.getContext('2d');
  paintNeon(ctx, text, 1024, sub ? 170 : 150, { size, color, maxW: 1900 });
  if (sub) paintNeon(ctx, sub, 1024, 340, { size: size * 0.36, color, maxW: 1800 });
  const p = neonPanel(c, width, { backer: false, boost: 1.35 });
  return { group: p.group };
}

// ───────────── the LED scoreboard ─────────────

const DOT = {
  A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01110100011000010000100001000101110',
  D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000',
  G: '01110100011000010111100011000101111', H: '10001100011000111111100011000110001', I: '01110001000010000100001000010001110',
  J: '00111000100001000010000101001001100', K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111',
  M: '10001110111010110101100011000110001', N: '10001100011100110101100111000110001', O: '01110100011000110001100011000101110',
  P: '11110100011000111110100001000010000', Q: '01110100011000110001101011001001101', R: '11110100011000111110101001001010001',
  S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100', U: '10001100011000110001100011000101110',
  V: '10001100011000110001100010101000100', W: '10001100011000110101101011010101010', X: '10001100010101000100010101000110001',
  Y: '10001100010101000100001000010000100', Z: '11111000010001000100010001000011111',
  0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111',
  3: '11111000100010000010000011000101110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110',
  6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110',
  9: '01110100011000101111000010001001100', ' ': '00000000000000000000000000000000000', '·': '00000000000000000100000000000000000',
  '-': '00000000000000011111000000000000000',
};

/** Scoreboard: live counts in LEDs on a black face. */
export function statusBoard(m, { width = 4.6 } = {}) {
  const lines = [
    [[`${m.counts.playable}`, '#62ff8a'], [' PLAYABLE  ', '#ffb000'], [`${m.counts.comingSoon}`, '#ffd24a'], [' COMING SOON  ', '#ffb000'], [`${m.counts.notPlanned}`, '#e8eeff'], [' NOT PLANNED', '#ffb000']],
    [[`${m.counts.total}`, '#e8eeff'], [' PROGRAMS · ', '#ffb000'], [`${m.counts.ports}`, '#7cd3ff'], [' PORTS · BSD ARCADE HALL', '#ffb000']],
  ];
  const cols = Math.max(...lines.map((l) => l.reduce((n, [t]) => n + t.length, 0))) * 6 + 4;
  const rows = lines.length * 9 + 1;
  const pitch = 2048 / cols;
  const c = makeCanvas(2048, Math.ceil(rows * pitch) + 8);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#050505';
  ctx.fillRect(0, 0, c.width, c.height);
  // every LED position gets a dim, unlit dot first
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
    ctx.fillStyle = '#1a1412';
    ctx.beginPath(); ctx.arc((q + 0.5) * pitch, (r + 0.5) * pitch + 4, pitch * 0.33, 0, Math.PI * 2); ctx.fill();
  }
  lines.forEach((line, li) => {
    const len = line.reduce((n, [t]) => n + t.length, 0);
    let col = Math.floor((cols - len * 6) / 2);
    for (const [text, color] of line) {
      for (const ch of text) {
        const bits = DOT[ch] ?? DOT[' '];
        for (let r = 0; r < 7; r++) for (let q = 0; q < 5; q++) {
          if (bits[r * 5 + q] !== '1') continue;
          const cx = (col + q + 0.5) * pitch, cy = (li * 9 + 1 + r + 0.5) * pitch + 4;
          ctx.shadowColor = color; ctx.shadowBlur = pitch * 0.9;
          ctx.fillStyle = color;
          ctx.beginPath(); ctx.arc(cx, cy, pitch * 0.36, 0, Math.PI * 2); ctx.fill();
        }
        col += 6;
      }
    }
  });
  ctx.shadowBlur = 0;
  const group = new THREE.Group();
  const h = width * c.height / c.width;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.12, h + 0.1, 0.08), backerMat);
  group.add(frame);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width, h), new THREE.MeshBasicMaterial({ map: canvasTexture(c), color: new THREE.Color(1.5, 1.5, 1.5) }));
  face.position.z = 0.041;
  group.add(face);
  for (const sx of [-1, 1]) {
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.6, 4), wireMat);
    wire.position.set(sx * width * 0.42, h / 2 + 0.3, 0);
    group.add(wire);
  }
  return { group };
}
