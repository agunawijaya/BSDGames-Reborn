// Cabinet screens.
//
//   playable     a still frame (the port's hero screenshot) on every lit cabinet;
//                on the focused cabinet only, an attract loop that crossfades the
//                port's own screenshots through the CRT shader (ADR-007 D6)
//   no shots     a lit screen showing the ORIGINAL binary's text capture
//   coming soon  a dark tube holding a faint burn-in ghost of that capture
//
// Images are the port's media/ screenshots — content, lazy-loaded, never
// shipped by the hall. Everything else on a screen is drawn at run time.

import * as THREE from 'three';
import { makeCanvas } from './textures.js';
import { drawVector } from './vectorfont.js';
import { fetchText } from '../util.js';

export function screenMaterial(zoneColor) {
  return new THREE.ShaderMaterial({
    uniforms: {
      mapA: { value: null }, mapB: { value: null }, burn: { value: null },
      hasA: { value: 0 }, hasB: { value: 0 }, mixAB: { value: 0 },
      power: { value: 0 }, burnAmt: { value: 0 }, bright: { value: 1.55 },
      time: { value: 0 }, still: { value: 0 }, tint: { value: new THREE.Color(zoneColor) }, focus: { value: 0 },
    },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D mapA; uniform sampler2D mapB; uniform sampler2D burn;
      uniform float hasA, hasB, mixAB, power, burnAmt, bright, time, still, focus;
      uniform vec3 tint;
      varying vec2 vUv;
      vec2 barrel(vec2 uv) { vec2 c = uv * 2.0 - 1.0; c *= 1.0 + 0.05 * dot(c, c); return c * 0.5 + 0.5; }
      float roundedMask(vec2 uv) {
        vec2 q = abs(uv * 2.0 - 1.0) - vec2(0.9);
        float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.1;
        return 1.0 - smoothstep(-0.01, 0.01, d);
      }
      void main() {
        vec2 uv = barrel(vUv);
        float inside = roundedMask(uv);
        vec3 a = hasA > 0.5 ? texture2D(mapA, uv).rgb : vec3(0.0);
        vec3 b = hasB > 0.5 ? texture2D(mapB, uv).rgb : a;
        vec3 img = mix(a, b, mixAB);
        float scan = 0.74 + 0.26 * sin(uv.y * 290.0 * 3.14159);
        float mask = 0.92 + 0.08 * sin(uv.x * 640.0 * 3.14159);
        float roll = 1.0 - (1.0 - still) * 0.06 * (1.0 - smoothstep(0.0, 0.09, abs(fract(uv.y * 0.6 - time * 0.05) - 0.5)));
        vec3 on = img * scan * mask * roll * bright * (1.0 + focus * 0.12);
        vec3 ghost = texture2D(burn, uv).rgb * burnAmt;
        vec3 off = vec3(0.010, 0.012, 0.014) + ghost;
        vec3 col = mix(off, on, power);
        float vig = 1.0 - 0.55 * smoothstep(0.35, 1.05, length((uv - 0.5) * vec2(1.05, 1.25)) * 1.5);
        col *= vig;
        // curved-glass reflection of the room: a soft sheen top-left, always present
        float sheen = smoothstep(0.62, 0.0, length((vUv - vec2(0.26, 0.8)) * vec2(1.0, 1.6))) * 0.045;
        col += vec3(sheen) * (1.0 - power * 0.6);
        col = mix(vec3(0.006), col, inside);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

const W4 = 640, H3 = 480;

function cover(ctx, img, w, h) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

/** Render a text capture as terminal phosphor text. */
export function drawCapture(ctx, text, w, h, { color = '#39ff14', dim = 1, bg = '#020302' } = {}) {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const lines = text.replace(/\t/g, '        ').split('\n').slice(0, 24);
  const cols = Math.min(80, Math.max(20, ...lines.map((l) => l.length)));
  const fs = Math.min(h / 25, (w / cols) / 0.6);
  ctx.font = `500 ${fs}px "IBM Plex Mono", monospace`;
  ctx.fillStyle = color;
  ctx.globalAlpha = dim;
  ctx.shadowColor = color;
  ctx.shadowBlur = fs * 0.5;
  const x0 = (w - cols * fs * 0.6) / 2;
  lines.forEach((l, i) => ctx.fillText(l.slice(0, 80), x0, fs * (i + 1.1)));
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

function titleCard(ctx, g, w, h) {
  ctx.fillStyle = '#030405';
  ctx.fillRect(0, 0, w, h);
  const c = g.zone.color;
  let size = h * 0.16;
  if (g.name.length * size > w * 0.8) size = (w * 0.8) / g.name.length;
  drawVector(ctx, g.name, w / 2, h * 0.52, { size, color: c, align: 'center', glow: 1.1 });
  drawVector(ctx, 'PRESS ENTER', w / 2, h * 0.78, { size: h * 0.045, color: '#e9e4d8', align: 'center', glow: 0.6, alpha: 0.8 });
}

export class ScreenManager {
  constructor({ tier, onDirty }) {
    this.tier = tier;
    this.onDirty = onDirty ?? (() => {});
    this.stills = new Map();     // exhibit index → { canvas, tex, state }
    this.queue = [];
    this.loading = 0;
    this.attract = null;         // { ex, port, urls, i, a, b, t, phase }
    this.scale = tier === 'high' ? 1 : tier === 'low' ? 0.75 : 0.5;
  }

  /** Make sure an exhibit's resting screen is painted (lazy; call for nearby zones). */
  ensure(ex) {
    const key = ex.index;
    if (this.stills.has(key) || !ex.screenMat) return;
    const w = Math.round(W4 * this.scale), h = Math.round(H3 * this.scale);
    const canvas = makeCanvas(w, h);
    const ctx = canvas.getContext('2d');
    const g = ex.game;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    const entry = { canvas, tex, ready: false };
    this.stills.set(key, entry);
    const mat = ex.screenMat;
    if (g.state === 'playable') {
      titleCard(ctx, g, w, h);
      tex.needsUpdate = true;
      mat.uniforms.mapA.value = tex; mat.uniforms.hasA.value = 1; mat.uniforms.power.value = 1;
      const port = g.releasedPorts.find((p) => p.slug === g.defaultPort) ?? g.releasedPorts[0];
      const hero = port?.hero ?? g.releasedPorts.map((p) => p.hero).find(Boolean);
      if (hero) this.enqueue(async () => { const img = await loadImage(hero); cover(ctx, img, w, h); tex.needsUpdate = true; entry.ready = true; this.onDirty(); });
      else if (g.captures.length) this.enqueue(async () => { drawCapture(ctx, await fetchText(g.captures[0].txt), w, h, { color: g.zone.color }); tex.needsUpdate = true; entry.ready = true; this.onDirty(); });
    } else {
      mat.uniforms.power.value = 0;
      mat.uniforms.burn.value = tex;
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      tex.needsUpdate = true;
      if (g.captures.length) {
        this.enqueue(async () => {
          drawCapture(ctx, await fetchText(g.captures[0].txt), w, h, { color: '#9fd7a8', bg: '#000', dim: 1 });
          // burn-in is soft: blur by drawing the canvas onto itself at a slight scale
          ctx.globalAlpha = 0.5; ctx.filter = 'blur(1.5px)'; ctx.drawImage(canvas, 0, 0); ctx.filter = 'none'; ctx.globalAlpha = 1;
          tex.needsUpdate = true; entry.ready = true; this.onDirty();
        });
        mat.uniforms.burnAmt.value = 0.17;
      }
    }
  }

  enqueue(job) {
    this.queue.push(job);
    this.pump();
  }
  pump() {
    while (this.loading < 2 && this.queue.length) {
      const job = this.queue.shift();
      this.loading++;
      job().catch(() => {}).finally(() => { this.loading--; this.pump(); });
    }
  }

  /** Start the attract loop on one cabinet (the focused one); stop it elsewhere. */
  focus(ex, portSlug) {
    if (this.attract && this.attract.ex === ex && this.attract.port === portSlug) return;
    this.stopAttract();
    if (!ex || ex.game.state !== 'playable') return;
    const g = ex.game;
    const port = g.releasedPorts.find((p) => p.slug === portSlug) ?? g.releasedPorts.find((p) => p.slug === g.defaultPort) ?? g.releasedPorts[0];
    const urls = port?.screenshots.length ? [port.hero, ...port.screenshots.filter((s) => s !== port.hero)].filter(Boolean) : [];
    if (!urls.length) return;
    const w = Math.round(1024 * this.scale), h = Math.round(768 * this.scale);
    const mk = () => { const c = makeCanvas(w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return { c, t }; };
    const a = mk(), b = mk();
    this.attract = { ex, port: portSlug, urls, i: 0, a, b, t: 0, fading: false, next: null };
    const first = urls[0];
    loadImage(first).then((img) => {
      if (this.attract?.ex !== ex) return;
      cover(a.c.getContext('2d'), img, w, h); a.t.needsUpdate = true;
      const u = ex.screenMat.uniforms;
      u.mapA.value = a.t; u.hasA.value = 1; u.mixAB.value = 0; u.hasB.value = 0;
      this.onDirty();
    }).catch(() => {});
  }

  stopAttract() {
    const at = this.attract;
    if (!at) return;
    this.attract = null;
    const u = at.ex.screenMat.uniforms;
    const still = this.stills.get(at.ex.index);
    u.mapA.value = still?.tex ?? null; u.hasA.value = still ? 1 : 0; u.hasB.value = 0; u.mixAB.value = 0;
    at.a.t.dispose(); at.b.t.dispose();
  }

  /** Advance the attract crossfade. Returns true if the frame changed. */
  update(dt, reducedMotion) {
    const at = this.attract;
    if (!at || at.urls.length < 2) return false;
    const hold = reducedMotion ? 6 : 3.4, fade = reducedMotion ? 0.01 : 0.9;
    at.t += dt;
    const u = at.ex.screenMat.uniforms;
    if (!at.fading && at.t > hold && !at.loadingNext) {
      at.loadingNext = true;
      const idx = (at.i + 1) % at.urls.length;
      loadImage(at.urls[idx]).then((img) => {
        if (this.attract !== at) return;
        cover(at.b.c.getContext('2d'), img, at.b.c.width, at.b.c.height); at.b.t.needsUpdate = true;
        u.mapB.value = at.b.t; u.hasB.value = 1;
        at.i = idx; at.fading = true; at.t = 0; at.loadingNext = false;
      }).catch(() => { at.loadingNext = false; at.t = 0; });
    }
    if (at.fading) {
      u.mixAB.value = Math.min(1, at.t / fade);
      if (u.mixAB.value >= 1) {
        // swap: B becomes A
        [at.a, at.b] = [at.b, at.a];
        u.mapA.value = at.a.t; u.mixAB.value = 0; u.hasB.value = 0;
        at.fading = false; at.t = 0;
      }
      return true;
    }
    return false;
  }

  dispose() {
    this.stopAttract();
    for (const s of this.stills.values()) s.tex.dispose();
    this.stills.clear();
  }
}

const imageCache = new Map();
export function loadImage(url) {
  if (!imageCache.has(url)) {
    imageCache.set(url, new Promise((res, rej) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => res(img);
      img.onerror = () => { imageCache.delete(url); rej(new Error('image ' + url)); };
      img.src = url;
    }));
  }
  return imageCache.get(url);
}
