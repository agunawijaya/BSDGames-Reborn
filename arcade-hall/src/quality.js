// Quality ladder (ADR-007 D4):  high → low → lite → directory
//
//   high       planar floor reflection, bloom, zone lights, haze, dust
//   low        no reflection, half-resolution bloom, emissive-only zones
//   lite       no post-processing, simple materials, render on demand, pixel ratio 1
//   directory  no WebGL — the 2D Directory
//
// Software renderers (SwiftShader, llvmpipe, Microsoft Basic Render) and
// forced-colors mode open the Directory first; the hall can still be entered
// in Lite from there. A slow first few seconds step the tier down.

import { store } from './util.js';

export const TIERS = ['high', 'low', 'lite', 'directory'];

let probe = null;
export function probeGPU() {
  if (probe) return probe;
  probe = { webgl2: false, renderer: '', software: false, caveat: false };
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2', { powerPreference: 'high-performance' });
    if (gl) {
      probe.webgl2 = true;
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      probe.renderer = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
      probe.software = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(probe.renderer);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      const c2 = document.createElement('canvas');
      const gl2 = c2.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
      probe.caveat = !gl2;
      gl2?.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch { /* no WebGL */ }
  return probe;
}

/** The tier to start in, and why (shown in Settings). */
export function initialTier() {
  const url = new URLSearchParams(location.search).get('quality');
  const gpu = probeGPU();
  if (!gpu.webgl2) return { tier: 'directory', reason: 'WebGL 2 is not available in this browser, so the hall opens as the Directory.', forced: true };
  if (url && TIERS.includes(url)) return { tier: url, reason: 'Set by ?quality= in the address.' };
  const saved = store('tier');
  if (saved && TIERS.includes(saved)) return { tier: saved, reason: 'Your saved choice on this device.' };
  if (matchMedia('(forced-colors: active)').matches) return { tier: 'directory', reason: 'Forced-colours mode is on; the Directory reads best with it.' };
  if (gpu.software || gpu.caveat) return { tier: 'directory', reason: `No hardware GPU detected (${gpu.renderer || 'software renderer'}). The Directory is instant; the hall can run in Lite.`, softwareGPU: true };
  const small = Math.min(screen.width, screen.height) < 700 && matchMedia('(pointer: coarse)').matches;
  const mem = navigator.deviceMemory ?? 8;
  if (mem <= 2) return { tier: 'lite', reason: 'A low-memory device — the hall starts in Lite.' };
  if (small || mem <= 4) return { tier: 'low', reason: 'A phone or low-memory device — the hall starts in Low.' };
  return { tier: 'high', reason: 'A hardware GPU was detected.' };
}

export const nextTierDown = (t) => TIERS[Math.min(TIERS.indexOf(t) + 1, TIERS.length - 2)]; // never auto-drop to directory
