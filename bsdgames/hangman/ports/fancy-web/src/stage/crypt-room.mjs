import * as THREE from '../../vendor/three/three.mjs';
import { NOISE, surface as stone, time } from './paint.mjs';
const { mergeGeometries } = THREE;
// The crypt: a vaulted nave, a great window with the moon behind it, a stone coffin on its dais, two standing candelabra.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const WALL = stone(
  `vec3 b=blocks(uv,vec2(.92,.46));float j=smoothstep(.0,.022,b.x);float g=fb(vW*3.);col=mix(vec3(.10,.10,.115),vec3(.205,.20,.205),b.y*.6+g*.5);col*=mix(.28,1.,j);col*=.72+.5*fb(vW*17.);float moss=smoothstep(.52,.72,fb(vW*1.3+5.))*smoothstep(3.2,.2,vW.y);col=mix(col,vec3(.045,.060,.040),moss*.7);float drip=smoothstep(.55,.8,vn(vec3(uv.x*5.,uv.y*.5,1.)));col*=1.-.35*drip;H=j*.018+fb(vW*9.)*.016+fb(vW*40.)*.004+b.z*.008;rough=.86-.25*drip;`,
);
const CARVED = stone(
  `float g=fb(vW*4.);col=mix(vec3(.125,.125,.14),vec3(.235,.23,.235),g);col*=.75+.45*fb(vW*21.);float jt=smoothstep(.0,.014,abs(mod(vW.y+.2,.62)-.31)-.0);col*=mix(.55,1.,jt);H=fb(vW*12.)*.010+fb(vW*46.)*.003+jt*.006;rough=.82;`,
);
const TOMB = stone(
  `float g=fb(vW*5.+2.);col=mix(vec3(.115,.125,.150),vec3(.235,.250,.285),g);col*=.72+.5*fb(vW*26.);float cr=smoothstep(.005,.0,abs(fb(vW*3.+9.)-.47))*smoothstep(.56,.64,fb(vW*1.1+3.));col*=1.-.7*cr;col=mix(col,col*vec3(.55,.68,.50),smoothstep(.5,.7,fb(vW*2.2+20.))*.6);H=vn(vW*34.)*.0016+fb(vW*90.)*.0016-smoothstep(.62,.80,vn(vW*26.))*.0035-cr*.002;rough=.72;`,
);
const FLOOR = stone(
  `vec3 b=blocks(vW.xz,vec2(1.15,.78));float j=smoothstep(.0,.020,b.x);float g=fb(vW*2.6);col=mix(vec3(.075,.078,.092),vec3(.165,.162,.170),b.y*.6+g*.45);col*=mix(.25,1.,j);col*=.72+.5*fb(vW*19.);float wet=smoothstep(.44,.60,fb(vec3(vW.xz*.55,4.)));rough=mix(.66,.15,wet*j);col*=1.-.45*wet;H=(j*.014+fb(vW*8.)*.010+b.z*.008)*(1.-.75*wet)+fb(vW*34.)*.002*(1.-wet);`,
);
const IRON = new THREE.MeshStandardMaterial({ color: 0x1a1715, roughness: 0.42, metalness: 0.85 }),
  WAX = new THREE.MeshPhysicalMaterial({ color: 0xcdb98c, roughness: 0.5, emissive: 0x6b3a10, emissiveIntensity: 0.25 });
const pointed = (a, H) => {
  const R = (a * a + H * H) / (2 * a);
  return (x) => {
    const t = Math.abs(x) + R - a;
    return Math.sqrt(Math.max(0, R * R - t * t));
  };
};
function gothic(a, spring, apex, y0, n = 14) {
  const h = pointed(a, apex - spring),
    p = [[-a, y0]];
  for (let i = -n; i <= n; i++) {
    const x = a * Math.sin(((i / n) * Math.PI) / 2);
    p.push([x, spring + h(x)]);
  }
  p.push([a, y0]);
  return p;
}
const shape = (p) => {
  const s = new THREE.Shape();
  p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
};
const hole = (p) => {
  const s = new THREE.Path();
  p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
};
const circ = (x, y, r, n = 28) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 6.2832), y + r * Math.sin((i / n) * 6.2832)]);
export function crypt(skullGeo) {
  const g = new THREE.Group(),
    add = (geo, mat, cast = true, recv = true) => {
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = cast;
      m.receiveShadow = recv;
      g.add(m);
      return m;
    };
  const ZB = -6.2,
    A = 2.95,
    ZS = [-4.5, -0.9, 2.7, 6.3],
    SP = 3.5,
    HB = 2.55;
  // floor and dais
  const fl = new THREE.PlaneGeometry(14, 22, 1, 1);
  fl.rotateX(-Math.PI / 2);
  add(fl, FLOOR, false);
  for (const [w, d, h, y] of [
    [4.3, 2.5, 0.16, 0.08],
    [3.5, 1.8, 0.16, 0.24],
  ]) {
    const b = new THREE.BoxGeometry(w, h, d);
    b.translate(0, y, -3.3);
    add(b, TOMB);
  }
  // back wall and its window: three lancets under a rose
  const wall = shape([
      [-7, 0],
      [7, 0],
      [7, 8],
      [-7, 8],
    ]),
    W = 1.72,
    ws = 3.9,
    wa = 6.15,
    wy = 1.62;
  wall.holes.push(hole(gothic(W, ws, wa, wy)));
  const wg = new THREE.ExtrudeGeometry(wall, { depth: 0.7, bevelEnabled: false });
  wg.translate(0, 0, ZB - 0.7);
  add(wg, WALL);
  const tr = shape(gothic(W + 0.02, ws, wa + 0.02, wy - 0.02));
  const lw = 0.485;
  for (const x of [-1.13, 0, 1.13]) tr.holes.push(hole(gothic(lw, x ? 3.55 : 3.75, x ? 4.28 : 4.5, wy + 0.05).map(([a, b]) => [a + x, b])));
  tr.holes.push(hole(circ(-0.62, 4.83, 0.26)), hole(circ(0.62, 4.83, 0.26)));
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 + Math.PI / 6;
    tr.holes.push(hole(circ(Math.cos(a) * 0.205, 5.33 + Math.sin(a) * 0.205, 0.088, 16)));
  }
  tr.holes.push(hole(circ(0, 5.33, 0.075, 16)));
  const tg = new THREE.ExtrudeGeometry(tr, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.035, bevelSegments: 2 });
  tg.translate(0, 0, ZB - 0.45);
  add(tg, CARVED);
  const bars = [];
  for (const x of [-1.13, 0, 1.13]) {
    for (let y = wy + 0.45; y < 4.2; y += 0.42) {
      const b = new THREE.BoxGeometry(0.98, 0.018, 0.018);
      b.translate(x, y, ZB - 0.36);
      bars.push(b);
    }
    for (const q of [-0.16, 0.16]) {
      const b = new THREE.BoxGeometry(0.014, 2.6, 0.014);
      b.translate(x + q, 2.9, ZB - 0.36);
      bars.push(b);
    }
  }
  add(mergeGeometries(bars), IRON);
  for (const r of [0, 1]) {
    const f = shape([
      ...gothic(W + 0.34 + r * 0.14, ws, wa + 0.36 + r * 0.14, wy - 0.12),
      ...gothic(W - 0.03 + r * 0.34, ws, wa - 0.03 + r * 0.36, wy - 0.12).reverse(),
    ]);
    const e = new THREE.ExtrudeGeometry(f, { depth: 0.03 + r * 0.03, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3 });
    e.translate(0, 0, ZB);
    add(e, CARVED);
  }
  const sill = new THREE.BoxGeometry(4.3, 0.16, 0.36);
  sill.translate(0, wy - 0.12, ZB + 0.12);
  add(sill, CARVED);
  // side walls with blind arches
  for (const s of [-1, 1]) {
    const sw = shape([
      [-8, 0],
      [13, 0],
      [13, 8],
      [-8, 8],
    ]);
    for (const z of [-2.7, 0.9, 4.5])
      sw.holes.push(
        hole(
          gothic(1.15, 2.4, 3.9, 0.5)
            .map(([a, b]) => [a - z * s * -1 * 1 * 1, b])
            .map(([a, b]) => [a, b]),
        ),
      );
    const e = new THREE.ExtrudeGeometry(sw, { depth: 0.6, bevelEnabled: false });
    e.rotateY(-Math.PI / 2);
    e.translate(s > 0 ? 5.3 : -4.7, 0, 0);
    add(e, WALL, false);
    const bk = new THREE.PlaneGeometry(22, 8);
    bk.rotateY((-s * Math.PI) / 2);
    bk.translate(s * 5.25, 4, 0);
    add(bk, WALL, false);
  }
  // clustered columns
  const prof = (r, pts) =>
    new THREE.LatheGeometry(
      pts.map(([a, y]) => new THREE.Vector2(a * r, y)),
      24,
    );
  const col = [];
  const core = new THREE.CylinderGeometry(0.25, 0.25, SP, 16);
  core.translate(0, SP / 2, 0);
  col.push(core);
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4,
      c = new THREE.CylinderGeometry(0.085, 0.085, SP, 10);
    c.translate(Math.cos(a) * 0.27, SP / 2, Math.sin(a) * 0.27);
    col.push(c);
  }
  col.push(
    prof(1, [
      [0.52, 0],
      [0.52, 0.22],
      [0.47, 0.26],
      [0.49, 0.33],
      [0.45, 0.4],
      [0.37, 0.44],
      [0.4, 0.5],
      [0.35, 0.56],
    ]),
    prof(1, [
      [0.34, SP - 0.46],
      [0.39, SP - 0.42],
      [0.36, SP - 0.36],
      [0.38, SP - 0.26],
      [0.47, SP - 0.12],
      [0.53, SP - 0.08],
      [0.53, SP + 0.05],
      [0.0, SP + 0.05],
    ]),
  );
  const cg = mergeGeometries(col.map((x) => (x.index ? x.toNonIndexed() : x)));
  const cols = [];
  for (const z of ZS) for (const s of [-1, 1]) cols.push([s * A, z]);
  const im = new THREE.InstancedMesh(cg, CARVED, cols.length);
  cols.forEach(([x, z], i) => im.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0, z)));
  im.castShadow = im.receiveShadow = true;
  im.frustumCulled = false;
  g.add(im);
  // vault: webs and ribs
  const hx = pointed(A, HB),
    hz = pointed(1.8, HB);
  const vz0 = ZB - 0.1,
    vz1 = 8.1,
    nx = 60,
    nz = 150,
    vp = [],
    vi = [];
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const x = -A + (2 * A * i) / nx,
        z = vz0 + ((vz1 - vz0) * j) / nz;
      const zz = ((((z + 2.7 + 18) % 3.6) + 3.6) % 3.6) - 1.8 + 0.0;
      const zl = Math.abs(((((z - -2.7) % 3.6) + 5.4) % 3.6) - 1.8);
      vp.push(x, SP + Math.max(hx(x), hz(zl)), z);
      void zz;
      if (i < nx && j < nz) {
        const a = j * (nx + 1) + i;
        vi.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1);
      }
    }
  const vg = new THREE.BufferGeometry();
  vg.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3));
  vg.setIndex(vi);
  vg.computeVertexNormals();
  const vm = WALL.clone();
  vm.onBeforeCompile = WALL.onBeforeCompile;
  vm.customProgramCacheKey = WALL.customProgramCacheKey;
  vm.side = THREE.DoubleSide;
  add(vg, vm, false);
  const ribs = [],
    tube = (pts, r) => ribs.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, r, 8));
  for (const z of ZS) {
    const p = [];
    for (let i = 0; i <= 24; i++) {
      const x = -A + (2 * A * i) / 24;
      p.push(V(x, SP + hx(x) - 0.03, z));
    }
    tube(p, 0.125);
    for (const o of [-0.13, 0.13])
      tube(
        p.map((q) => V(q.x * 0.985, q.y - 0.05, q.z + o)),
        0.05,
      );
  }
  for (const z of [-2.7, 0.9, 4.5]) {
    for (const s of [-1, 1]) {
      const p = [];
      for (let i = 0; i <= 24; i++) {
        const t = -1 + i / 12;
        p.push(V(t * A, SP + Math.max(hx(t * A), hz(t * 1.8)) - 0.02, z + s * t * 1.8));
      }
      tube(p, 0.085);
      const q = [];
      for (let i = 0; i <= 20; i++) {
        const t = -1 + i / 10;
        q.push(V(s * A, SP + hz(t * 1.8) - 0.03, z + t * 1.8));
      }
      tube(q, 0.11);
    }
    const b = new THREE.SphereGeometry(0.17, 14, 10);
    b.scale(1, 0.55, 1);
    b.translate(0, SP + HB - 0.06, z);
    ribs.push(b);
  }
  add(mergeGeometries(ribs), CARVED);
  // the coffin: a trough with carved arcades, and its lid
  const T = new THREE.Group();
  T.position.set(0, 0.32, -3.3);
  g.add(T);
  const tadd = (geo, mat = TOMB) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    T.add(m);
    return m;
  };
  const L = 2.5,
    D = 1.02,
    Hh = 0.74;
  const plan = (e) => [
    [-L / 2 - e, -D * 0.36 - e],
    [L / 2 + e, -D / 2 - e],
    [L / 2 + e, D / 2 + e],
    [-L / 2 - e, D * 0.36 + e],
  ];
  const tro = (e0, e1, y0, y1, bev = 0.012) => {
    const s = shape(plan(e0));
    if (e1 !== null) s.holes.push(hole(plan(e1)));
    const e = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2 });
    e.rotateX(-Math.PI / 2);
    e.translate(0, y0, 0);
    return e;
  };
  tadd(tro(0, -0.11, 0.1, Hh));
  tadd(tro(0.07, null, 0, 0.1));
  tadd(tro(0.05, -0.1, Hh - 0.09, Hh));
  const inner = tro(-0.1, null, 0.1, 0.2);
  tadd(inner, new THREE.MeshStandardMaterial({ color: 0x3a0509, roughness: 0.8 }));
  const arcs = [];
  for (let k = 0; k < 7; k++) {
    const x = -1.05 + k * 0.35,
      zf = D * (0.36 + (0.14 * (x + L / 2)) / L) + 0.006;
    const s = shape(gothic(0.155, 0.4, 0.6, 0.16, 8).map(([a, b]) => [a + x, b]));
    s.holes.push(hole(gothic(0.115, 0.39, 0.545, 0.19, 8).map(([a, b]) => [a + x, b])));
    const e = new THREE.ExtrudeGeometry(s, { depth: 0.028, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 });
    e.translate(0, 0, zf);
    arcs.push(e);
  }
  tadd(mergeGeometries(arcs));
  const lid = new THREE.Group();
  T.add(lid);
  const ladd = (geo) => {
    const m = new THREE.Mesh(geo, TOMB);
    m.castShadow = m.receiveShadow = true;
    lid.add(m);
  };
  ladd(tro(0.07, null, 0, 0.09, 0.018));
  ladd(tro(-0.1, null, 0.09, 0.14, 0.03));
  const cr = shape([
    [-1.0, -0.055],
    [0.38, -0.055],
    [0.38, -0.27],
    [0.49, -0.27],
    [0.49, -0.055],
    [0.86, -0.055],
    [0.86, 0.055],
    [0.49, 0.055],
    [0.49, 0.27],
    [0.38, 0.27],
    [0.38, 0.055],
    [-1.0, 0.055],
  ]);
  const ce = new THREE.ExtrudeGeometry(cr, { depth: 0.035, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.016, bevelSegments: 3 });
  ce.rotateX(-Math.PI / 2);
  ce.translate(0, 0.15, 0);
  ladd(ce);
  lid.position.y = Hh;
  // candelabra: three candles each
  const flames = [];
  const stand = (x, z, r) => {
    const c = new THREE.Group();
    c.position.set(x, 0, z);
    c.rotation.y = r;
    g.add(c);
    const parts = [
      prof(1, [
        [0.24, 0],
        [0.25, 0.03],
        [0.12, 0.07],
        [0.05, 0.12],
        [0.03, 0.2],
        [0.026, 0.6],
        [0.055, 0.64],
        [0.055, 0.68],
        [0.026, 0.72],
        [0.024, 1.1],
        [0.05, 1.14],
        [0.05, 1.18],
        [0.022, 1.22],
        [0.02, 1.52],
        [0.0, 1.53],
      ]),
    ];
    const arm = (dx, top) => {
      if (dx)
        parts.push(
          new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3([V(0, 1.16, 0), V(dx * 0.45, 1.08, 0), V(dx * 0.9, 1.15, 0), V(dx, top, 0)]),
            20,
            0.014,
            8,
          ),
        );
      const cup = prof(1, [
        [0.0, 0],
        [0.065, 0.012],
        [0.085, 0.03],
        [0.028, 0.035],
        [0.03, 0.08],
        [0.0, 0.08],
      ]);
      cup.translate(dx, top, 0);
      parts.push(cup);
      const h = 0.17 + 0.05 * Math.abs(Math.sin(dx * 40 + x));
      const w = new THREE.CylinderGeometry(0.0215, 0.024, h, 12);
      w.translate(dx, top + 0.07 + h / 2, 0);
      const wm = new THREE.Mesh(w, WAX);
      wm.castShadow = true;
      c.add(wm);
      const d = new THREE.SphereGeometry(0.012, 8, 6);
      d.scale(0.8, 2.6, 0.8);
      d.translate(dx + 0.02, top + h * 0.8, 0.006);
      c.add(new THREE.Mesh(d, WAX));
      const f = flame();
      f.position.set(dx, top + 0.07 + h + 0.002, 0);
      c.add(f);
      f.userData.at = V(0, 0, 0);
      flames.push(f);
    };
    arm(-0.26, 1.36);
    arm(0, 1.5);
    arm(0.26, 1.36);
    const m = new THREE.Mesh(mergeGeometries(parts.map((q) => (q.index ? q.toNonIndexed() : q))), IRON);
    m.castShadow = true;
    c.add(m);
    return c;
  };
  stand(-2.05, -2.15, 0.25);
  stand(2.05, -2.15, -0.25);
  // old bones
  if (skullGeo) {
    const bone = stone(`col=mix(vec3(.20,.165,.115),vec3(.36,.31,.225),fb(vW*16.));col*=.6+.6*fb(vW*50.);H=fb(vW*50.)*.003;rough=.75;`);
    const at = [
      [-2.45, 0, -3.5, 0.5, 1],
      [-2.25, 0, -3.2, 1.1, 1],
      [-2.5, 0, -3.15, 0.2, 1],
      [-2.38, 0.165, -3.3, 0.7, 1],
      [2.42, 0, -3.35, -0.7, 1],
      [2.2, 0, -3.1, -0.2, 1],
      [1.72, 0, 0.9, -1.1, 1],
      [-1.62, 0.32, -2.75, 0.3, 1],
    ];
    const k = new THREE.InstancedMesh(skullGeo, bone, at.length);
    at.forEach(([x, y, z, r, s], i) =>
      k.setMatrixAt(
        i,
        new THREE.Matrix4().compose(
          V(x, y - 0.012, z),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(((i % 3) - 1) * 0.18, r, (i % 2) * 0.25)),
          V(s, s, s),
        ),
      ),
    );
    k.castShadow = k.receiveShadow = true;
    k.frustumCulled = false;
    g.add(k);
  }
  // chains from the vault, cobwebs in the corners
  const link = new THREE.TorusGeometry(0.04, 0.0105, 6, 14);
  link.scale(0.72, 1.15, 1);
  const ch = [];
  for (const [x, z, n, y] of [
    [-1.55, 0.2, 34, 5.5],
    [1.7, -1.7, 26, 5.6],
    [-0.9, 2.6, 22, 5.7],
  ])
    for (let i = 0; i < n; i++) ch.push([x, y - i * 0.068, z, i % 2 ? Math.PI / 2 : 0]);
  const cm = new THREE.InstancedMesh(link, IRON, ch.length);
  ch.forEach(([x, y, z, r], i) => cm.setMatrixAt(i, new THREE.Matrix4().makeRotationY(r + 0.3).setPosition(x, y, z)));
  cm.castShadow = true;
  cm.frustumCulled = false;
  g.add(cm);
  const wp = [];
  const web = (o, u, v, R) => {
    const n = 9,
      dir = (k, r) =>
        o
          .clone()
          .addScaledVector(u, Math.cos((k / (n - 1)) * 1.5) * r)
          .addScaledVector(v, Math.sin((k / (n - 1)) * 1.5) * r);
    for (let k = 0; k < n; k++) {
      wp.push(o, dir(k, R * (0.8 + 0.2 * Math.sin(k * 7))));
      if (k)
        for (let r = 1; r < 9; r++) {
          let a = dir(k - 1, (R * r) / 10);
          const e = dir(k, (R * r) / 10),
            s0 = a.clone();
          for (let q = 1; q <= 5; q++) {
            const f = q / 5,
              b = s0
                .clone()
                .lerp(e, f)
                .lerp(o, 0.1 * 4 * f * (1 - f));
            wp.push(a, b);
            a = b;
          }
        }
    }
  };
  web(V(-2.62, 3.1, -4.4), V(1, 0, 0.15), V(0, -1, 0), 1.0);
  web(V(2.62, 3.15, -4.4), V(-1, 0, 0.1), V(0, -1, 0), 0.9);
  web(V(-2.6, 3.2, -0.8), V(0.9, 0, -0.5), V(0, -1, 0), 1.1);
  web(V(2.6, 3.0, 2.6), V(-0.8, 0, -0.7), V(0, -1, 0), 0.9);
  const wl = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(wp),
    new THREE.LineBasicMaterial({ color: 0x8fa0bb, transparent: true, opacity: 0.1, depthWrite: false }),
  );
  g.add(wl);
  return { group: g, lid, lidY: Hh, flames, coffinTop: 0.32 + Hh };
}
export function flame() {
  const g = new THREE.Group();
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uT: time, uS: { value: Math.random() * 99 }, uL: { value: 1 } },
    vertexShader: `varying vec2 v;void main(){v=uv;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 rt=normalize(cross(up,vec3(0.,0.,1.)));c.xyz+=rt*position.x+up*position.y;gl_Position=projectionMatrix*c;}`,
    fragmentShader: `varying vec2 v;uniform float uT,uS,uL;${NOISE}void main(){vec2 p=vec2((v.x-.5)*.34,v.y*.34-.095);float w=(vn(vec3(p.y*16.-uT*3.,uS,uT*.6))-.5)*.030*smoothstep(0.,.1,p.y);p.x+=w;float y=p.y/.105;float r=.0165*sqrt(max(0.,y+.02))*(1.-y)*2.1;float d=abs(p.x)-r;float a=smoothstep(.003,-.006,d)*step(0.,y)*step(y,1.);vec3 c=mix(vec3(1.,.50,.10),vec3(1.,.90,.55),smoothstep(-.001,-.010,d));c=mix(vec3(.15,.25,1.),c,smoothstep(.02,.28,y));float gl=exp(-length((p-vec2(0.,.045))*vec2(1.,.8))*26.);gl_FragColor=vec4((c*a*5.+vec3(1.,.45,.12)*gl*.55)*uL,1.);}`,
  });
  const q = new THREE.PlaneGeometry(0.34, 0.34);
  q.translate(0, 0.075, 0);
  const k = new THREE.Mesh(q, m);
  k.renderOrder = 5;
  g.add(k);
  g.userData.mat = m;
  return g;
}
// what is outside the window: clouds, the moon, a black ridge with a castle on it
export function sky() {
  const m = new THREE.ShaderMaterial({
    depthWrite: false,
    fog: false,
    uniforms: { uT: time, uDawn: { value: 0 }, uMoon: { value: new THREE.Vector2(0.5, 0.5) }, uMR: { value: 0.07 }, uFlash: { value: 0 } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v;uniform float uT,uDawn,uMR,uFlash;uniform vec2 uMoon;${NOISE}
  void main(){vec2 p=(v-uMoon)*vec2(34./22.,1.);float r=length(p);vec3 n=mix(vec3(.030,.050,.105),vec3(.008,.013,.034),smoothstep(.2,.95,v.y));vec3 dw=mix(vec3(1.5,.62,.20),vec3(.20,.26,.48),smoothstep(.30,.85,v.y));vec3 c=mix(n,dw,uDawn);
  float cl=fb(vec3(v*vec2(7.,13.)+vec2(uT*.010,0.),uT*.012));float cv=smoothstep(.38,.72,cl);vec2 q=p/uMR;float disc=smoothstep(1.,.965,length(q));float mar=fb(vec3(q*1.9+4.,2.));float cra=smoothstep(.62,.70,vn(vec3(q*6.,5.)))*.15;vec3 moon=vec3(1.,.95,.83)*(1.9-1.15*smoothstep(.42,.64,mar)-cra)*(1.-.28*pow(length(q),4.));
  float night=1.-uDawn;c+=night*(vec3(.34,.44,.66)*exp(-r*9.)*.9+vec3(.5,.55,.7)*exp(-max(0.,r-uMR)*42.)*.8);c=mix(c,moon*1.05,disc*night*.92);vec3 cc=mix(mix(vec3(.020,.028,.055),vec3(.50,.56,.72),exp(-r*7.5)),mix(vec3(.75,.26,.12),vec3(1.9,.95,.42),cl),uDawn);c=mix(c,cc,cv*mix(.62,.55,uDawn)*(1.-disc*night*.55));
  vec2 sg=v*vec2(310.,200.);float st=step(.994,h31(vec3(floor(sg),1.)))*smoothstep(.20,.06,length(fract(sg)-.5));c+=st*night*(1.-cv)*.5*smoothstep(.16,.4,r);
  float x=v.x*34.;float ridge=.236+.030*fb(vec3(x*.45,1.,1.))+.055*fb(vec3(x*.16,5.,1.))+.008*vn(vec3(x*5.,1.,1.));float bx=x-20.6;float cas=0.;
  #define TW(a,w,h) {float d=abs(bx-(a));cas=max(cas,step(d,w)*(h));cas=max(cas,(h)+(w)*.10*(1.-d/(w*1.25))*step(d,w*1.25));}
  TW(0.,.34,.375)TW(-.85,.22,.345)TW(.75,.18,.358)TW(1.35,.26,.332)cas=max(cas,step(abs(bx-.1),1.3)*.318);ridge=max(ridge,cas);float land=step(v.y,ridge);vec3 lc=mix(vec3(.004,.006,.013),vec3(.10,.035,.02),uDawn);if(land>.5){c=lc;float win=step(abs(fract(bx*2.6)-.5),.07)*step(abs(fract(v.y*95.)-.5),.16)*step(.86,h31(vec3(floor(bx*2.6),floor(v.y*95.),2.)))*step(v.y,cas-.012)*step(.285,v.y);c+=vec3(1.1,.55,.15)*win*night;}
  c+=uFlash*vec3(.55,.62,.9);gl_FragColor=vec4(c,1.);}`,
  });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(34, 22), m);
  s.position.set(0, 6.2, -24);
  return s;
}
// mist along the floor, dust in the light, bats under the vault
export function mist() {
  const g = new THREE.Group();
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uT: time, uC: { value: new THREE.Color(0.16, 0.21, 0.33) }, uI: { value: 1 } },
    vertexShader:
      'varying vec3 w;varying float vz;void main(){w=(modelMatrix*vec4(position,1.)).xyz;vec4 m=viewMatrix*vec4(w,1.);vz=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: `varying vec3 w;varying float vz;uniform float uT,uI;uniform vec3 uC;${NOISE}void main(){float d=fb(vec3(w.xz*.75+vec2(uT*.06,uT*.025),w.y*3.+uT*.05));float a=smoothstep(.36,.78,d)*smoothstep(.55,0.,w.y)*smoothstep(.2,1.6,vz)*.24*uI;gl_FragColor=vec4(uC,a);}`,
  });
  for (let i = 0; i < 9; i++) {
    const q = new THREE.PlaneGeometry(12, 20);
    q.rotateX(-Math.PI / 2);
    const k = new THREE.Mesh(q, m);
    k.position.set(0, 0.05 + i * 0.052, 0);
    k.renderOrder = 3;
    g.add(k);
  }
  g.userData.mat = m;
  return g;
}
export function dust(n = 420) {
  const p = new Float32Array(n * 3),
    r = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    p[i * 3] = (Math.random() - 0.5) * 6;
    p[i * 3 + 1] = Math.random() * 4;
    p[i * 3 + 2] = -5 + Math.random() * 9;
    r[i] = Math.random();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('r', new THREE.BufferAttribute(r, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uT: time, uC: { value: new THREE.Color(0.5, 0.6, 0.9) } },
    vertexShader:
      'attribute float r;uniform float uT;varying float a;void main(){vec3 p=position;p.x+=sin(uT*.15+r*40.)*.35;p.y=mod(p.y-uT*.02*(1.+r),4.);p.z+=cos(uT*.11+r*70.)*.3;vec4 m=modelViewMatrix*vec4(p,1.);a=(.25+.75*r)*(.6+.4*sin(uT*(1.+r)+r*50.))*smoothstep(.5,1.5,-m.z);gl_PointSize=(5.+7.*r)/max(.6,-m.z);gl_Position=projectionMatrix*m;}',
    fragmentShader:
      'varying float a;uniform vec3 uC;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(uC*a*smoothstep(.5,0.,d)*.5,1.);}',
  });
  const k = new THREE.Points(g, m);
  k.frustumCulled = false;
  return k;
}
export function bats(n = 9) {
  const s = new THREE.Shape();
  [
    [0, 0.06],
    [0.1, 0.03],
    [0.22, 0.13],
    [0.46, 0.09],
    [0.4, 0.0],
    [0.36, -0.07],
    [0.28, -0.03],
    [0.2, -0.09],
    [0.12, -0.04],
    [0.05, -0.1],
    [0, -0.14],
  ].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const a = new THREE.ShapeGeometry(s),
    b = a.clone();
  b.scale(-1, 1, 1);
  b.index.array.reverse();
  const wing = mergeGeometries([a, b]);
  wing.rotateX(-Math.PI / 2);
  const body = new THREE.SphereGeometry(0.055, 10, 8);
  body.scale(0.8, 0.8, 1.6);
  const geo = mergeGeometries([wing, body]);
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { uT: time, uS: { value: i * 1.7 } },
      vertexShader:
        'uniform float uT,uS;void main(){vec3 p=position;float f=sin(uT*13.+uS*5.);p.y+=abs(p.x)*f*.85-abs(f)*.04;p.x*=1.-.22*abs(f);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      fragmentShader: 'void main(){gl_FragColor=vec4(.006,.006,.011,1.);}',
    });
    const k = new THREE.Mesh(geo, m);
    k.userData.s = i;
    g.add(k);
  }
  g.userData.fly = (t) =>
    g.children.forEach((k) => {
      const s = k.userData.s,
        a = t * (0.32 + 0.05 * (s % 4)) + s * 2.1,
        R = 1.2 + (s % 3) * 0.6;
      const at = (q) =>
        V(Math.cos(q) * R * 1.3 + Math.sin(s) * 0.5, 3.4 + Math.sin(q * 1.7 + s) * 0.7 + (s % 4) * 0.22, -3.9 + Math.sin(q) * R * 0.8);
      const p = at(a),
        q = at(a + 0.06);
      k.position.copy(p);
      k.lookAt(q);
      k.rotateX(-1.0);
      k.scale.setScalar(0.62 + 0.12 * (s % 3));
    });
  return g;
}
