// Masts, yards, sails and rigging. The spars are drawn with the hull and the ropes with them; this
// file decides where each spar is now, and how each sail is set.
//
// Every ship has three masts and a bowsprit, as the ships of 1812 had. The engine's rigging
// counters drive them (ADR-005): rig1 = fore, rig2 = main, rig3 = mizzen, and rig4, which ships
// of the line do not have, is the bowsprit with its jib-boom and jibs.

import * as THREE from 'three';
import { toShip, withModel } from './ship-models.js';
import { BOWSPRIT, ropeMaterial, sailMaterial, SPANKER } from './ship-materials.js';

const lerp = (a, b, t) => a + (b - a) * t;
const NOT_SNAPPED = 999;
const TOPSAIL = 1;
const TOPGALLANT = 2;
const JIB = 9;
/** Battle sails: topsails, jibs and spanker. Courses, topgallants and royals are for full sail. */
const inBattle = (sail) => sail.k !== 'sq' || sail.i === TOPSAIL;

const KIND = { sq: 0, tri: 1, quad: 2 };
const ACROSS = 18;
const DOWN = 14;

const mix3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

/** One sail as a surface: `at(u, v)` with u along its head and v down from it, in file axes. */
function sailSurface(s) {
  if (s.k === 'sq') {
    const [x, y] = s.o;
    return {
      head: (u) => [x, y, ((u * 2 - 1) * s.wt) / 2],
      at: (u, v) => {
        const half = (lerp(s.wt, s.wf, v) / 2) * (1 - 0.05 * Math.sin(Math.PI * v));
        return [x, y - v * s.h + s.r * s.h * 4 * u * (1 - u) * v ** 3, (u * 2 - 1) * half];
      },
      width: s.wf,
      height: s.h,
    };
  }
  if (s.k === 'tri') {
    const width = distance(mix3(s.a, s.b, 0.5), s.c);
    return { head: (u) => mix3(s.a, s.b, u), at: (u, v) => mix3(mix3(s.a, s.b, u), s.c, v * 0.985), width, height: width };
  }
  const [throat, peak, clew, tack] = s.p;
  const width = distance(clew, tack);
  return { head: (u) => mix3(throat, peak, u), at: (u, v) => mix3(mix3(throat, peak, u), mix3(tack, clew, u), v), width, height: width };
}

function sailGeometry(sails) {
  const data = { position: [], aHead: [], aAcross: [], aDown: [], aSail: [], aCloth: [] };
  const index = [];
  const push = (name, p) => data[name].push(p[2], p[1], -p[0]);
  sails.forEach((s, id) => {
    const surface = sailSurface(s);
    const base = data.position.length / 3;
    const e = 0.004;
    const slope = (p, q) => p.map((v, i) => (v - q[i]) / (2 * e));
    for (let i = 0; i <= ACROSS; i++) {
      for (let j = 0; j <= DOWN; j++) {
        const u = i / ACROSS;
        const v = j / DOWN;
        push('position', surface.at(u, v));
        push('aHead', surface.head(u));
        push('aAcross', slope(surface.at(u + e, v), surface.at(u - e, v)));
        push('aDown', slope(surface.at(u, v + e), surface.at(u, v - e)));
        data.aSail.push(id, KIND[s.k], s.g, s.i);
        data.aCloth.push(u, v, surface.width, surface.height);
        if (i < ACROSS && j < DOWN) {
          const k = base + i * (DOWN + 1) + j;
          index.push(k, k + 1, k + DOWN + 1, k + 1, k + DOWN + 2, k + DOWN + 1);
        }
      }
    }
  });
  const g = new THREE.BufferGeometry();
  for (const [name, values] of Object.entries(data)) {
    g.setAttribute(name, new THREE.Float32BufferAttribute(values, name === 'aSail' || name === 'aCloth' ? 4 : 3));
  }
  // the shaders work out their own normals; three.js only wants the attribute to be there
  g.setAttribute('normal', g.attributes.aAcross);
  g.setIndex(index);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 20, 0), 75);
  return g;
}

const sailGeometries = new Map();
function sailsOf(plan) {
  if (!sailGeometries.has(plan)) sailGeometries.set(plan, sailGeometry(plan.sails));
  return sailGeometries.get(plan);
}

/** A spar that can go by the board: `pivot` stays on deck, `body` moves with the spar. */
function fallingSpar(at) {
  const pivot = new THREE.Group();
  pivot.position.copy(at);
  const body = new THREE.Group();
  pivot.add(body);
  return { pivot, body, fallen: false, fall: 0, fallDir: 1, jury: false };
}

/** Builds masts, bowsprit, sails and ropes for a hull. `group` holds all there is to draw. */
export function buildRig(h) {
  const { plan, dim, spars, deckY, form } = h;
  const s = dim.scale;
  const masts = plan.masts.map((m, i) => {
    const u = 0.5 + m.x / plan.L;
    const deck = deckY(u);
    const H = m.h * s - deck;
    const yards = plan.sails.filter((q) => q.k === 'sq' && q.m === i).map((q) => ({ level: q.i, at: toShip(q.o).multiplyScalar(s), sprung: 0 }));
    const topsailYard = yards.find((y) => y.level === TOPSAIL).at.y;
    return {
      ...fallingSpar(new THREE.Vector3(0, deck, form.zOf(u))),
      index: i, u, H, r0: Math.max(0.2, H * 0.0105), yards, aloft: true,
      snapsAt: topsailYard / s + m.h * 0.08, // the crosstrees, where the topgallant mast is stepped
    };
  });
  const bowsprit = {
    ...fallingSpar(new THREE.Vector3(0, form.top(1) - 0.5, -plan.bowCut * s)),
    snapsAt: plan.bowCut + 1.5,
    stub: false,
  };

  const cloth = sailMaterial(spars);
  const sailMesh = new THREE.Mesh(sailsOf(plan), cloth.mat);
  sailMesh.customDepthMaterial = cloth.shadow;
  sailMesh.castShadow = true;
  sailMesh.receiveShadow = true;
  const group = new THREE.Group();
  group.add(sailMesh, ...masts.map((m) => m.pivot), bowsprit.pivot);

  const ropeMat = ropeMaterial(spars);
  withModel(dim.model, ({ ropes }) => {
    const mesh = new THREE.Mesh(ropes, ropeMat);
    mesh.raycast = () => {};
    mesh.renderOrder = 2;
    const size = new THREE.Vector2();
    mesh.onBeforeRender = (renderer) => { ropeMat.userData.u.uViewHeight.value = renderer.getDrawingBufferSize(size).y; };
    group.add(mesh);
  });
  sailMesh.raycast = () => {};

  const sails = plan.sails.map((q, i) => ({ plan: q, state: cloth.mat.userData.u.uSails.value[i], battle: inBattle(q) }));
  return { group, masts, bowsprit, sails, sailMat: cloth.mat, spars, scale: s, brace: 0, boom: 0, lee: 1 };
}

/** Sets the sails: `full` is 0 for battle sails, 1 for full sail; a struck ship furls the rest. */
export function setSails(rig, full, struck) {
  const jibsGone = rig.masts[0].fallen || rig.bowsprit.fallen;
  for (const { plan, state, battle } of rig.sails) {
    state.x = battle ? 1 : struck ? 0 : full;
    if (plan.i === JIB && jibsGone) state.x = -1;
  }
}

/** How torn the sails of each mast are (0..1), and of the jibs. */
export function tearSails(rig, byMast, jibs) {
  for (const { plan, state } of rig.sails) state.y = plan.i === JIB ? jibs : byMast[plan.m];
}

// Brace the yards and fill the sails for the apparent wind.
// relWind: angle (rad) of the wind's travel direction relative to the ship's
// heading (0 = from dead astern, pi = in irons), signed (+ = toward starboard).
export function trimSails(rig, relWind, windSpeed, time, opts = {}) {
  const a = Math.abs(relWind);
  const lee = Math.sign(relWind) || 1;
  // square yards brace round up to ~40 deg; beyond ~135 deg they cannot fill
  rig.brace = Math.min(0.72, a * 0.55) * lee;
  rig.boom = lee * lerp(0.6, 0.12, Math.min(1, a / 1.8));
  const fill = a < 2.2 ? 1 : a < 2.6 ? lerp(1, -0.3, (a - 2.2) / 0.4) : -0.45; // aback in irons
  const strength = windSpeed <= 0 ? 0.08 : Math.min(1.25, 0.35 + windSpeed * 0.17);
  const u = rig.sailMat.userData.u;
  u.uTime.value = time;
  u.uBillow.value = fill * strength;
  u.uLee.value = lee;
  u.uFlutter.value = 0.03 + (fill < 0.5 ? 0.3 : 0) + windSpeed * 0.012;
  u.uGlow.value = opts.glow || 0;
}

const turn = new THREE.Matrix4();
const step = new THREE.Matrix4();
const euler = new THREE.Euler();

/** The spar's own turn about a point, on top of what carries it. */
function turned(out, carrier, at, x, y, z) {
  out.copy(carrier).multiply(step.makeTranslation(at.x, at.y, at.z));
  out.multiply(turn.makeRotationFromEuler(euler.set(x, y, z, 'YXZ')));
  return out.multiply(step.makeTranslation(-at.x, -at.y, -at.z));
}

/** Where a falling spar's body is, as a matrix in the ship's space. */
function carried(out, spar) {
  spar.body.updateMatrix();
  const p = spar.pivot.position;
  out.makeTranslation(p.x, p.y, p.z).multiply(spar.body.matrix).multiply(step.makeTranslation(-p.x, -p.y, -p.z));
}

const show = (matrix, there) => { matrix.elements[15] = there ? 1 : 0; };

/** Hands the shaders the place of every spar; once a frame, after the masts have moved. */
export function poseSpars(rig) {
  const at = rig.spars.uSpars.value;
  const snapped = rig.spars.uSnapped.value;
  rig.masts.forEach((m, i) => {
    const mast = at[1 + i];
    const standing = m.body.visible;
    carried(mast, m);
    for (const y of m.yards) {
      const yard = turned(at[4 + 4 * i + y.level], mast, { x: 0, y: y.at.y, z: m.pivot.position.z }, 0, rig.brace, y.sprung);
      show(yard, standing && (m.aloft || y.level < TOPGALLANT));
    }
    if (i === 2) {
      // the mizzen's lowest yard carries no sail: it only spreads the foot of the topsail
      show(turned(at[4 + 4 * i], mast, m.pivot.position, 0, rig.brace, 0), standing);
      show(turned(at[SPANKER], mast, m.pivot.position, 0, rig.boom, 0), standing);
    }
    show(mast, standing);
    snapped.setComponent(i, m.aloft ? NOT_SNAPPED : m.snapsAt);
  });
  carried(at[BOWSPRIT], rig.bowsprit);
  snapped.w = rig.bowsprit.stub ? rig.bowsprit.snapsAt : NOT_SNAPPED;
}
