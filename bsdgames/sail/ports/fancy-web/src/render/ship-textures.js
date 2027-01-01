// Oak planking and sailcloth, drawn as numbers at run time (ADR-002: no image files). Each texture
// tiles and holds a surface slope in red and green and a tone in blue.

import * as THREE from 'three';
import { mulberry } from './random.js';

/** Running average along one direction of a square tile, wrapping at the edges. */
function blur(src, n, radius, step, lineStep) {
  const out = new Float32Array(src.length);
  const width = radius * 2 + 1;
  for (let line = 0; line < n; line++) {
    const base = line * lineStep;
    let sum = 0;
    for (let k = -radius; k <= radius; k++) sum += src[base + ((k + n) % n) * step];
    for (let i = 0; i < n; i++) {
      out[base + i * step] = sum / width;
      sum += src[base + ((i + radius + 1) % n) * step] - src[base + ((i - radius + n) % n) * step];
    }
  }
  return out;
}

/** Noise with features about rx by ry pixels, scaled to a standard deviation of one. */
function grain(n, rx, ry, rnd) {
  let f = Float32Array.from({ length: n * n }, () => rnd() - 0.5);
  for (let pass = 0; pass < 2; pass++) {
    if (rx) f = blur(f, n, rx, 1, n);
    if (ry) f = blur(f, n, ry, n, 1);
  }
  let square = 0;
  for (const v of f) square += v * v;
  const scale = 1 / Math.sqrt(square / f.length);
  return f.map((v) => v * scale);
}

function surface(n, height, tone, relief) {
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const dx = height[y * n + ((x + 1) % n)] - height[y * n + ((x + n - 1) % n)];
      const dy = height[((y + 1) % n) * n + x] - height[((y + n - 1) % n) * n + x];
      const byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
      data.set([byte(dx * relief + 0.5), byte(dy * relief + 0.5), byte(tone[i]), 255], i * 4);
    }
  }
  const tex = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** Eight strakes a tile, two planks long, with caulked seams and trenails at the butts. */
function drawOak() {
  const n = 1024;
  const strakes = 8;
  const rnd = mulberry(1805);
  const fibre = grain(n, 40, 0, rnd);
  const figure = grain(n, 90, 3, rnd);
  const stain = grain(n, 60, 60, rnd);
  const butt = Array.from({ length: strakes }, rnd);
  const planks = Array.from({ length: strakes * 2 }, rnd);
  const height = new Float32Array(n * n);
  const tone = new Float32Array(n * n);
  const clamp = (v) => Math.max(0, Math.min(1, v));
  for (let y = 0; y < n; y++) {
    const strake = Math.floor((y / n) * strakes);
    const across = ((y / n) * strakes) % 1;
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const run = (x / n) * 2 + butt[strake];
      const along = run % 1;
      const plank = planks[strake * 2 + (Math.floor(run) % 2)];
      const toSeam = Math.min((Math.min(across, 1 - across) * n) / strakes, (Math.min(along, 1 - along) * n) / 2);
      const seam = clamp(toSeam / 3.2);
      const fromEnd = (Math.min(along, 1 - along) * n) / 2;
      const nailY = ((across < 0.5 ? across - 0.27 : across - 0.73) * n) / strakes;
      const nail = clamp((Math.hypot(Math.min(Math.abs(fromEnd - 11), Math.abs(fromEnd - 21)), nailY) - 1.5) / 2.2);
      const wood = fibre[i] * 0.6 + figure[i] * 0.6;
      tone[i] = (0.8 + 0.2 * (plank - 0.5) + 0.05 * wood + 0.03 * stain[i]) * (0.42 + 0.58 * seam) * (0.55 + 0.45 * nail);
      height[i] = seam ** 0.7 + 0.05 * wood + 0.25 * nail + 0.1 * plank;
    }
  }
  return surface(n, height, tone, 0.35);
}

/** Flax canvas: soft creases from handling, a fine weave and weather stains. */
function drawCanvas() {
  const n = 512;
  const rnd = mulberry(1798);
  const creases = grain(n, 5, 14, rnd);
  const folds = grain(n, 26, 26, rnd);
  const weave = grain(n, 0, 0, rnd);
  const height = creases.map((v, i) => v * 0.35 + folds[i] * 1.6 + weave[i] * 0.03);
  const tone = creases.map((v, i) => 0.8 + 0.012 * v + 0.014 * folds[i] + 0.012 * weave[i]);
  return surface(n, height, tone, 0.55);
}

let oak = null;
let sailcloth = null;
export const oakTexture = () => (oak ??= drawOak());
export const canvasTexture = () => (sailcloth ??= drawCanvas());
