// The 3D hall — Night Shift (ADR-007, art-direction.md).
//
// createHall() builds the terminal room from the manifest and returns a small
// controller the DOM side drives through routes: goEntrance, focusZone,
// focusGame, focusHeritage, next/prev, back, pause/resume, setTier.
//
// Performance rules (ADR-007 D4/D6):
//   - one render loop, stopped entirely when the hall is hidden or a port plays
//   - only the focused cabinet animates its screen; everything else is still
//   - Lite renders on demand (camera moving, a texture arriving, a fade)
//   - a slow start steps the tier down once, and says so

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAPass } from 'three/addons/postprocessing/FXAAPass.js';
import { computeLayout } from './layout.js';
import { buildRoom } from './room.js';
import { buildAtmosphere } from './atmosphere.js';
import { createExhibitKit, buildExhibit } from './cabinets.js';
import { ScreenManager } from './screens.js';
import { zoneSign, statusBoard } from './signs.js';
import { buildHeritage } from './heritage.js';
import { CameraRig } from './camera.js';
import { nextTierDown } from '../quality.js';

const FONTS = ['400 40px "Tilt Neon"', '800 40px Fraunces', 'italic 800 40px Fraunces', '400 40px Bungee', '800 40px "Big Shoulders Stencil Display"', '600 40px "IBM Plex Mono"', '500 40px "IBM Plex Mono"', '700 40px "IBM Plex Sans Condensed"', '600 40px Caveat'];

export async function createHall(opts) {
  const { container, manifest: m, audio } = opts;
  let tier = opts.tier;
  let reducedMotion = opts.reducedMotion;
  const cb = opts;

  // Web fonts shape the marquees; wait briefly for them, never forever.
  await Promise.race([Promise.all(FONTS.map((f) => document.fonts.load(f).catch(() => {}))), new Promise((r) => setTimeout(r, 2500))]);

  const renderer = new THREE.WebGLRenderer({ antialias: tier === 'lite', powerPreference: 'high-performance', alpha: false, stencil: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x05070b, 1);
  container.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.tabIndex = -1;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070b);
  scene.fog = new THREE.FogExp2(0x06070a, 0.016);
  const camera = new THREE.PerspectiveCamera(58, 1, 0.05, 90);
  const rig = new CameraRig(camera);
  rig.reducedMotion = reducedMotion;

  const layout = computeLayout(m);

  // Ambient: a dim, neutral room tone; the colour comes from cabinets and neon.
  const hemi = new THREE.HemisphereLight(0x9a9cb4, 0x141418, tier === 'lite' ? 6.5 : 3.0);
  const amb = new THREE.AmbientLight(0x2a2a34, tier === 'lite' ? 2.0 : 0.8);
  scene.add(hemi, amb);

  let built = null;
  let composer = null;
  let bloom = null;
  const sizeV = new THREE.Vector2();

  function buildWorld() {
    const room = buildRoom(layout, { tier, renderer });
    const atmo = buildAtmosphere(layout, { tier, reducedMotion });
    const kit = createExhibitKit(tier);
    const exhibits = layout.exhibits.map((ex) => buildExhibit(kit, ex));
    // One neon name per half-row, hung above it (dm's glass case has its plaque instead).
    const signs = layout.bays.filter((bay) => bay.zone.id !== 'administration').map((bay) => {
      const s = zoneSign(bay.zone, { width: 2.3, ceiling: layout.room.height, y: bay.signPos[1] });
      s.group.position.x = bay.signPos[0];
      s.group.position.z = bay.signPos[2];
      scene.add(s.group);
      return s;
    });
    const board = statusBoard(m);
    board.group.position.set(...layout.entrance.board);
    board.group.rotation.y = 0; // faces the visitor walking in
    scene.add(board.group);
    const heritage = buildHeritage(m, layout, kit);
    scene.add(room.group, atmo.group, heritage.group);
    exhibits.forEach((e) => scene.add(e.group));
    // Special lights: a spot on dm's glass case, a warm lamp over the counter terminal.
    const extra = [];
    if (tier !== 'lite') {
      const caseEx = exhibits.find((e) => e.ex.kind === 'case');
      if (caseEx) {
        const spot = new THREE.SpotLight(0xfff4e6, 7, 6, 0.42, 0.6, 1.4);
        spot.position.set(caseEx.ex.pos[0], layout.room.height - 0.1, caseEx.ex.pos[2] + 0.6);
        spot.target.position.set(caseEx.ex.pos[0], 0.6, caseEx.ex.pos[2]);
        scene.add(spot, spot.target);
        extra.push(spot, spot.target);
      }
      const lamp = new THREE.PointLight(0xffd8a8, 4, 5, 1.6);
      lamp.position.copy(heritage.lampPos);
      scene.add(lamp);
      extra.push(lamp);
    }
    const hits = exhibits.map((e) => e.hit);
    return { room, atmo, kit, exhibits, signs, board, heritage, hits, extra };
  }

  const screens = new ScreenManager({ tier, onDirty: () => { dirty = true; } });
  built = buildWorld();
  built.exhibits.forEach((e) => screens.ensure(e.ex));

  function setupPipeline() {
    // Software renderers (SwiftShader, llvmpipe) pay per pixel: Lite renders them at 60% scale.
    const dpr = Math.min(window.devicePixelRatio || 1, tier === 'high' ? 1.5 : tier === 'low' ? 1 : opts.software ? 0.6 : 0.85);
    renderer.setPixelRatio(dpr);
    const w = container.clientWidth || window.innerWidth, h = container.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    renderer.getDrawingBufferSize(sizeV);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    composer?.dispose?.();
    composer = null; bloom = null;
    if (tier !== 'lite') {
      renderer.getDrawingBufferSize(sizeV);
      // No MSAA on the composer target: a multisampled half-float target renders black on some
      // ANGLE/D3D11 drivers. High gets FXAA after tone mapping instead.
      const rt = new THREE.WebGLRenderTarget(sizeV.x, sizeV.y, { type: THREE.HalfFloatType, samples: 0 });
      composer = new EffectComposer(renderer, rt);
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);
      composer.addPass(new RenderPass(scene, camera));
      const res = tier === 'high' ? new THREE.Vector2(w, h) : new THREE.Vector2(w / 2, h / 2);
      bloom = new UnrealBloomPass(res, tier === 'high' ? 0.62 : 0.5, 0.55, 0.86);
      composer.addPass(bloom);
      composer.addPass(new OutputPass());
      if (tier === 'high') composer.addPass(new FXAAPass());
    }
    built.atmo.setPixelScale(dpr * (h / 900));
    // The floor mirror follows the drawing buffer (half resolution).
    built.room.mirror?.getRenderTarget().setSize(Math.round(sizeV.x * 0.5), Math.round(sizeV.y * 0.5));
    // Keep at least ~64° of horizontal view on portrait screens.
    const aspect = w / h;
    camera.fov = aspect < 1.1 ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(64) / 2) / aspect)) : 58;
    camera.updateProjectionMatrix();
    applyPanelOffset();
    dirty = true;
  }

  // ───────────── navigation state ─────────────
  const order = built.exhibits; // same order as layout.exhibits (zone by zone)
  const byGame = new Map(order.map((e) => [e.ex.game.name, e]));
  let level = 'entrance';
  let focused = null;
  let zoneIdx = -1;
  let hovered = null;
  let dirty = true;
  let running = false;
  let paused = false;
  let panelOffsetPx = 0;
  let panelOpenNow = false;

  function setFocused(e, portSlug) {
    if (focused && focused !== e) focused.setFocus(false);
    focused = e;
    if (e) {
      e.setFocus(true);
      screens.focus(e.ex, portSlug ?? e.ex.game.defaultPort);
      audio?.focusCabinet(e.ex.game);
    } else {
      screens.focus(null);
      audio?.blur();
    }
    dirty = true;
  }

  function zoneOfExhibit(e) { return e.ex.bay.zone; }

  function announceFocus() {
    const zone = level === 'entrance' || level === 'heritage' ? null : level === 'zone' ? layout.bays[zoneIdx]?.zone : zoneOfExhibit(focused);
    audio?.setZone(zone?.id ?? null);
    // the zone's games in the order they stand on screen, left to right
    const row = zone ? order.filter((e) => e.ex.bay.zone === zone).map((e) => e.ex.game) : [];
    cb.onFocus?.(level === 'exhibit' ? focused.ex.game : null, zone, row);
  }

  function fly(stop) {
    const d = rig.go(stop);
    if (reducedMotion) flash();
    dirty = true;
    return d;
  }

  function flash() {
    const el = renderer.domElement;
    el.style.transition = 'none';
    el.style.opacity = '0.25';
    requestAnimationFrame(() => { el.style.transition = 'opacity .22s'; el.style.opacity = '1'; });
  }

  const api = {
    goEntrance() {
      level = 'entrance'; zoneIdx = -1;
      setFocused(null);
      fly(layout.entrance.stop);
      announceFocus();
    },
    focusZone(id) {
      const i = layout.bays.findIndex((b) => b.zone.id === id);
      if (i < 0) return api.goEntrance();
      level = 'zone'; zoneIdx = i;
      setFocused(null);
      fly(layout.bays[i].stop);
      announceFocus();
    },
    focusGame(name, portSlug) {
      const e = byGame.get(name);
      if (!e) return;
      const same = focused === e && level === 'exhibit';
      level = 'exhibit';
      zoneIdx = layout.bays.indexOf(e.ex.bay);
      setFocused(e, portSlug);
      if (!same) fly(e.ex.stop);
      announceFocus();
    },
    focusHeritage() {
      level = 'heritage'; zoneIdx = -1;
      setFocused(null);
      fly(layout.heritage.stop);
      announceFocus();
    },
    next() { step(1); },
    prev() { step(-1); },
    back() {
      if (level === 'exhibit') { const z = zoneOfExhibit(focused); api.focusZone(z.id); replaceHash('#/zone/' + z.id); }
      else if (level === 'zone' || level === 'heritage') { api.goEntrance(); replaceHash('#/hall'); }
      audio?.ui('close');
    },
    handleKey(e, { panelOpen }) {
      panelOpenNow = panelOpen;
      const k = e.key;
      if (k === 'ArrowRight' || k === 'd' || k === 'D') { step(1); return true; }
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') { step(-1); return true; }
      if (k === 'PageDown' || k === 'e' || k === 'E') { zoneStep(1); return true; }
      if (k === 'PageUp' || k === 'q' || k === 'Q') { zoneStep(-1); return true; }
      if (k === 'ArrowUp' || k === 'w' || k === 'W') { walkIn(); return true; }
      if (k === 'ArrowDown' || k === 's' || k === 'S') { if (!panelOpen) api.back(); return true; }
      if ((k === 'Enter' || k === ' ') && !panelOpen) { activate(); return true; }
      return false;
    },
    pause() { paused = true; running = false; },
    resume() { if (!paused && running) return; paused = false; dirty = true; start(); },
    setTier(t) {
      if (t === tier || t === 'directory') return;
      tier = t;
      rebuild();
    },
    setReducedMotion(v) { reducedMotion = v; rig.reducedMotion = v; built.room.setReducedMotion(v); built.atmo.setReducedMotion(v); dirty = true; },
    setHighContrast(v) { renderer.toneMappingExposure = v ? 1.3 : 1.05; dirty = true; },
    setPanelOffset(px) { panelOffsetPx = px; applyPanelOffset(); },
    syncAudio() { announceFocus(); if (focused) audio?.focusCabinet(focused.ex.game); },
    get tier() { return tier; },
    get level() { return level; },
    focusedGame: () => focused?.ex.game.name ?? null,
    renderer,
    dispose,
  };

  function step(dir) {
    audio?.ui('tick');
    if (level === 'heritage') { if (dir < 0) return focusVia(order[order.length - 1]); api.goEntrance(); replaceHash('#/hall'); return; }
    let i = level === 'exhibit' ? order.indexOf(focused) + dir : level === 'zone' ? order.findIndex((e) => e.ex.bay === layout.bays[zoneIdx]) + (dir > 0 ? 0 : -1) : dir > 0 ? 0 : order.length - 1;
    if (i >= order.length) { cb.onHeritage?.(); return; }
    if (i < 0) { api.goEntrance(); replaceHash('#/hall'); return; }
    focusVia(order[i]);
  }

  function zoneStep(dir) {
    audio?.ui('tick');
    const n = layout.bays.length;
    const i = zoneIdx < 0 ? (dir > 0 ? 0 : n - 1) : (zoneIdx + dir + n) % n;
    if (panelOpenNow) { cb.onActivate(layout.bays[i].zone.games[0].name, { replace: true }); return; }
    api.focusZone(layout.bays[i].zone.id);
    replaceHash('#/zone/' + layout.bays[i].zone.id);
  }

  function replaceHash(h) { if (location.hash !== h) history.replaceState(null, '', h); }

  function walkIn() {
    if (level === 'entrance') { zoneStep(1); return; }
    if (level === 'zone') { const first = order.find((e) => e.ex.bay === layout.bays[zoneIdx]); if (first) focusVia(first); return; }
    if (level === 'exhibit') activate();
  }

  function activate() {
    if (level === 'exhibit' && focused) cb.onActivate(focused.ex.game.name);
    else if (level === 'heritage') cb.onHeritage?.();
    else walkIn();
  }

  /** Focus an exhibit; with the detail panel open, the panel follows (browse mode). */
  function focusVia(e) {
    if (panelOpenNow) { cb.onActivate(e.ex.game.name, { replace: true }); return; }
    api.focusGame(e.ex.game.name);
    replaceHash('#/zone/' + e.ex.bay.zone.id);
  }

  function applyPanelOffset() {
    const w = container.clientWidth || window.innerWidth, h = container.clientHeight || window.innerHeight;
    if (panelOffsetPx > 0 && w > 900) camera.setViewOffset(w, h, panelOffsetPx / 2, 0, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    dirty = true;
  }

  // ───────────── pointer, touch, wheel, gamepad ─────────────
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let drag = null;
  const el = renderer.domElement;
  function pick(ev) {
    const r = el.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects([...built.hits, ...built.heritage.hits], false)[0];
    if (!hit) return null;
    return hit.object.userData.exhibit ? { exhibit: byGame.get(hit.object.userData.exhibit.game.name) } : { heritage: true };
  }
  el.addEventListener('pointerdown', (ev) => {
    drag = { x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, id: ev.pointerId, moved: 0, t: performance.now() };
    el.setPointerCapture(ev.pointerId);
  });
  el.addEventListener('pointermove', (ev) => {
    if (drag && drag.id === ev.pointerId) {
      const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      drag.x = ev.clientX; drag.y = ev.clientY;
      if (ev.pointerType === 'mouse' || Math.abs(ev.clientY - drag.y0) > Math.abs(ev.clientX - drag.x0)) rig.addLook(dx, dy);
      dirty = true;
      return;
    }
    if (ev.pointerType !== 'mouse') return;
    const p = pick(ev);
    const h = p?.exhibit ?? null;
    if (h !== hovered) { hovered?.setHover(false); hovered = h; hovered?.setHover(true); dirty = true; }
    el.style.cursor = p ? 'pointer' : 'grab';
  });
  el.addEventListener('pointerup', (ev) => {
    if (!drag || drag.id !== ev.pointerId) return;
    const d = drag; drag = null;
    const dx = ev.clientX - d.x0, dy = ev.clientY - d.y0;
    if (ev.pointerType !== 'mouse' && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4 && performance.now() - d.t < 700) { rig.resetLook(false); step(dx < 0 ? 1 : -1); return; }
    if (d.moved > 8) return;
    const p = pick(ev);
    if (p?.exhibit) { audio?.ui('open'); cb.onActivate(p.exhibit.ex.game.name); }
    else if (p?.heritage) cb.onHeritage?.();
  });
  el.addEventListener('pointercancel', () => { drag = null; });
  el.addEventListener('wheel', (ev) => { ev.preventDefault(); rig.addDolly(-ev.deltaY * 0.0022); dirty = true; }, { passive: false });
  el.addEventListener('pointerleave', () => { hovered?.setHover(false); hovered = null; dirty = true; });

  const pad = { held: {}, repeatAt: {} };
  function pollGamepad(now) {
    const gp = navigator.getGamepads?.().find((g) => g && g.connected);
    if (!gp) return;
    const ax = gp.axes[0] ?? 0;
    const btn = (i) => Boolean(gp.buttons[i]?.pressed);
    const inputs = {
      right: btn(15) || ax > 0.6, left: btn(14) || ax < -0.6, up: btn(12) || (gp.axes[1] ?? 0) < -0.6, down: btn(13) || (gp.axes[1] ?? 0) > 0.6,
      a: btn(0), b: btn(1), lb: btn(4), rb: btn(5),
    };
    for (const [k, v] of Object.entries(inputs)) {
      const was = pad.held[k];
      pad.held[k] = v;
      const repeat = v && was && now > (pad.repeatAt[k] ?? Infinity);
      if ((v && !was) || repeat) {
        pad.repeatAt[k] = now + (repeat ? 180 : 420);
        if (document.querySelector('#panel:not([hidden])') && (k === 'a' || k === 'b')) {
          if (k === 'b') document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          else document.querySelector('#panel .btn.primary')?.click();
          continue;
        }
        if (k === 'right') step(1); else if (k === 'left') step(-1);
        else if (k === 'up') walkIn(); else if (k === 'down' || k === 'b') api.back();
        else if (k === 'a') activate(); else if (k === 'rb') zoneStep(1); else if (k === 'lb') zoneStep(-1);
      }
    }
  }

  // ───────────── loop ─────────────
  const clock = new THREE.Clock();
  let elapsed = 0;
  let perf = { t: 0, frames: 0, windows: 0, done: tier === 'lite' };
  function frame() {
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.1);
    elapsed += dt;
    pollGamepad(performance.now());
    const moving = rig.update(dt);
    const fading = screens.update(dt, reducedMotion);
    const animate = tier !== 'lite' && !reducedMotion;
    if (animate) {
      built.room.update(elapsed);
      built.atmo.update(elapsed, camera);
      for (const s of built.signs) s.update(elapsed, false);
      if (focused?.ex.screenMat) focused.ex.screenMat.uniforms.time.value = elapsed;
    } else if (moving) built.atmo.update(elapsed, camera);
    if (tier === 'lite' && !moving && !fading && !dirty) return;
    dirty = false;
    if (composer) composer.render(dt); else renderer.render(scene, camera);
    monitor(dt);
  }

  function monitor(dt) {
    if (perf.done || dt > 0.25) return;
    perf.t += dt; perf.frames++;
    if (perf.t < 3) return;
    const fps = perf.frames / perf.t;
    perf.t = 0; perf.frames = 0; perf.windows++;
    const floor = tier === 'high' ? 34 : 24;
    if (fps < floor) {
      const next = nextTierDown(tier);
      if (next === tier) { perf.done = true; return; }
      const was = tier;
      api.setTier(next); // rebuild() starts a fresh measurement for the new tier
      cb.onTierDrop?.(next, `The hall measured ${Math.round(fps)} fps on ${was}, so it switched to ${next}. Change it in Settings.`);
      return;
    }
    if (perf.windows >= 2) perf.done = true;
  }

  function start() {
    if (running) return;
    running = true;
    clock.getDelta();
    requestAnimationFrame(frame);
  }

  function rebuild() {
    // Tier change: rebuild the world with the new budget (textures, lights, mirror).
    running = false;
    const keep = { level, focusedName: focused?.ex.game.name ?? null, zoneIdx };
    screens.focus(null);
    for (const obj of [...scene.children]) if (!obj.isLight || obj.isPointLight || obj.isSpotLight) scene.remove(obj);
    built.room.dispose();
    built = buildWorld();
    order.splice(0, order.length, ...built.exhibits);
    byGame.clear();
    order.forEach((e) => byGame.set(e.ex.game.name, e));
    screens.stills.clear();
    screens.tier = tier; screens.scale = tier === 'high' ? 1 : tier === 'low' ? 0.75 : 0.5;
    built.exhibits.forEach((e) => screens.ensure(e.ex));
    scene.fog.density = 0.016;
    focused = null;
    setupPipeline();
    if (keep.focusedName) api.focusGame(keep.focusedName);
    else if (keep.level === 'zone') api.focusZone(layout.bays[keep.zoneIdx].zone.id);
    perf = { t: 0, frames: 0, windows: 0, done: tier === 'lite' };
    if (!paused) start();
  }

  function onResize() { setupPipeline(); }
  window.addEventListener('resize', onResize);

  function dispose() {
    running = false;
    window.removeEventListener('resize', onResize);
    screens.dispose();
    built.room.dispose();
    renderer.dispose();
    el.remove();
  }

  // First frame: compile shaders off the main thread where the driver allows it.
  setupPipeline();
  rig.jump(layout.entrance.stop);
  await renderer.compileAsync(scene, camera).catch(() => {});
  level = 'entrance';
  announceFocus();
  start();
  window.__hallDebug = { scene, camera, renderer, layout, rig, get tier() { return tier; } };
  return api;
}
