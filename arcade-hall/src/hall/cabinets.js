// Exhibits: the forms for the three states (art-direction.md §The three states).
//
//   cabinet  a classic upright: black laminate, side art and T-moulding in the
//            zone's colour, a lit marquee, a CRT, a joystick deck, a coin door.
//            Playable = powered (marquee lit, live screen, a pool of screen light
//            on the carpet); coming soon = dark, a burn-in ghost on the tube and
//            a paper "Coming soon" note taped to the glass.
//   vitrine  not planned: a glass museum case in the zone's row, the program's
//            own output printed on green-bar paper inside, a brass plaque.
//   case     not planned in Administration (dm): a glass section of the prize
//            counter, with the object inside and a brass plaque on the front.
//   desk     a bundle: a cocktail table cabinet, screen facing up. Unused since
//            the owner's triage of 2026-09-26; kept for a future bundle.

import * as THREE from 'three';
import { makeCanvas, canvasTexture, glowCanvas } from './textures.js';
import { paintMarquee, mix } from './marquee.js';
import { screenMaterial } from './screens.js';
import { fetchText } from '../util.js';

// Side profile of the cabinet (z forward, y up), metres.
const PROFILE = [
  [-0.42, 0.0], [0.3, 0.0], [0.3, 0.86], [0.45, 0.93], [0.45, 0.99], [0.19, 1.075],
  [0.165, 1.1], [0.025, 1.64], [0.13, 1.7], [0.155, 1.95], [-0.42, 1.95],
];
const WIDTH = 0.74;

/**
 * Glow strength for a coloured trim, scaled by the colour's luminance so every
 * zone glows about equally: a yellow-green or cyan trim at the strength that
 * suits blue or red turns into a glare (as canfield's paper-white did).
 */
function glowFor(color, target = 0.16) {
  const L = 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b; // linear-light luminance
  return Math.min(0.55, Math.max(0.1, target / Math.max(L, 1e-3)));
}

export function createExhibitKit(tier) {
  const shared = {
    body: new THREE.MeshStandardMaterial({ color: 0x141418, roughness: 0.42, metalness: 0.08 }),
    bezel: new THREE.MeshStandardMaterial({ color: 0x08090b, roughness: 0.3, metalness: 0.1 }),
    deck: new THREE.MeshStandardMaterial({ color: 0x1d1f25, roughness: 0.5, metalness: 0.15 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x8a8f98, roughness: 0.35, metalness: 0.85 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc9a14a, roughness: 0.32, metalness: 0.9 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xcfe0ff, roughness: 0.05, metalness: 0.0, transparent: true, opacity: 0.12, depthWrite: false }),
  };
  const geo = {};
  const shape = new THREE.Shape(PROFILE.map(([z, y]) => new THREE.Vector2(z, y)));
  geo.body = new THREE.ExtrudeGeometry(shape, { depth: WIDTH, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, steps: 1 });
  geo.body.rotateY(-Math.PI / 2);
  geo.body.translate(WIDTH / 2, 0, 0);
  geo.body.computeVertexNormals();
  const path = new THREE.CurvePath();
  const pts = [...PROFILE, PROFILE[0]];
  for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(new THREE.Vector3(0, pts[i][1], pts[i][0]), new THREE.Vector3(0, pts[i + 1][1], pts[i + 1][0])));
  geo.trim = new THREE.TubeGeometry(path, 160, 0.011, 5, true);
  geo.screen = new THREE.PlaneGeometry(0.56, 0.42);
  geo.bezel = new THREE.PlaneGeometry(0.66, 0.53);
  geo.marquee = new THREE.PlaneGeometry(0.7, 0.23);
  geo.deck = new THREE.PlaneGeometry(0.7, 0.27);
  geo.coin = new THREE.PlaneGeometry(0.3, 0.34);
  geo.pool = new THREE.PlaneGeometry(1.6, 1.3);
  geo.hit = new THREE.BoxGeometry(0.95, 2.0, 1.0);
  geo.stick = new THREE.CylinderGeometry(0.009, 0.009, 0.09, 8);
  geo.ball = new THREE.SphereGeometry(0.024, 14, 10);
  geo.button = new THREE.CylinderGeometry(0.019, 0.019, 0.015, 16);
  const poolTex = canvasTexture(glowCanvas(256));
  const coinTex = canvasTexture(coinDoorCanvas());
  shared.coin = new THREE.MeshStandardMaterial({ map: coinTex, roughness: 0.45, metalness: 0.4, emissiveMap: coinTex, emissive: 0x000000 });
  shared.coinLit = new THREE.MeshStandardMaterial({ map: coinTex, roughness: 0.45, metalness: 0.4, emissiveMap: coinTex, emissive: 0xff5a2a, emissiveIntensity: 0.9 });
  shared.poolTex = poolTex;
  const sideArt = new Map(); // one side-art material per zone
  return { shared, geo, sideArt, marqueeW: tier === 'high' ? 1024 : 512, slope: Math.atan2(0.165 - 0.025, 1.64 - 1.1), tier };
}

export function buildExhibit(kit, ex) {
  if (ex.kind === 'case') return buildCase(kit, ex);
  if (ex.kind === 'vitrine') return buildVitrine(kit, ex);
  if (ex.kind === 'desk') return buildCocktail(kit, ex);
  return buildCabinet(kit, ex);
}

function place(group, ex) {
  group.position.set(ex.pos[0], 0, ex.pos[2]);
  group.rotation.y = ex.yaw;
}

function sideArtMaterial(kit, zone) {
  if (kit.sideArt.has(zone.id)) return kit.sideArt.get(zone.id);
  // Painted in profile space: u = depth (back → front), v = height (floor → top).
  const c = makeCanvas(512, 1024);
  const x = c.getContext('2d');
  x.fillStyle = '#121216'; x.fillRect(0, 0, 512, 1024);
  const col = zone.color;
  // a sweep of three stripes rising from the back-bottom to the front-top
  x.save();
  x.translate(256, 560);
  x.rotate(-0.95);
  const bands = [[-120, 70, 1], [-20, 30, 0.75], [40, 14, 0.55]];
  for (const [off, w, a] of bands) { x.globalAlpha = a; x.fillStyle = col; x.fillRect(-900, off, 1800, w); }
  x.restore();
  const glow = x.createLinearGradient(0, 1024, 0, 640);
  glow.addColorStop(0, mix(col, '#000000', 0.55));
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  x.globalAlpha = 0.6; x.fillStyle = glow; x.fillRect(0, 640, 512, 384);
  const tex = canvasTexture(c);
  tex.repeat.set(1 / 0.9, 1 / 1.97);
  tex.offset.set(0.43 / 0.9, 0.004);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.05 });
  kit.sideArt.set(zone.id, mat);
  return mat;
}

function buildCabinet(kit, ex) {
  const { shared, geo } = kit;
  const g = ex.game;
  const lit = g.state === 'playable';
  const zc = new THREE.Color(g.zone.color);
  const group = new THREE.Group();
  group.name = 'cabinet:' + g.name;

  // ExtrudeGeometry: group 0 = the caps (the cabinet's side panels), group 1 = the walls.
  group.add(new THREE.Mesh(geo.body, [sideArtMaterial(kit, g.zone), shared.body]));

  const trimMat = new THREE.MeshStandardMaterial({ color: zc, emissive: zc, emissiveIntensity: lit ? glowFor(zc) : glowFor(zc, 0.025), roughness: 0.4 });
  for (const sx of [-1, 1]) {
    const t = new THREE.Mesh(geo.trim, trimMat);
    t.position.x = sx * (WIDTH / 2 + 0.006);
    group.add(t);
  }

  const midZ = (0.165 + 0.025) / 2, midY = (1.1 + 1.64) / 2;
  const tilt = -kit.slope;
  const bezel = new THREE.Mesh(geo.bezel, shared.bezel);
  bezel.position.set(0, midY, midZ + 0.012);
  bezel.rotation.x = tilt;
  group.add(bezel);
  const screenMat = screenMaterial(g.zone.color);
  const screen = new THREE.Mesh(geo.screen, screenMat);
  screen.position.set(0, midY + 0.004, midZ + 0.016);
  screen.rotation.x = tilt;
  group.add(screen);
  ex.screenMat = screenMat;

  const mc = makeCanvas(kit.marqueeW, Math.round(kit.marqueeW * 0.33));
  paintMarquee(mc, g);
  const mtex = canvasTexture(mc);
  const marqueeMat = new THREE.MeshStandardMaterial({
    map: mtex, emissiveMap: mtex, emissive: 0xffffff, emissiveIntensity: lit ? 0.6 : 0.03, roughness: 0.3, color: lit ? 0xffffff : 0x9a9a9a,
  });
  const marquee = new THREE.Mesh(geo.marquee, marqueeMat);
  marquee.position.set(0, 1.826, 0.168);
  marquee.rotation.x = 0.1;
  group.add(marquee);

  // Joystick deck: a dark plate, a ball-top stick, three buttons.
  const deckTilt = -Math.PI / 2 + Math.atan2(1.075 - 0.99, 0.45 - 0.19);
  const deck = new THREE.Mesh(geo.deck, shared.deck);
  deck.position.set(0, 1.037, 0.32);
  deck.rotation.x = deckTilt;
  group.add(deck);
  const stick = new THREE.Mesh(geo.stick, shared.metal);
  stick.position.set(-0.17, 1.08, 0.32);
  const ball = new THREE.Mesh(geo.ball, new THREE.MeshStandardMaterial({ color: zc, roughness: 0.3 }));
  ball.position.set(-0.17, 1.13, 0.32);
  group.add(stick, ball);
  ['#f2f2f2', mix(g.zone.color, '#ffffff', 0.2), '#f2f2f2'].forEach((col, i) => {
    const b = new THREE.Mesh(geo.button, new THREE.MeshStandardMaterial({ color: col, roughness: 0.3 }));
    b.position.set(0.04 + i * 0.07, 1.052, 0.33 - i * 0.008);
    b.rotation.x = deckTilt + Math.PI / 2;
    group.add(b);
  });

  const coin = new THREE.Mesh(geo.coin, lit ? shared.coinLit : shared.coin);
  coin.position.set(0, 0.52, 0.302);
  group.add(coin);

  let pool = null;
  if (lit) {
    const poolMat = new THREE.MeshBasicMaterial({ map: shared.poolTex, color: zc.clone().multiplyScalar(0.42), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    pool = new THREE.Mesh(geo.pool, poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.006, 0.82);
    group.add(pool);
  } else {
    // a paper note taped to the lower corner of the glass
    const note = makeNote(g);
    note.position.set(0.14, midY - 0.1, midZ + 0.045);
    note.rotation.set(tilt, 0, -0.08);
    group.add(note);
  }

  const hit = new THREE.Mesh(geo.hit, new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(0, 1.0, 0.05);
  hit.userData.exhibit = ex;
  group.add(hit);
  place(group, ex);
  return finish(ex, group, hit, { trimMat, marqueeMat, pool, boost: glowFor(zc, 0.08) });
}

function buildCocktail(kit, ex) {
  const { shared } = kit;
  const g = ex.game;
  const zc = new THREE.Color(g.zone.color);
  const group = new THREE.Group();
  group.name = 'cocktail:' + g.name;
  const W = 0.78, D = 0.86, H = 0.72;
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H - 0.04, D - 0.08), [sideArtMaterial(kit, g.zone), sideArtMaterial(kit, g.zone), shared.body, shared.body, shared.body, shared.body]);
  body.position.y = (H - 0.04) / 2;
  group.add(body);
  // glass top on a thin frame, the screen face-up beneath it
  const frame = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, 0.04, D), shared.bezel);
  frame.position.y = H - 0.02;
  group.add(frame);
  const screenMat = screenMaterial(g.zone.color);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.36), screenMat);
  scr.rotation.x = -Math.PI / 2; // face up, top of the picture away from the visitor
  scr.position.set(0, H + 0.002, 0);
  group.add(scr);
  ex.screenMat = screenMat;
  // a control panel at each end
  for (const s of [1, -1]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.16), shared.deck);
    panel.position.set(0, H - 0.1, s * (D / 2 + 0.05));
    group.add(panel);
    const stick = new THREE.Mesh(kit.geo.stick, shared.metal);
    stick.position.set(-0.1, H - 0.03, s * (D / 2 + 0.05));
    const ball = new THREE.Mesh(kit.geo.ball, new THREE.MeshStandardMaterial({ color: zc, roughness: 0.3 }));
    ball.position.set(-0.1, H + 0.02, s * (D / 2 + 0.05));
    group.add(stick, ball);
  }
  // zone-colour trim around the top
  const trimMat = new THREE.MeshStandardMaterial({ color: zc, emissive: zc, emissiveIntensity: 0.12, roughness: 0.4 });
  for (const [w, d, x, z] of [[W + 0.05, 0.015, 0, D / 2], [W + 0.05, 0.015, 0, -D / 2], [0.015, D, W / 2 + 0.02, 0], [0.015, D, -W / 2 - 0.02, 0]]) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(w, 0.015, d), trimMat);
    t.position.set(x, H - 0.045, z);
    group.add(t);
  }
  // the card: Terminal Toybox · bundle (proposed)
  const card = makeCard(g);
  card.position.set(0.28, H + 0.05, 0.3);
  card.rotation.set(-0.35, -0.3, 0);
  group.add(card);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.1, 1.1), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(0, 0.55, 0);
  hit.userData.exhibit = ex;
  group.add(hit);
  place(group, ex);
  return finish(ex, group, hit, { trimMat });
}

function buildCase(kit, ex) {
  const { shared } = kit;
  const g = ex.game;
  const group = new THREE.Group();
  group.name = 'case:' + g.name;
  const W = 1.2, D = 0.75;
  const base = new THREE.Mesh(new THREE.BoxGeometry(W, 0.45, D), shared.body);
  base.position.y = 0.225;
  group.add(base);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(W + 0.02, 0.02, D + 0.02), shared.brass);
  trim.position.y = 0.46;
  group.add(trim);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(W, 0.56, D), shared.glass);
  glass.position.y = 0.75;
  glass.renderOrder = 3;
  group.add(glass);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(glass.geometry), new THREE.LineBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0.5 }));
  edges.position.y = 0.75;
  group.add(edges);
  const floorPlate = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.04, D - 0.04), new THREE.MeshStandardMaterial({ color: 0x2a2a30, roughness: 0.9 }));
  floorPlate.rotation.x = -Math.PI / 2;
  floorPlate.position.y = 0.472;
  group.add(floorPlate);

  // Inside: the policy file from the game's own docs, and a closed padlock.
  const sc = makeCanvas(512, 368);
  paintSheet(sc, g, null);
  const sheetTex = canvasTexture(sc);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.3), new THREE.MeshStandardMaterial({ map: sheetTex, roughness: 0.9, color: 0xc4c4c4, emissive: 0xffffff, emissiveMap: sheetTex, emissiveIntensity: 0.04 }));
  sheet.position.set(-0.1, 0.62, -0.05);
  sheet.rotation.x = -0.9;
  group.add(sheet);
  if (g.docs.about) fetchText(g.docs.about).then((md) => { paintSheet(sc, g, firstCodeBlock(md)); sheetTex.needsUpdate = true; }).catch(() => {});
  const lock = new THREE.Group();
  const lb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.035), shared.brass);
  const ls = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 8, 16, Math.PI), shared.metal);
  ls.position.y = 0.04;
  lock.add(lb, ls);
  lock.position.set(0.32, 0.53, 0.12);
  lock.rotation.set(0, -0.6, 0.1);
  group.add(lock);

  const pc = makeCanvas(1024, 440);
  paintPlaque(pc, g);
  const ptex = canvasTexture(pc);
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.37), new THREE.MeshStandardMaterial({ map: ptex, roughness: 0.35, metalness: 0.6, emissive: 0xffffff, emissiveMap: ptex, emissiveIntensity: 0.2 }));
  plaque.position.set(0, 0.235, D / 2 + 0.004);
  group.add(plaque);

  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.1, 0.85), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(0, 0.55, 0);
  hit.userData.exhibit = ex;
  group.add(hit);
  place(group, ex);
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xdfe8ff, emissive: 0xdfe8ff, emissiveIntensity: 0.0 });
  return finish(ex, group, hit, { trimMat, glassEdges: edges });
}

/**
 * A museum piece standing in its zone's row: a black pedestal, a lit glass
 * case, and inside it the program's own output printed on green-bar paper
 * (its media/*.txt capture from the original binary); a brass plaque says why
 * it is not ported.
 */
function buildVitrine(kit, ex) {
  const { shared } = kit;
  const g = ex.game;
  const zc = new THREE.Color(g.zone.color);
  const group = new THREE.Group();
  group.name = 'vitrine:' + g.name;
  const P = 0.6, PH = 0.92, GH = 0.52;
  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(P, PH, P), shared.body);
  pedestal.position.y = PH / 2;
  group.add(pedestal);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(P + 0.02, 0.02, P + 0.02), shared.brass);
  trim.position.y = PH + 0.01;
  group.add(trim);
  const trimMat = new THREE.MeshStandardMaterial({ color: zc, emissive: zc, emissiveIntensity: 0.12, roughness: 0.4 });
  const band = new THREE.Mesh(new THREE.BoxGeometry(P + 0.01, 0.015, P + 0.01), trimMat);
  band.position.y = 0.06;
  group.add(band);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(P - 0.02, GH, P - 0.02), shared.glass);
  glass.position.y = PH + 0.02 + GH / 2;
  glass.renderOrder = 3;
  group.add(glass);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(glass.geometry), new THREE.LineBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0.45 }));
  edges.position.copy(glass.position);
  group.add(edges);
  // the case's own light, a warm strip under the lid
  const lamp = new THREE.Mesh(new THREE.PlaneGeometry(P - 0.12, 0.03), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe6c0).multiplyScalar(1.6) }));
  lamp.rotation.x = Math.PI / 2;
  lamp.position.set(0, PH + GH - 0.005, -0.18);
  group.add(lamp);
  // the printout on a small easel
  const pc = makeCanvas(768, 520);
  paintPrintout(pc, g, null);
  const ptex = canvasTexture(pc);
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.31), new THREE.MeshStandardMaterial({ map: ptex, roughness: 0.9, color: 0xd6d6d6, emissive: 0xffffff, emissiveMap: ptex, emissiveIntensity: 0.1 }));
  paper.position.set(0, PH + 0.19, -0.02);
  paper.rotation.x = -0.42;
  group.add(paper);
  const easel = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.02), shared.deck);
  easel.position.set(0, PH + 0.11, -0.1);
  easel.rotation.x = -0.42;
  group.add(easel);
  if (g.captures.length) fetchText(g.captures[0].txt).then((t) => { paintPrintout(pc, g, t); ptex.needsUpdate = true; }).catch(() => {});
  // brass plaque on the pedestal front
  const qc = makeCanvas(1024, 520);
  paintPlaque(qc, g);
  const qtex = canvasTexture(qc);
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.254), new THREE.MeshStandardMaterial({ map: qtex, roughness: 0.35, metalness: 0.6, emissive: 0xffffff, emissiveMap: qtex, emissiveIntensity: 0.18 }));
  plaque.position.set(0, 0.62, P / 2 + 0.004);
  group.add(plaque);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.5, 0.7), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(0, 0.75, 0);
  hit.userData.exhibit = ex;
  group.add(hit);
  place(group, ex);
  return finish(ex, group, hit, { trimMat, glassEdges: edges });
}

/** The original program's output, printed on green-bar paper. */
function paintPrintout(canvas, g, text) {
  const x = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  x.fillStyle = '#f1efe4'; x.fillRect(0, 0, W, H);
  for (let y = 36; y < H; y += 56) { x.fillStyle = 'rgba(120,190,130,.22)'; x.fillRect(28, y, W - 56, 28); }
  x.fillStyle = '#c9c4b2';
  for (let y = 16; y < H; y += 30) { x.beginPath(); x.arc(13, y, 5, 0, Math.PI * 2); x.arc(W - 13, y, 5, 0, Math.PI * 2); x.fill(); }
  const lines = (text ?? g.name).replace(/\t/g, '        ').split('\n');
  while (lines.length && !lines[0].trim()) lines.shift();
  const shown = lines.slice(0, 20);
  const cols = Math.min(80, Math.max(24, ...shown.map((l) => l.trimEnd().length)));
  const fs = Math.min(26, (W - 70) / (cols * 0.6), (H - 40) / (shown.length * 1.18 + 1));
  x.fillStyle = '#262a3a';
  x.font = `500 ${fs}px "IBM Plex Mono", monospace`;
  shown.forEach((l, i) => x.fillText(l.slice(0, cols), 36, 24 + fs * (i + 1) * 1.18));
}

function finish(ex, group, hit, parts) {
  const base = parts.trimMat.emissiveIntensity;
  const boost = parts.boost ?? 0.3; // luminance-scaled for cabinets, so bright zones do not flare
  let hover = false, focus = false;
  const apply = () => {
    parts.trimMat.emissiveIntensity = base + (focus ? boost : 0) + (hover ? boost * 0.5 : 0);
    if (ex.screenMat) ex.screenMat.uniforms.focus.value = focus ? 1 : 0;
    if (parts.glassEdges) parts.glassEdges.material.opacity = focus || hover ? 0.9 : 0.5;
  };
  return {
    ex, group, hit, parts,
    setHover(v) { hover = v; apply(); },
    setFocus(v) { focus = v; apply(); },
  };
}

// ───────────── painted details ─────────────

function makeNote(g) {
  const c = makeCanvas(512, 300);
  const x = c.getContext('2d');
  x.fillStyle = '#f3ecd6'; x.fillRect(0, 0, 512, 300);
  x.fillStyle = 'rgba(210,190,120,.55)'; x.fillRect(190, 0, 130, 34); // tape
  x.fillStyle = '#23201a';
  x.font = '600 84px Caveat, cursive';
  x.fillText('Coming soon', 40, 132);
  x.font = '500 28px "IBM Plex Mono", monospace';
  const c0 = g.canonical;
  x.fillText(`${c0 ? c0.status.label.toLowerCase() : ''} · ${g.complexity ?? ''}`, 44, 200);
  x.fillText(`${(g.owner ?? 'unclaimed').slice(0, 24)}`, 44, 244);
  return new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.117), new THREE.MeshStandardMaterial({ map: canvasTexture(c), roughness: 0.9, emissive: 0xffffff, emissiveMap: canvasTexture(c), emissiveIntensity: 0.08 }));
}

function makeCard(g) {
  const c = makeCanvas(512, 280);
  const x = c.getContext('2d');
  x.fillStyle = '#f1ead6'; x.fillRect(0, 0, 512, 280);
  x.fillStyle = g.zone.color; x.fillRect(0, 0, 512, 20);
  x.fillStyle = '#1b1d22'; x.textAlign = 'center';
  x.font = '700 42px "IBM Plex Sans Condensed", sans-serif';
  x.fillText('TERMINAL TOYBOX', 256, 92);
  x.font = '600 70px "IBM Plex Mono", monospace';
  x.fillText(g.name, 256, 176);
  x.font = 'italic 400 32px "IBM Plex Sans Condensed", sans-serif';
  x.fillStyle = '#5a5448';
  x.fillText(g.bundle?.proposed ? 'bundle (proposed)' : 'bundle', 256, 238);
  const tex = canvasTexture(c);
  return new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.12), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.06 }));
}

function coinDoorCanvas() {
  const c = makeCanvas(256, 288);
  const x = c.getContext('2d');
  x.fillStyle = '#1a1c20'; x.fillRect(0, 0, 256, 288);
  x.strokeStyle = '#3a3e46'; x.lineWidth = 6; x.strokeRect(8, 8, 240, 272);
  for (const cx of [84, 172]) {
    x.fillStyle = '#2b2f36'; x.fillRect(cx - 34, 40, 68, 100);
    x.fillStyle = '#ff5a2a'; x.fillRect(cx - 22, 60, 44, 40);
    x.fillStyle = '#050505'; x.fillRect(cx - 3, 64, 6, 32);
    x.fillStyle = '#ffd9a8'; x.font = '700 20px "IBM Plex Mono", monospace'; x.textAlign = 'center'; x.fillText('25¢', cx, 128);
  }
  x.fillStyle = '#2b2f36'; x.fillRect(80, 190, 96, 58);
  x.fillStyle = '#0c0d10'; x.fillRect(96, 206, 64, 8);
  return c;
}

function firstCodeBlock(md) {
  const m = md.match(/```[a-z]*\n([\s\S]*?)```/);
  return m ? m[1].trimEnd() : null;
}

function paintSheet(canvas, g, code) {
  const x = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  x.fillStyle = '#f1efe4'; x.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 44) { x.fillStyle = 'rgba(120,190,130,.22)'; x.fillRect(0, y, W, 22); }
  x.fillStyle = '#c9c4b2';
  for (let y = 14; y < H; y += 28) { x.beginPath(); x.arc(14, y, 5, 0, Math.PI * 2); x.arc(W - 14, y, 5, 0, Math.PI * 2); x.fill(); }
  x.fillStyle = '#23263a';
  x.font = '600 24px "IBM Plex Mono", monospace';
  x.fillText(g.name === 'dm' ? '/etc/dm.conf' : g.name, 40, 44);
  x.font = '500 21px "IBM Plex Mono", monospace';
  (code ?? '').split('\n').slice(0, 11).forEach((l, i) => x.fillText(l.slice(0, 38), 40, 86 + i * 26));
}

function paintPlaque(canvas, g) {
  const x = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const gr = x.createLinearGradient(0, 0, W, H);
  gr.addColorStop(0, '#b8913e'); gr.addColorStop(0.45, '#e2c27a'); gr.addColorStop(1, '#9c7a30');
  x.fillStyle = gr; x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(60,40,10,.6)'; x.lineWidth = 8; x.strokeRect(14, 14, W - 28, H - 28);
  x.fillStyle = '#2a1d08';
  x.font = '700 60px "IBM Plex Mono", monospace';
  x.fillText(g.name, 44, 86);
  x.font = '600 28px "IBM Plex Sans Condensed", sans-serif';
  x.fillText(`${g.year} · ${g.creditLine ?? ''} · ${g.notPlanned?.confirmed ? 'NOT PLANNED' : 'NOT PLANNED (PROPOSED)'}`, 46, 132);
  x.font = '400 28px "IBM Plex Sans Condensed", sans-serif';
  wrap(x, g.notPlanned?.reason ?? '', 46, 186, W - 92, 35, 5);
  x.font = '600 26px "IBM Plex Mono", monospace';
  x.fillText(`See ${g.notPlanned?.linkLabel ?? ''}`, 46, H - 36);
}

function wrap(ctx, text, x, y, maxW, lh, maxLines) {
  const words = text.split(/\s+/);
  let line = '', n = 0;
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && line) {
      ctx.fillText(line, x, y + n * lh); n++; line = w;
      if (n >= maxLines) return;
    } else line = t;
  }
  if (line) ctx.fillText(line, x, y + n * lh);
}

export { mix };
