// The five ship models: hull, spars and ropes built ahead of time by scripts/ships and packed into
// models/<name>.js. A ship can be set up without waiting for her model: everything the game reads
// (masts, sails, muzzles, the hull's shape) is in models/plans.js, and the drawn hull is hung on
// the ship when the module has arrived.
//
// The files hold +x bow, +y up, +z starboard; Broadside has the bow toward -z and starboard +x.

import * as THREE from 'three';
import { MeshoptDecoder } from '../vendor/meshopt_decoder.js';
import { PLANS } from './models/plans.js';

const STRIDE = 24;
const ROPE_FIELDS = 11;

/** Which model stands for each sail class (1 first rate … 6 brig), and how long she is in metres. */
const BY_CLASS = {
  1: { model: 'first', length: 62 },
  2: { model: 'second', length: 54 },
  3: { model: 'frigate', length: 46 },
  4: { model: 'frigate', length: 44 },
  5: { model: 'sloop', length: 33 },
  6: { model: 'brig', length: 30 },
};
export const modelOfClass = (cls) => BY_CLASS[cls] ?? BY_CLASS[3];

/** A point of the files in Broadside's axes. */
export const toShip = ([x, y, z]) => new THREE.Vector3(z, y, -x);

function hullGeometry(bytes, count, index) {
  const words = new Int16Array(bytes.buffer);
  const signed = new Int8Array(bytes.buffer);
  const position = new Float32Array(count * 3);
  const normal = new Int8Array(count * 4);
  const paint = new Uint8Array(count * 4);
  const finish = new Uint8Array(count * 4);
  const part = new Uint8Array(count * 4);
  const plank = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const at = i * STRIDE;
    const word = at / 2;
    position.set([words[word + 2] / 500, words[word + 1] / 500, -words[word] / 500], i * 3);
    normal.set([signed[at + 10], signed[at + 9], -signed[at + 8]], i * 4);
    paint.set(bytes.subarray(at + 12, at + 16), i * 4);
    finish.set([bytes[at + 16], bytes[at + 17], bytes[at + 18], bytes[at + 11]], i * 4);
    part.set([bytes[at + 6], bytes[at + 7], bytes[at + 19]], i * 4);
    plank.set([words[word + 10] / 4000, words[word + 11] / 4000], i * 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 4, true));
  g.setAttribute('aPaint', new THREE.BufferAttribute(paint, 4, true)); // sqrt colour; what it is
  g.setAttribute('aFinish', new THREE.BufferAttribute(finish, 4, true)); // metal, roughness, planking, occlusion
  g.setAttribute('aPart', new THREE.BufferAttribute(part, 4)); // spar group, gun port, port part
  g.setAttribute('aPlank', new THREE.BufferAttribute(plank, 2));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 20, 0), 75);
  return g;
}

/** Every rope as one instance of a ribbon four stations long, so that it can hang in a curve. */
function ropeGeometry(ropes) {
  const n = ropes.length / ROPE_FIELDS;
  const from = new Float32Array(n * 4);
  const to = new Float32Array(n * 4);
  const cord = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const [ax, ay, az, bx, by, bz, width, groupA, groupB, sag, ratline] = ropes.subarray(i * ROPE_FIELDS, (i + 1) * ROPE_FIELDS);
    from.set([az, ay, -ax, groupA], i * 4);
    to.set([bz, by, -bx, groupB], i * 4);
    cord.set([width, sag, ratline], i * 3);
  }
  const ribbon = [];
  const index = [];
  for (let i = 0; i <= 3; i++) {
    ribbon.push(i / 3, -1, 0, i / 3, 1, 0);
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(ribbon, 3));
  g.setAttribute('aFrom', new THREE.InstancedBufferAttribute(from, 4));
  g.setAttribute('aTo', new THREE.InstancedBufferAttribute(to, 4));
  g.setAttribute('aCord', new THREE.InstancedBufferAttribute(cord, 3));
  g.setIndex(index);
  g.instanceCount = n;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 20, 0), 75);
  return g;
}

async function load(name) {
  const [packed] = await Promise.all([import(`./models/${name}.js`), MeshoptDecoder.ready]);
  const file = Uint8Array.from(atob(packed.default), (c) => c.charCodeAt(0)).buffer;
  const headerLength = new DataView(file).getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, headerLength)));
  const part = ([offset, length]) => new Uint8Array(file, 4 + headerLength + offset, length);
  const levels = header.levels.map((level) => {
    const vertices = new Uint8Array(level.vertexCount * STRIDE);
    const index = new Uint32Array(level.indexCount);
    MeshoptDecoder.decodeGltfBuffer(vertices, level.vertexCount, STRIDE, part(level.vertices), 'ATTRIBUTES');
    MeshoptDecoder.decodeGltfBuffer(new Uint8Array(index.buffer), level.indexCount, 4, part(level.indices), 'TRIANGLES');
    return hullGeometry(vertices, level.vertexCount, index);
  });
  return { levels, ropes: ropeGeometry(new Float32Array(part(header.ropes).slice().buffer)) };
}

const loading = new Map();
const loaded = new Map();

/** Calls `use` with the model's geometry: at once when it is here already, else when it arrives. */
export function withModel(name, use) {
  if (loaded.has(name)) {
    use(loaded.get(name));
    return;
  }
  if (!loading.has(name)) loading.set(name, load(name).then((model) => { loaded.set(name, model); return model; }));
  loading.get(name).then(use).catch((err) => {
    loading.delete(name); // the next battle asks again
    console.error(err);
  });
}

/** True once every model asked for so far has arrived. */
export const modelsReady = () => [...loading.keys()].every((name) => loaded.has(name));

/** Loads all the models one after another, so that later battles open with their ships drawn. */
export function loadAllModels() {
  const names = Object.keys(PLANS);
  const next = () => { if (names.length) withModel(names.shift(), next); };
  next();
}
