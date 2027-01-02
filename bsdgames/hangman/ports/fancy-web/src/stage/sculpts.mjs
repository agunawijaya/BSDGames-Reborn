import * as THREE from '../../vendor/three/three.mjs';
const { MeshoptDecoder } = THREE;
// Unpacks a sculpt into three.js geometries, one per part.
export async function unpack(u8) {
  await MeshoptDecoder.ready;
  const dv = new DataView(u8.buffer, u8.byteOffset),
    hl = dv.getUint32(0, true),
    heads = JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + hl))),
    base = 4 + hl;
  return heads.map((h) => {
    const src = ([a, n]) => u8.subarray(base + a, base + a + n),
      vb = (s, st) => {
        const t = new Uint8Array(h.nv * st);
        MeshoptDecoder.decodeVertexBuffer(t, h.nv, st, src(s));
        return t.buffer;
      };
    const P = new Uint16Array(vb(h.p, 8)),
      N = new Int8Array(vb(h.n, 4)),
      L = new Uint16Array(vb(h.l, 8)),
      I = new Uint8Array(h.ni * 4);
    MeshoptDecoder.decodeIndexBuffer(I, h.ni, 4, src(h.i));
    const pos = new Float32Array(h.nv * 3),
      loc = new Float32Array(h.nv * 3),
      nor = new Float32Array(h.nv * 3),
      ao = new Float32Array(h.nv);
    for (let i = 0; i < h.nv; i++) {
      for (let k = 0; k < 3; k++) {
        pos[i * 3 + k] = h.lo[k] + (P[i * 4 + k] / 65535) * (h.hi[k] - h.lo[k]);
        loc[i * 3 + k] = h.ll[k] + (L[i * 4 + k] / 65535) * (h.lh[k] - h.ll[k]);
        nor[i * 3 + k] = N[i * 4 + k] / 127;
      }
      ao[i] = P[i * 4 + 3] / 65535;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('loc', new THREE.BufferAttribute(loc, 3));
    g.setAttribute('ao', new THREE.BufferAttribute(ao, 1));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(I.buffer), 1));
    g.name = h.name;
    return g;
  });
}

/** Fetches one sculpt from models/ and unpacks it. */
export async function loadSculpt(name) {
  const reply = await fetch(new URL(`../../models/${name}.pak`, import.meta.url));
  if (!reply.ok) throw new Error(`models/${name}.pak: ${reply.status}`);
  return unpack(new Uint8Array(await reply.arrayBuffer()));
}
