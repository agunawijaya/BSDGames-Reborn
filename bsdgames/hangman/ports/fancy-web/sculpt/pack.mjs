// Shrinks the baked sculpts: fewer triangles, small integers, meshopt compression. node pack.mjs out/a.bin ... -> out/a.pak
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
const Q = Number(process.env.Q ?? 1);
for (const file of process.argv.slice(2)) {
  const buf = readFileSync(file), dv = new DataView(buf.buffer, buf.byteOffset, buf.length); let o = 4, total = 0, bytes = 0; const n = dv.getUint32(0, true), heads = [], parts = [];
  const take = (T, c) => { const a = new T(buf.buffer.slice(buf.byteOffset + o, buf.byteOffset + o + c * 4)); o += c * 4; return a; };
  const push = (u8) => { const at = bytes; parts.push(u8); bytes += u8.length; const pad = (4 - bytes % 4) % 4; if (pad) { parts.push(new Uint8Array(pad)); bytes += pad; } return [at, u8.length]; };
  for (let m = 0; m < n; m++) {
    const name = buf.subarray(o, o + 24).toString().replace(/\0.*$/, ''); o += 24; const nv = dv.getUint32(o, true), ni = dv.getUint32(o + 4, true); o += 8; const ratio = dv.getFloat32(o, true); o += 4;
    const p = take(Float32Array, nv * 3), nr = take(Float32Array, nv * 3), l = take(Float32Array, nv * 3), ao = take(Float32Array, nv); let idx = take(Uint32Array, ni); if (!nv) continue;
    [idx] = MeshoptSimplifier.simplifyWithAttributes(idx, p, 3, nr, 3, [.35, .35, .35], null, Math.floor(ni * ratio * Q / 3) * 3, .01);
    const [remap, uniq] = MeshoptEncoder.reorderMesh(idx, true, true);
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], ll = [1e9, 1e9, 1e9], lh = [-1e9, -1e9, -1e9];
    for (let i = 0; i < nv; i++) if (remap[i] !== 0xffffffff) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[i * 3 + k]); hi[k] = Math.max(hi[k], p[i * 3 + k]); ll[k] = Math.min(ll[k], l[i * 3 + k]); lh[k] = Math.max(lh[k], l[i * 3 + k]); }
    const P = new Uint16Array(uniq * 4), N = new Int8Array(uniq * 4), L = new Uint16Array(uniq * 4);
    for (let i = 0; i < nv; i++) { const r = remap[i]; if (r === 0xffffffff) continue; for (let k = 0; k < 3; k++) { P[r * 4 + k] = Math.round((p[i * 3 + k] - lo[k]) / (hi[k] - lo[k] || 1) * 65535); L[r * 4 + k] = Math.round((l[i * 3 + k] - ll[k]) / (lh[k] - ll[k] || 1) * 65535); N[r * 4 + k] = Math.round(nr[i * 3 + k] * 127); } P[r * 4 + 3] = Math.round(ao[i] * 65535); }
    const u8 = (a) => new Uint8Array(a.buffer);
    heads.push({ name, nv: uniq, ni: idx.length, lo, hi, ll, lh, p: push(MeshoptEncoder.encodeVertexBuffer(u8(P), uniq, 8)), n: push(MeshoptEncoder.encodeVertexBuffer(u8(N), uniq, 4)), l: push(MeshoptEncoder.encodeVertexBuffer(u8(L), uniq, 8)), i: push(MeshoptEncoder.encodeIndexBuffer(u8(idx), idx.length, 4)) }); total += idx.length / 3;
  }
  const h = Buffer.from(JSON.stringify(heads).padEnd(Math.ceil(JSON.stringify(heads).length / 4) * 4)), len = Buffer.alloc(4); len.writeUInt32LE(h.length); const out = Buffer.concat([len, h, ...parts]); writeFileSync(file.replace('.bin', '.pak'), out); console.log(file, total | 0, 'triangles', (out.length / 1024 | 0) + ' KB');
}
