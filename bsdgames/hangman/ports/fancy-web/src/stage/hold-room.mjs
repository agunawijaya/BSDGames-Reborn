// The Pirate's Hold: a ship's belly of oak, a barred hatch above, and the sea coming in.
import * as THREE from '../../vendor/three/three.mjs';
import { flame } from './crypt-room.mjs';
import { flood, NOISE, surface, time } from './paint.mjs';

const { mergeGeometries } = THREE;
const at = (x, y, z) => new THREE.Vector3(x, y, z);

// Oak along the u axis: long grain, a knot here and there, each plank its own tone, tar in the seams, nails at the butts.
const OAK = `
vec3 oak(vec2 g,float id){float n=fb(vec3(g.x*1.1+id*7.,g.y*15.,id));float ring=sin(g.y*70.+n*16.+id*40.)*.5+.5;float fine=vn(vec3(g.x*6.,g.y*95.,id*3.));return mix(mix(vec3(.056,.036,.022),vec3(.155,.104,.062),n),vec3(.190,.132,.082),ring*.35)*(.65+.5*fine)*(.62+.6*h31(vec3(id,3.,8.)));}
`;
const planks = (width, length, extra = '') => `
  vec2 q=vec2(uv.x,uv.y/${width.toFixed(3)});float row=floor(q.y),fy=fract(q.y);float shift=h31(vec3(row,2.,5.))*${length.toFixed(2)};float cell=floor((q.x+shift)/${length.toFixed(2)}),fx=fract((q.x+shift)/${length.toFixed(2)})*${length.toFixed(2)};float id=h31(vec3(row,cell,1.))*17.;
  col=oak(vec2(uv.x,uv.y),id);float seam=min(min(fy,1.-fy)*${width.toFixed(3)},min(fx,${length.toFixed(2)}-fx));float j=smoothstep(.002,.011,seam);col*=mix(.14,1.,j);
  vec2 nail=vec2(min(fx,${length.toFixed(2)}-fx)-.045,abs(fy-.5)*${width.toFixed(3)}-${(width * 0.26).toFixed(3)});float nd=length(nail);col=mix(col,vec3(.03,.026,.024),smoothstep(.011,.008,nd));
  H=j*.007+fb(vec3(uv.x*3.,uv.y*34.,id))*.0045+h31(vec3(row,cell,4.))*.003;rough=.66+.2*fb(vW*8.);
  float slime=smoothstep(.50,.72,fb(vW*1.6+2.))*smoothstep(2.1,.2,vW.y);col=mix(col,vec3(.022,.040,.026),slime*.6);rough=mix(rough,.30,slime);${extra}`;
const wood = (code, opts) => surface(code, { ...opts, helpers: OAK });

const HULL = wood(planks(0.235, 2.3));
const BULKHEAD = wood(planks(0.21, 1.7, 'col*=.92;'));
const FLOOR = wood(
  planks(0.25, 2.1, 'float wet=smoothstep(.40,.62,fb(vec3(vW.xz*.8,3.)));rough=mix(rough,.24,wet*j);col*=1.-.4*wet;H*=1.-.6*wet;').replaceAll(
    'uv.',
    'vW.zxy.',
  ),
);
const DECK = wood(planks(0.24, 2.4).replaceAll('uv.', 'vW.zxy.'));
const TIMBER = wood(
  `vec3 a=abs(vWN);vec2 g=a.x>.6?vP.zy:(a.y>.6?vP.xz:vP.xy);col=oak(g*vec2(1.,.8),2.+floor(vW.z*1.1))*.82;H=fb(vec3(g.x*3.,g.y*30.,1.))*.005;rough=.74;`,
);
const CRATE = wood(
  `vec3 a=abs(vWN);vec2 g=a.y>.6?vP.xz:(a.x>.6?vP.zy:vP.xy);float r=floor(g.y/.11);float f=fract(g.y/.11);col=oak(g,r+3.)*1.15;float j=smoothstep(.0,.07,min(f,1.-f));col*=mix(.2,1.,j);H=j*.004+fb(vec3(g.x*4.,g.y*60.,r))*.003;rough=.75;`,
);
const STAVES = wood(
  `float a=atan(vP.z,vP.x)/6.2832*22.;float s=floor(a),f=fract(a);col=oak(vec2(vP.y*1.2,f*.11),s+1.)*1.35;float j=smoothstep(.0,.07,min(f,1.-f));col*=mix(.2,1.,j);if(abs(vP.y)>.405){float b=floor(vP.x/.09);col=oak(vec2(vP.z,vP.x),b+30.);}H=j*.004+fb(vec3(vP.y*3.,a*2.,1.))*.003;rough=.58;`,
);
const IRON = surface(
  `float r=fb(vW*18.);col=mix(vec3(.030,.030,.034),vec3(.115,.050,.022),smoothstep(.45,.68,r));rough=mix(.42,.9,smoothstep(.45,.68,r));H=fb(vW*60.)*.002;`,
  { metalness: 0.55 },
);
const BRASS = surface(
  `float r=fb(vW*16.);col=mix(vec3(.55,.36,.13),vec3(.10,.16,.12),smoothstep(.48,.70,r));rough=mix(.28,.75,smoothstep(.48,.70,r));H=fb(vW*50.)*.001;`,
  { metalness: 0.8 },
);
const ROPE = surface(`float a=atan(vWN.y,vWN.x);col=vec3(.30,.22,.125)*(.55+.6*vn(vP*190.));H=vn(vP*130.)*.003;rough=.95;`);
const COIN = surface(`col=mix(vec3(.80,.50,.14),vec3(.34,.19,.05),fb(vP*90.));rough=.28;`, { metalness: 0.9 });
const CHEST = wood(
  `vec3 a=abs(vWN);vec2 g=a.x>.6?vP.zy:vP.xy;float r=floor(g.y/.085);float f=fract(g.y/.085);col=oak(g,r+12.)*vec3(1.1,.80,.66);col*=mix(.25,1.,smoothstep(.0,.07,min(f,1.-f)));H=fb(vec3(g.x*4.,g.y*60.,r))*.003;rough=.5;`,
);

/** How far the hull stands out at a height: round in the bilge, upright at the deck. */
const bulge = (y) => 2.5 + 0.62 * Math.sin(Math.min(1, Math.max(0, y) / 1.9) * Math.PI * 0.5);
const HATCH = { x0: -1.55, x1: -0.15, z0: -2.45, z1: -1.05, y: 2.56 };

export function hold(skullShape) {
  const group = new THREE.Group();
  const add = (shape, paint, cast = true, parent = group) => {
    const mesh = new THREE.Mesh(shape, paint);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

  add(new THREE.PlaneGeometry(8, 11).rotateX(-Math.PI / 2).translate(0, 0, 1), FLOOR, false);
  for (const side of [-1, 1]) {
    const skin = new THREE.PlaneGeometry(11, 3, 1, 24);
    const p = skin.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const along = p.getX(i);
      const y = p.getY(i) + 1.4;
      p.setXYZ(i, side * bulge(y), y, 1 - side * along);
    }
    skin.computeVertexNormals();
    skin.scale(1, 1, 1);
    add(skin, HULL, false).material.side = THREE.DoubleSide;
    // the ship's ribs
    const ribs = [];
    for (let z = -3.55; z < 5; z += 0.92) {
      const outline = new THREE.Shape();
      const steps = 16;
      for (let i = 0; i <= steps; i++) outline.lineTo(bulge((i / steps) * 2.6) + 0.02, (i / steps) * 2.6);
      for (let i = steps; i >= 0; i--) outline.lineTo(bulge((i / steps) * 2.6) - 0.17 - 0.05 * Math.cos((i / steps) * 6), (i / steps) * 2.6);
      const rib = new THREE.ExtrudeGeometry(outline, { depth: 0.17, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 });
      if (side < 0) rib.rotateY(Math.PI).translate(0, 0, 0.17);
      ribs.push(rib.translate(0, 0, z));
    }
    add(mergeGeometries(ribs), TIMBER);
  }

  // the bulkhead, its porthole, and the door with the cipher
  const PORT = { x: 1.18, y: 1.55, r: 0.4 };
  const wall = new THREE.Shape(
    [
      [-3.4, -0.1],
      [3.4, -0.1],
      [3.4, 2.8],
      [-3.4, 2.8],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  );
  const hole = new THREE.Path();
  hole.absarc(PORT.x, PORT.y, PORT.r, 0, Math.PI * 2);
  wall.holes.push(hole);
  add(new THREE.ExtrudeGeometry(wall, { depth: 0.22, bevelEnabled: false, curveSegments: 40 }).translate(0, 0, -4.22), BULKHEAD);
  add(new THREE.TorusGeometry(PORT.r + 0.045, 0.062, 14, 48).translate(PORT.x, PORT.y, -3.98), BRASS);
  const bolts = [];
  for (let k = 0; k < 10; k++)
    bolts.push(
      new THREE.SphereGeometry(0.019, 10, 8).translate(
        PORT.x + Math.cos(k * 0.628) * (PORT.r + 0.046),
        PORT.y + Math.sin(k * 0.628) * (PORT.r + 0.046),
        -3.918,
      ),
    );
  bolts.push(box(0.03, 0.8, 0.03, PORT.x, PORT.y, -4.06), box(0.8, 0.03, 0.03, PORT.x, PORT.y, -4.06));
  add(mergeGeometries(bolts.map((b) => b.toNonIndexed())), BRASS);
  const sea = seaOutside();
  sea.position.set(PORT.x, PORT.y, -4.3);
  group.add(sea);
  const door = new THREE.Group();
  door.position.set(-1.9, 0, -3.97);
  group.add(door);
  const leaf = new THREE.Shape();
  leaf.moveTo(-0.46, 0);
  leaf.lineTo(-0.46, 1.5);
  leaf.absarc(0, 1.5, 0.46, Math.PI, 0, true);
  leaf.lineTo(0.46, 0);
  add(new THREE.ExtrudeGeometry(leaf, { depth: 0.05, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01 }), CHEST, true, door);
  const iron = [
    box(0.86, 0.07, 0.02, 0, 0.42, 0.07),
    box(0.86, 0.07, 0.02, 0, 1.35, 0.07),
    box(0.16, 0.22, 0.03, 0.27, 0.92, 0.075),
    new THREE.TorusGeometry(0.055, 0.011, 8, 20).translate(0.27, 0.83, 0.1),
  ];
  add(mergeGeometries(iron.map((g) => g.toNonIndexed())), IRON, true, door);

  // beams, deck and the barred hatch
  const beams = [];
  for (let z = -3.55; z < 5; z += 0.92) {
    const cut = z > HATCH.z0 && z < HATCH.z1;
    if (cut) beams.push(box(1.9, 0.22, 0.2, -2.45, 2.44, z + 0.085), box(3.4, 0.22, 0.2, 1.55, 2.44, z + 0.085));
    else beams.push(box(6.4, 0.22, 0.2, 0, 2.44, z + 0.085));
  }
  const { x0, x1, z0, z1, y } = HATCH;
  beams.push(
    box(0.14, 0.3, z1 - z0 + 0.28, x0 - 0.07, 2.5, (z0 + z1) / 2),
    box(0.14, 0.3, z1 - z0 + 0.28, x1 + 0.07, 2.5, (z0 + z1) / 2),
    box(x1 - x0, 0.3, 0.14, (x0 + x1) / 2, 2.5, z0 - 0.07),
    box(x1 - x0, 0.3, 0.14, (x0 + x1) / 2, 2.5, z1 + 0.07),
  );
  for (const [x, z] of [
    [1.75, -1.75],
    [1.75, 1.05],
  ])
    beams.push(new THREE.CylinderGeometry(0.115, 0.125, 2.4, 14).translate(x, 1.2, z).toNonIndexed());
  add(mergeGeometries(beams.map((b) => (b.index ? b.toNonIndexed() : b))), TIMBER);
  const deck = new THREE.Shape(
    [
      [-3.4, -6.5],
      [3.4, -6.5],
      [3.4, 4.6],
      [-3.4, 4.6],
    ].map(([a, b]) => new THREE.Vector2(a, b)),
  );
  deck.holes.push(
    new THREE.Path(
      [
        [x0, -z1],
        [x1, -z1],
        [x1, -z0],
        [x0, -z0],
      ].map(([a, b]) => new THREE.Vector2(a, b)),
    ),
  );
  add(new THREE.ExtrudeGeometry(deck, { depth: 0.08, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0), DECK);
  const bars = [];
  for (let k = 1; k < 7; k++)
    bars.push(
      box(0.055, 0.05, z1 - z0, x0 + ((x1 - x0) * k) / 7, y + 0.04, (z0 + z1) / 2),
      box(x1 - x0, 0.05, 0.055, (x0 + x1) / 2, y + 0.06, z0 + ((z1 - z0) * k) / 7),
    );
  const grating = add(mergeGeometries(bars), TIMBER);

  // stores: barrels, crates, rope, the chest
  const profile = [];
  for (let i = 0; i <= 18; i++) profile.push(new THREE.Vector2(0.225 + 0.068 * Math.cos(((i / 18) * 2 - 1) * 1.25), (i / 18 - 0.5) * 0.86));
  const cask = new THREE.LatheGeometry(
    [new THREE.Vector2(0, -0.415), new THREE.Vector2(0.225, -0.415), ...profile, new THREE.Vector2(0.225, 0.415), new THREE.Vector2(0, 0.415)],
    44,
  );
  const hoops = mergeGeometries(
    [-0.39, -0.2, 0.2, 0.39].map((h) =>
      new THREE.CylinderGeometry(
        0.232 + 0.068 * Math.cos((h / 0.43) * 1.25),
        0.232 + 0.068 * Math.cos(((h - 0.045) / 0.43) * 1.25),
        0.045,
        44,
        1,
        true,
      ).translate(0, h - 0.0, 0),
    ),
  );
  const barrel = () => {
    const b = new THREE.Group();
    add(cask, STAVES, true, b);
    add(hoops, IRON, true, b).material.side = THREE.DoubleSide;
    group.add(b);
    return b;
  };
  const stores = [
    [2.25, 0.43, -3.3, 0],
    [1.72, 0.43, -3.45, 1],
    [2.2, 1.29, -3.35, 2],
    [-2.3, 0.43, -2.6, 3],
    [2.35, 0.43, 0.25, 1],
    [-2.35, 0.43, 1.35, 2],
  ].map(([x, h, z, r]) => {
    const b = barrel();
    b.userData.home = [x, h, z, r];
    return b;
  });
  const raft = barrel(); // the one he will cling to
  const crates = [
    [2.3, 0.3, -0.75, 0.6, 0.2],
    [2.38, 0.85, -0.8, 0.5, -0.25],
    [-2.35, 0.27, 0.35, 0.54, 0.4],
  ].map(([x, h, z, s, r]) => {
    const c = new THREE.Group();
    add(new THREE.BoxGeometry(s, s, s), CRATE, true, c);
    const e = s / 2;
    const slats = [];
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        slats.push(
          box(0.05, s + 0.02, 0.05, a * (e - 0.02), 0, b * (e - 0.02)),
          box(s + 0.02, 0.05, 0.05, 0, a * (e - 0.02), b * (e - 0.02)),
          box(0.05, 0.05, s + 0.02, a * (e - 0.02), b * (e - 0.02), 0),
        );
    add(mergeGeometries(slats), TIMBER, true, c);
    group.add(c);
    c.userData.home = [x, h, z, r];
    return c;
  });
  const coil = [];
  for (let k = 0; k < 5; k++)
    coil.push(new THREE.TorusGeometry(0.24 - 0.012 * (k % 2), 0.026, 8, 40).rotateX(Math.PI / 2).translate(0, 0.03 + k * 0.045, 0));
  const ropes = [mergeGeometries(coil).translate(-1.25, 0, 0.9)];
  for (const [x, z, sag] of [
    [-2.4, -3.3, 0.5],
    [0.4, -3.2, 0.35],
    [1.9, 0.6, 0.6],
  ])
    ropes.push(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          at(x, 2.4, z),
          at(x + 0.25, 2.35 - sag, z + 0.05),
          at(x + 0.6, 2.38 - sag * 0.8, z + 0.02),
          at(x + 0.85, 2.4, z),
        ]),
        40,
        0.016,
        8,
      ),
    );
  add(mergeGeometries(ropes), ROPE);

  const chest = new THREE.Group();
  group.add(chest);
  add(new THREE.BoxGeometry(0.78, 0.36, 0.46).translate(0, 0.18, 0), CHEST, true, chest);
  const half = new THREE.CylinderGeometry(0.23, 0.23, 0.78, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2);
  const lid = new THREE.Group();
  lid.position.set(0, 0.36, -0.23);
  lid.rotation.x = -1.25;
  chest.add(lid);
  add(half.translate(0, 0, 0.23), CHEST, true, lid).material.side = THREE.DoubleSide;
  const bands = [-0.33, 0, 0.33].map((x) => box(0.05, 0.38, 0.48, x, 0.18, 0));
  add(mergeGeometries(bands), BRASS, true, chest);
  add(
    mergeGeometries(
      [-0.33, 0.33].map((x) =>
        new THREE.CylinderGeometry(0.238, 0.238, 0.05, 24, 1, true, 0, Math.PI)
          .rotateZ(Math.PI / 2)
          .rotateX(-Math.PI / 2)
          .translate(x, 0, 0.23),
      ),
    ),
    BRASS,
    true,
    lid,
  ).material.side = THREE.DoubleSide;
  const disc = new THREE.CylinderGeometry(0.021, 0.021, 0.0045, 16);
  const heap = new THREE.InstancedMesh(disc, COIN, 420);
  const rand = seeded(7);
  const turn = new THREE.Euler();
  const pose = new THREE.Matrix4();
  for (let i = 0; i < 420; i++) {
    const spill = i > 330;
    const x = spill ? (rand() - 0.5) * 1.5 : (rand() - 0.5) * 0.7;
    const z = spill ? 0.26 + rand() ** 2 * 0.7 : (rand() - 0.5) * 0.38;
    const y = spill ? 0.004 : 0.33 + 0.11 * Math.exp(-(x * x * 7 + z * z * 22)) * (0.4 + rand() * 0.7);
    turn.set(spill ? 0 : (rand() - 0.5) * 1.5, rand() * 6, spill ? 0 : (rand() - 0.5) * 1.5);
    heap.setMatrixAt(i, pose.makeRotationFromEuler(turn).setPosition(x, y, z));
  }
  heap.castShadow = heap.receiveShadow = true;
  chest.add(heap);

  const lanterns = [
    [1.2, 2.33, -0.1, 0.34],
    [-2.0, 2.33, -0.85, 0.28],
  ].map(([x, h, z, drop]) => {
    const l = lantern(drop);
    l.position.set(x, h, z);
    group.add(l);
    return l;
  });
  const carried = lantern(0.06);
  group.add(carried);

  // things adrift: coins and bubbles under water, jets from the sprung seams
  const sinking = new THREE.InstancedMesh(disc, COIN, 46);
  sinking.frustumCulled = false;
  const drift = Array.from({ length: 46 }, () => [(rand() - 0.5) * 1.7, rand() * 2.1, -1.3 + rand() * 1.5, rand() * 6, 0.1 + rand() * 0.14]);
  group.add(sinking);
  const jets = [
    [-2.98, 1.42, -1.55, 1.9, 0.055],
    [-2.94, 1.12, -0.95, 1.5, 0.04],
    [-2.98, 1.62, -0.35, 1.1, 0.024],
    [-2.9, 0.92, -2.05, 1.05, 0.03],
  ].map((j) => jet(...j));
  const springs = new THREE.Group().add(...jets);
  group.add(springs);
  void skullShape;

  return {
    group,
    stores,
    crates,
    raft,
    chest,
    lanterns,
    carried,
    sea,
    grating,
    springs,
    sinking,
    fall(t) {
      drift.forEach(([x, h, z, spin, pace], i) => {
        const y = ((((h - t * pace) % 2.1) + 2.1) % 2.1) + 0.02;
        turn.set(t * 1.3 + spin, spin + t * 0.4, t * 0.9 + spin * 2);
        sinking.setMatrixAt(i, pose.makeRotationFromEuler(turn).setPosition(x + Math.sin(t * 0.8 + spin) * 0.06, y, z));
      });
      sinking.instanceMatrix.needsUpdate = true;
    },
  };
}

function seeded(s) {
  let r = s * 7919;
  return () => (r = (r * 16807) % 2147483647) / 2147483647;
}

/** A ship's lantern on a hook: iron cage, smoked glass, a flame. Its origin is where it hangs from. */
function lantern(drop) {
  const l = new THREE.Group();
  const swing = new THREE.Group();
  l.add(swing);
  const y = -drop;
  const parts = [
    new THREE.TorusGeometry(0.045, 0.006, 8, 24).translate(0, y + 0.02, 0),
    new THREE.CylinderGeometry(0.018, 0.075, 0.055, 16).translate(0, y - 0.055, 0),
    new THREE.CylinderGeometry(0.078, 0.078, 0.012, 16).translate(0, y - 0.088, 0),
    new THREE.CylinderGeometry(0.072, 0.082, 0.03, 16).translate(0, y - 0.315, 0),
    new THREE.TorusGeometry(0.066, 0.004, 6, 24).rotateX(Math.PI / 2).translate(0, y - 0.195, 0),
  ];
  for (let k = 0; k < 6; k++)
    parts.push(new THREE.CylinderGeometry(0.0042, 0.0042, 0.21, 6).translate(Math.cos(k * 1.047) * 0.066, y - 0.195, Math.sin(k * 1.047) * 0.066));
  if (drop > 0.1) parts.push(new THREE.CylinderGeometry(0.0045, 0.0045, drop - 0.06, 6).translate(0, -(drop - 0.06) / 2, 0));
  const cage = new THREE.Mesh(mergeGeometries(parts), IRON);
  swing.add(cage);
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.058, 0.058, 0.2, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.3, 0.55, 0.16),
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  glass.position.y = y - 0.195;
  swing.add(glass);
  const wax = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.024, 0.07, 12),
    new THREE.MeshStandardMaterial({ color: 0xcdb98c, emissive: 0x6b3a10, emissiveIntensity: 0.6 }),
  );
  wax.position.y = y - 0.265;
  swing.add(wax);
  const fire = flame();
  fire.position.y = y - 0.23;
  swing.add(fire);
  const light = new THREE.PointLight(0xffa35a, 5, 8, 2);
  light.position.y = y - 0.19;
  swing.add(light);
  Object.assign(l.userData, { swing, light, glass, fire });
  return l;
}

/** What the porthole shows: a green sea against the glass, and the moon through it. */
function seaOutside() {
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: time, uFull: { value: 0 }, uDay: { value: 0 } },
    vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v;uniform float uT,uFull,uDay;${NOISE}
    void main(){float wave=-.10+uFull*1.6+.10*sin(v.x*3.+uT*.9)+.06*sin(v.x*7.-uT*1.3)+.05*fb(vec3(v.x*4.,uT*.4,1.));float d=wave-v.y;
      vec3 sky=mix(vec3(.10,.17,.26),vec3(.02,.035,.07),smoothstep(-.2,1.,v.y));float cl=fb(vec3(v*2.+vec2(uT*.02,0.),3.));sky+=vec3(.16,.20,.25)*smoothstep(.4,.8,cl);float mo=length(v-vec2(.34,.48));sky+=vec3(1.5,1.5,1.3)*smoothstep(.16,.145,mo)+vec3(.25,.30,.36)*exp(-mo*4.);
      sky=mix(sky,mix(vec3(1.9,1.25,.70),vec3(.55,.85,1.25),smoothstep(-.3,.9,v.y)),uDay);
      vec3 sea=mix(vec3(.05,.34,.30),vec3(.004,.05,.06),smoothstep(0.,1.1,d));float ca=pow(1.-abs(vn(vec3(v*4.,uT*.5))-vn(vec3(v*6.+3.,uT*.6)))*1.4,6.);sea+=vec3(.10,.32,.26)*max(0.,ca)*exp(-d*1.6);sea+=uDay*vec3(.05,.35,.40)*exp(-d);
      vec3 c=mix(sky,sea,smoothstep(-.01,.02,d));c+=vec3(.5,.6,.55)*smoothstep(.035,.0,abs(d));c*=1.-.45*smoothstep(.6,1.,length(v));gl_FragColor=vec4(c,1.);}`,
  });
  return new THREE.Mesh(new THREE.CircleGeometry(0.46, 40), m);
}

/** A seam lets go: a bright arc of water and its spray. */
function jet(x, y, z, reach, r) {
  const g = new THREE.Group();
  const points = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    points.push(at(x + reach * t, y + 0.16 * t - (y + 0.16) * t * t, z + 0.18 * t));
  }
  const curve = new THREE.CatmullRomCurve3(points);
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uT: time, uR: { value: r }, uS: { value: z * 9 } },
    vertexShader: `varying vec2 v;varying vec3 n,e;uniform float uR,uT,uS;${NOISE}void main(){v=uv;vec3 p=position+normal*uR*(-.75+uv.x*1.9+(.25+uv.x)*1.3*vn(vec3(uv.x*7.-uT*6.,sin(uv.y*6.283)*2.,cos(uv.y*6.283)*2.+uS)));vec4 m=modelViewMatrix*vec4(p,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying vec2 v;varying vec3 n,e;uniform float uT,uS;${NOISE}void main(){float an=v.y*6.283;float s=fb(vec3(v.x*3.2-uT*3.,sin(an)*5.+uS,cos(an)*5.));float rim=1.-abs(dot(normalize(n),normalize(e)));float a=smoothstep(.34,.66,s)*(1.-.55*v.x)*smoothstep(1.,.45,rim);vec3 c=mix(vec3(.07,.16,.17),vec3(.62,.72,.70),smoothstep(.45,.78,s));gl_FragColor=vec4(c,a*.72);}`,
  });
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 50, r, 12), m));
  const n = 620;
  const seed = new Float32Array(n * 3).map(() => Math.random());
  const spray = new THREE.BufferGeometry();
  spray.setAttribute('position', new THREE.BufferAttribute(seed, 3));
  const drops = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uT: time, uFrom: { value: at(x, y, z) }, uReach: { value: reach }, uLevel: flood.level },
    vertexShader: `uniform float uT,uReach,uLevel;uniform vec3 uFrom;varying float a;void main(){vec3 s=position;float t=fract(s.x+uT*(.9+.5*s.y));bool land=s.z>.5;vec3 p;if(land){float q=t;p=uFrom+vec3(uReach*(.86+.1*s.y),0.,.18);p.y=max(uLevel,0.);p+=vec3((s.y-.3)*.9*q,.55*q*(1.2-q*1.5)*(.4+s.y),(fract(s.z*17.)-.5)*.9*q);}else{float k=t;p=uFrom+vec3(uReach*k,.16*k-(uFrom.y+.16)*k*k,.18*k)+vec3(0.,(s.z-.25)*.5*k,(fract(s.y*13.)-.5)*.5*k);}a=(1.-t)*.8;vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=(4.+9.*fract(s.y*31.))/max(.5,-m.z);gl_Position=projectionMatrix*m;}`,
    fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.55,.75,.8)*a*smoothstep(.5,.1,d),1.);}',
  });
  const cloud = new THREE.Points(spray, drops);
  cloud.frustumCulled = false;
  g.add(cloud);
  return g;
}

/** The flood's face: it mirrors the hold, lets you see down into it, and rings spread from what stands in it. */
export class Sea {
  constructor(world) {
    this.mirror = new THREE.PerspectiveCamera();
    this.target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    this.matrix = new THREE.Matrix4();
    this.paint = new THREE.ShaderMaterial({
      transparent: true,
      premultipliedAlpha: true,
      side: THREE.DoubleSide,
      uniforms: {
        uT: time,
        tMirror: { value: this.target.texture },
        uMirror: { value: this.matrix },
        uRings: { value: [0, 0, 0, 0].map(() => new THREE.Vector3(0, 0, 0)) },
        uRough: { value: 1 },
        uLight: { value: new THREE.Color(0.5, 0.75, 0.7) },
        uDeep: flood.deep,
      },
      vertexShader:
        'uniform mat4 uMirror;varying vec4 m;varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;m=uMirror*vec4(w,1.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      fragmentShader: `uniform sampler2D tMirror;uniform float uT,uRough;uniform vec3 uRings[4],uLight,uDeep;varying vec4 m;varying vec3 w;${NOISE}
      float swell(vec2 p){float h=fb(vec3(p*1.5+vec2(uT*.16,uT*.07),uT*.22))*1.1+fb(vec3(p*4.3-vec2(uT*.22,0.),uT*.4))*.30;for(int i=0;i<4;i++){float d=length(p-uRings[i].xy);h+=uRings[i].z*.16*sin(d*26.-uT*5.)*exp(-d*2.6)*smoothstep(.0,.25,d);}return h;}
      void main(){vec2 p=w.xz;float e=.012;float h=swell(p);vec3 n=normalize(vec3((h-swell(p+vec2(e,0.)))*uRough*.085/e,1.,(h-swell(p+vec2(0.,e)))*uRough*.085/e));vec3 v=normalize(cameraPosition-w);
        if(cameraPosition.y<w.y){float f=pow(1.-abs(dot(v,n)),2.);float glint=pow(1.-abs(vn(vec3(p*3.,uT*.6))-vn(vec3(p*4.6+3.,uT*.7)))*1.4,5.);vec3 c=uLight*(.10+1.1*max(0.,glint)*(1.-f));gl_FragColor=vec4(mix(c,uDeep,f*.7)*.9,.9);return;}
        float f=.035+.965*pow(1.-clamp(dot(v,n),0.,1.),4.);vec2 s=m.xy/m.w+n.xz*.075;vec3 r=min(texture2D(tMirror,clamp(s,.002,.998)).rgb,vec3(9.));
        float foam=0.;for(int i=0;i<4;i++){float d=length(p-uRings[i].xy);foam+=uRings[i].z*smoothstep(.13,.0,abs(d-.24-.10*fb(vec3(p*6.,uT*.5))))*smoothstep(.42,.70,fb(vec3(p*17.,uT*.8)));}
        foam=clamp(foam*.3,0.,.35);gl_FragColor=vec4(r*f*1.1+uLight*foam*.30,clamp(f*.92+foam*.5,0.,1.));}`,
    });
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 10).rotateX(-Math.PI / 2).translate(0, 0, 0.9), this.paint);
    this.face.renderOrder = 2;
    world.add(this.face);
    this.world = world;
  }

  set level(y) {
    this.face.position.y = y;
    this.face.visible = y > 0;
    flood.level.value = y;
  }

  /** Draws the hold upside down from under the surface, for the reflection. */
  reflect(stage) {
    const { renderer, camera, picture } = stage;
    const y = this.face.position.y;
    if (!this.face.visible || camera.position.y <= y) return;
    const w = picture.width >> 1;
    const h = picture.height >> 1;
    if (this.target.width !== w || this.target.height !== h) this.target.setSize(w, h);
    camera.updateMatrixWorld();
    // The eye and its axes, mirrored in the surface; the x axis turned round so that it stays a true camera.
    const m = this.mirror;
    const axes = [0, 1, 2].map((k) => {
      const a = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, k);
      return a.set(a.x, -a.y, a.z).multiplyScalar(k === 0 ? -1 : 1);
    });
    m.matrixAutoUpdate = false;
    m.matrix.makeBasis(...axes).setPosition(camera.position.x, 2 * y - camera.position.y, camera.position.z);
    m.updateMatrixWorld(true);
    m.projectionMatrix.copy(camera.projectionMatrix);
    m.projectionMatrix.elements[8] *= -1;
    this.matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    // Cut away what is under the water (an oblique near plane, after Lengyel).
    const plane = new THREE.Plane()
      .setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, y - 0.01, 0))
      .applyMatrix4(m.matrixWorldInverse);
    const clip = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = m.projectionMatrix.elements;
    const q = new THREE.Vector4((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    clip.multiplyScalar(2 / clip.dot(q));
    e[2] = clip.x;
    e[6] = clip.y;
    e[10] = clip.z + 1;
    e[14] = clip.w;
    this.face.visible = false;
    const level = flood.level.value;
    flood.level.value = -99;
    renderer.setRenderTarget(this.target);
    m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
    renderer.render(this.world, m);
    flood.level.value = level;
    this.face.visible = true;
  }
}
