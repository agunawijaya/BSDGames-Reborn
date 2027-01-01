// A ship's hull: the drawn model, and its shape as functions the rest of the game asks for (where
// the deck is, where a shot strikes the side, where each gun's muzzle is). Model space: bow toward
// -z, starboard +x, waterline at y = 0. Along the ship, u runs from 0 at the stern to 1 at the bow.

import * as THREE from 'three';
import { PLANS } from './models/plans.js';
import { modelOfClass, toShip, withModel } from './ship-models.js';
import { hullMaterial, MAX_PORTS, PORT, sparUniforms } from './ship-materials.js';
import { nameBoard } from './stern.js';

const TYPICAL_GUNS = { 1: 100, 2: 74, 3: 38, 4: 40, 5: 18, 6: 14 };

// The painted band along the gun ports, and the gilding, by nation index (sail/globals.c:512).
const PAINT = {
  0: { band: '#ddd4bd', trim: '#b89a5a' }, // American: black with a cream band
  1: { band: '#c99c45', trim: '#c9a257' }, // British: Nelson chequer
  2: { band: '#8f2a22', trim: '#d8cfb4' }, // Spanish: black and red
  3: { band: '#a8452c', trim: '#b89a5a' }, // French: black and red ochre
  default: { band: '#7b7f86', trim: '#999999' },
};

// Beyond these distances (m) the middle and the simplest model are drawn.
const DETAIL_DISTANCES = { high: [0, 140, 460], low: [0, 60, 260] };

export function shipDimensions(spec) {
  const { model, length } = modelOfClass(spec.class);
  const plan = PLANS[model];
  const typical = TYPICAL_GUNS[spec.class] || 40;
  const bySize = 1 + Math.max(-0.14, Math.min(0.16, (spec.guns - typical) / typical)) * 0.5;
  const scale = (length * bySize) / plan.L;
  return {
    model, scale, L: plan.L * scale, B: plan.B * scale, D: plan.D * scale,
    F: Math.max(...plan.rail) * scale, decks: plan.tiers, masts: plan.masts.length,
  };
}

/** Reads a table of evenly spaced values at 0..1. */
function sample(table, at) {
  const x = Math.min(1, Math.max(0, at)) * (table.length - 1);
  const i = Math.min(table.length - 2, Math.floor(x));
  return table[i] + (table[i + 1] - table[i]) * (x - i);
}

/** Hull form as functions of u (0 stern .. 1 bow) and t (0 keel .. 1 rail). */
export function hullForm(dim) {
  const plan = PLANS[dim.model];
  const s = dim.scale;
  const top = (u) => sample(plan.rail, u) * s;
  const bottom = (u) => sample(plan.keel, u) * s;
  const zOf = (u) => (0.5 - u) * dim.L;
  function section(u, t) {
    const x = Math.min(1, Math.max(0, u)) * (plan.side.length - 1);
    const i = Math.min(plan.side.length - 2, Math.floor(x));
    const here = sample(plan.side[i], t);
    const half = here + (sample(plan.side[i + 1], t) - here) * (x - i);
    return { x: half * s, y: bottom(u) + (top(u) - bottom(u)) * t, z: zOf(u) };
  }
  return { top, bottom, section, zOf, L: dim.L, B: dim.B, F: dim.F, D: dim.D };
}

/** The drawn hull at three levels of detail; empty until the model's file has arrived. */
function hullMeshes(dim, { mat, shadow }, detail) {
  const lod = new THREE.LOD();
  withModel(dim.model, ({ levels }) => {
    levels.forEach((geometry, i) => {
      const mesh = new THREE.Mesh(geometry, mat);
      mesh.customDepthMaterial = shadow;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.raycast = () => {}; // clicks are caught by the plain boxes in ship.js
      lod.addLevel(mesh, DETAIL_DISTANCES[detail][i], 0.05);
    });
  });
  return lod;
}

export function buildHull(spec, nation, name = '', { detail = 'high' } = {}) {
  const dim = shipDimensions(spec);
  const plan = PLANS[dim.model];
  const form = hullForm(dim);
  const paint = PAINT[nation] || PAINT.default;
  const spars = sparUniforms(dim.scale);
  const materials = hullMaterial(spars, { band: paint.band, railHeight: form.top(0.5) });
  const group = new THREE.Group();
  group.add(hullMeshes(dim, materials, detail), nameBoard(plan, dim.scale, name, paint.trim));

  const muzzles = plan.muzzles.map(([x, y, z, side, deck], index) => ({
    side: side > 0 ? 'R' : 'L', deck, u: 0.5 + x / plan.L, pos: toShip([x, y, z]).multiplyScalar(dim.scale), index, lost: false,
  }));
  return {
    group, form, dim, plan, spars, paint, muzzles,
    ports: muzzles.filter((m) => m.side === 'R'),
    hullMat: materials.mat,
    deckY: (u) => sample(plan.deck, u) * dim.scale,
    deckX: (u) => sample(plan.deckHalf, u) * dim.scale,
  };
}

// Which guns a battered broadside has lost: a fixed scatter per ship, so the same ports go
// first every time and a gun once lost stays lost as the count falls.
function gunSurvives(k, kept) {
  const r = Math.abs(Math.sin(k * 12.9898 + 4.1414) * 43758.5453) % 1;
  return r < kept;
}

/**
 * Opens or shuts the gun ports. closedDecks: set of deck indices whose ports are shut. kept: the
 * fraction of each side's guns still in action ({ L, R }); a dismounted gun leaves an empty port
 * with its lid shot away.
 */
export function setPorts(h, closedDecks, kept = { L: 1, R: 1 }) {
  const shown = h.hullMat.userData.u.uPorts.value;
  for (const m of h.muzzles.slice(0, MAX_PORTS)) {
    m.lost = !gunSurvives(m.index, kept[m.side]);
    const state = m.lost ? PORT.lost : closedDecks.has(m.deck) ? PORT.shut : PORT.open;
    shown[m.index >> 2].setComponent(m.index % 4, state);
  }
}
