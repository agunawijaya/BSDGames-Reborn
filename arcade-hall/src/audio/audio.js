// Procedural sound for the hall — Web Audio synthesis only, no samples.
// Muted by default; nothing is created until the visitor turns sound on.
//
//   room tone   air conditioning (filtered brown noise), mains hum, a slow swell
//   zone tint   each zone retunes a quiet two-oscillator drone and the air filter
//   events      across the floor: attract tunes, buttons, a coin drop, a high-score run
//   cabinet     CRT flyback whine + an attract jingle generated from the game's name
//   UI          relay tick (move), two-note blips (open/close), a coin for Play

import { hash, rng, store } from '../util.js';

const ZONE_TONE = {
  // root Hz, filter Hz, character
  'adventure-and-rpg': [110.0, 520, 'hollow'],
  'board-games': [98.0, 700, 'warm'],
  'card-games': [130.8, 820, 'warm'],
  'puzzle-and-word-games': [146.8, 1100, 'bright'],
  'arcade-and-action': [164.8, 1500, 'bright'],
  'simulation-and-strategy': [82.4, 600, 'radar'],
  'cryptography-text-toys': [123.5, 950, 'morse'],
  'math-number-utilities': [138.6, 1200, 'bright'],
  'display-toys': [92.5, 680, 'hollow'],
  'fun-fortune-info': [103.8, 760, 'warm'],
  'administration': [73.4, 420, 'hollow'],
};

export function createAudio() {
  let ctx = null;
  let enabled = false;
  let N = {};           // nodes
  let eventTimer = 0;
  let zone = null;
  let whine = null;

  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const master = ctx.createGain();
    master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 3;
    master.connect(comp).connect(ctx.destination);

    // Brown noise buffer, 4 s, looped.
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
    const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
    const air = ctx.createBiquadFilter(); air.type = 'lowpass'; air.frequency.value = 480; air.Q.value = 0.4;
    const airGain = ctx.createGain(); airGain.gain.value = 0.22;
    noise.connect(air).connect(airGain).connect(master);
    // HVAC swell: a very slow LFO on the air filter.
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.045;
    const lfoAmt = ctx.createGain(); lfoAmt.gain.value = 120;
    lfo.connect(lfoAmt).connect(air.frequency);

    // Mains hum 60 Hz + harmonics.
    const hum = ctx.createGain(); hum.gain.value = 0.018;
    for (const [f, g] of [[60, 1], [120, 0.55], [180, 0.25], [240, 0.08]]) {
      const o = ctx.createOscillator(); o.frequency.value = f;
      const og = ctx.createGain(); og.gain.value = g;
      o.connect(og).connect(hum); o.start();
    }
    hum.connect(master);

    // Zone drone: two triangles a fifth apart through a gentle low-pass.
    const droneF = ctx.createBiquadFilter(); droneF.type = 'lowpass'; droneF.frequency.value = 600; droneF.Q.value = 0.7;
    const droneG = ctx.createGain(); droneG.gain.value = 0;
    const d1 = ctx.createOscillator(); d1.type = 'triangle'; d1.frequency.value = 110;
    const d2 = ctx.createOscillator(); d2.type = 'triangle'; d2.frequency.value = 165; d2.detune.value = 6;
    d1.connect(droneF); d2.connect(droneF); droneF.connect(droneG).connect(master);

    const fx = ctx.createGain(); fx.gain.value = 0.9; fx.connect(master);
    noise.start(); lfo.start(); d1.start(); d2.start();
    N = { master, air, airGain, droneF, droneG, d1, d2, fx, noiseBuf: buf };
  }

  const now = () => ctx.currentTime;

  function setMaster(v, t = 0.6) {
    if (!ctx) return;
    N.master.gain.cancelScheduledValues(now());
    N.master.gain.setTargetAtTime(v, now(), t / 3);
  }

  function scheduleEvents() {
    clearTimeout(eventTimer);
    if (!enabled) return;
    eventTimer = setTimeout(() => { randomEvent(); scheduleEvents(); }, 3500 + Math.random() * 9000);
  }

  function noiseBurst({ at = now(), dur = 0.1, freq = 2000, q = 2, gain = 0.1, gate = 0 }) {
    const src = ctx.createBufferSource(); src.buffer = N.noiseBuf; src.playbackRate.value = 4;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(bp).connect(g).connect(N.fx);
    if (gate) {
      // Rhythmic gating: a line printer's hammer bank.
      for (let t = 0; t < dur; t += 1 / gate) {
        g.gain.setValueAtTime(gain, at + t);
        g.gain.setValueAtTime(gain * 0.15, at + t + 0.45 / gate);
      }
      g.gain.setValueAtTime(0, at + dur);
    } else {
      g.gain.setValueAtTime(gain, at);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    }
    src.start(at, Math.random() * 3); src.stop(at + dur + 0.05);
  }

  function tone({ at = now(), f = 440, dur = 0.12, type = 'square', gain = 0.06, to = null, attack = 0.004 }) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, at);
    if (to) o.frequency.exponentialRampToValueAtTime(to, at + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(gain, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g).connect(N.fx); o.start(at); o.stop(at + dur + 0.05);
  }

  function randomEvent() {
    if (!ctx || !enabled) return;
    const r = Math.random();
    const far = 0.3;
    if (r < 0.45) {
      // a cabinet somewhere across the floor plays a few notes of its attract tune
      const base = 330 * 2 ** (Math.floor(Math.random() * 7) / 12);
      let t = now();
      for (let i = 0; i < 4 + Math.floor(Math.random() * 4); i++) { tone({ at: t, f: base * 2 ** ([0, 3, 5, 7, 10, 12][Math.floor(Math.random() * 6)] / 12), dur: 0.1, gain: 0.03 * far }); t += 0.11; }
    } else if (r < 0.7) {
      // buttons being hammered
      for (let i = 0; i < 3 + Math.random() * 6; i++) noiseBurst({ at: now() + i * (0.07 + Math.random() * 0.1), dur: 0.015, freq: 2400, q: 5, gain: 0.09 * far });
    } else if (r < 0.88) {
      // a coin drops into a coin mech
      tone({ f: 1760, dur: 0.3, type: 'sine', gain: 0.03 * far, to: 1700 });
      noiseBurst({ at: now() + 0.28, dur: 0.1, freq: 420, q: 1, gain: 0.12 * far });
    } else {
      // someone scores: a short rising run
      for (let i = 0; i < 5; i++) tone({ at: now() + i * 0.06, f: 520 * 2 ** (i / 5), dur: 0.08, type: 'square', gain: 0.025 * far });
    }
    const character = zone && ZONE_TONE[zone]?.[2];
    if (character === 'radar' && Math.random() < 0.5) tone({ f: 1320, dur: 0.5, type: 'sine', gain: 0.02 });
    if (character === 'morse' && Math.random() < 0.6) {
      let t = now();
      for (const s of '.-.. -.-'.split('')) { if (s !== ' ') tone({ at: t, f: 760, dur: s === '.' ? 0.06 : 0.18, type: 'sine', gain: 0.018 }); t += s === '.' ? 0.12 : s === '-' ? 0.24 : 0.2; }
    }
  }

  function applyZone() {
    if (!ctx) return;
    const [root, filt] = ZONE_TONE[zone] ?? [87.3, 460];
    const t = now();
    N.d1.frequency.setTargetAtTime(root, t, 0.8);
    N.d2.frequency.setTargetAtTime(root * 1.5, t, 0.8);
    N.droneF.frequency.setTargetAtTime(filt, t, 0.8);
    N.air.frequency.setTargetAtTime(380 + filt * 0.25, t, 1.2);
    N.droneG.gain.setTargetAtTime(zone ? 0.035 : 0.012, t, 1.0);
  }

  function stopWhine() {
    if (!whine) return;
    const w = whine; whine = null;
    w.g.gain.setTargetAtTime(0, now(), 0.15);
    setTimeout(() => { try { w.o.stop(); w.b.stop(); } catch { /* already stopped */ } }, 800);
  }

  const api = {
    get enabled() { return enabled; },
    toggle() {
      enabled = !enabled;
      store('sound', enabled);
      if (enabled) {
        if (!ctx) build();
        ctx.resume();
        setMaster(0.7);
        applyZone();
        scheduleEvents();
      } else if (ctx) {
        setMaster(0, 0.3);
        clearTimeout(eventTimer);
        stopWhine();
      }
      return enabled;
    },
    setZone(id) { zone = id; if (enabled) applyZone(); },
    focusCabinet(g) {
      if (!enabled || !ctx) return;
      stopWhine();
      if (g.state !== 'playable') { noiseBurst({ dur: 0.08, freq: 180, q: 1, gain: 0.12 }); return; }
      // CRT: flyback whine (quiet, high) and a 100 Hz buzz from the deflection yoke.
      const o = ctx.createOscillator(); o.frequency.value = 15734;
      const b = ctx.createOscillator(); b.type = 'sawtooth'; b.frequency.value = 100;
      const bf = ctx.createBiquadFilter(); bf.type = 'lowpass'; bf.frequency.value = 300;
      const g0 = ctx.createGain(); g0.gain.value = 0;
      const og = ctx.createGain(); og.gain.value = 0.006;
      const bg = ctx.createGain(); bg.gain.value = 0.018;
      o.connect(og).connect(g0); b.connect(bf).connect(bg).connect(g0); g0.connect(N.fx);
      g0.gain.setTargetAtTime(1, now(), 0.2);
      o.start(); b.start();
      whine = { o, b, g: g0 };
      // Attract jingle: 8 notes from a pentatonic scale, seeded by the name.
      const R = rng(hash(g.name));
      const scale = [0, 3, 5, 7, 10, 12, 15, 17];
      const base = 220 * 2 ** (Math.floor(R() * 5) / 12);
      let t = now() + 0.15;
      for (let i = 0; i < 8; i++) {
        const f = base * 2 ** (scale[Math.floor(R() * scale.length)] / 12);
        const d = R() < 0.3 ? 0.18 : 0.09;
        tone({ at: t, f, dur: d * 1.4, type: i % 4 === 3 ? 'triangle' : 'square', gain: 0.035 });
        t += d;
      }
    },
    blur() { stopWhine(); },
    ui(kind) {
      if (!enabled || !ctx) return;
      if (kind === 'tick') noiseBurst({ dur: 0.012, freq: 2600, q: 5, gain: 0.16 });
      else if (kind === 'open') { tone({ f: 660, dur: 0.07, gain: 0.04 }); tone({ at: now() + 0.07, f: 990, dur: 0.09, gain: 0.04 }); }
      else if (kind === 'close') { tone({ f: 880, dur: 0.07, gain: 0.035 }); tone({ at: now() + 0.07, f: 587, dur: 0.1, gain: 0.035 }); }
      else if (kind === 'coin') {
        tone({ f: 1760, dur: 0.35, type: 'sine', gain: 0.05, to: 1700 });
        tone({ at: now() + 0.02, f: 2637, dur: 0.25, type: 'sine', gain: 0.025 });
        noiseBurst({ at: now() + 0.32, dur: 0.12, freq: 400, q: 1, gain: 0.2 });
      }
    },
    suspend() { if (ctx && enabled) { stopWhine(); ctx.suspend(); clearTimeout(eventTimer); } },
    resume() { if (ctx && enabled) { ctx.resume(); scheduleEvents(); } },
  };
  return api;
}
