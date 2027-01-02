// The Alchemist's Laboratory: glazed brick, a tall window, a bench of glass, and a coil that wants to sing.
import * as THREE from '../../vendor/three/three.mjs';
import { NOISE, surface, time } from './paint.mjs';

const { mergeGeometries } = THREE;
const plain = (g) => (g.index ? g.toNonIndexed() : g);
const merged = (list) => mergeGeometries(list.map(plain));
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const rod = (r, h, x = 0, y = 0, z = 0, n = 12) => new THREE.CylinderGeometry(r, r, h, n).translate(x, y, z);
const lathe = (points, n = 40) =>
  new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    n,
  );

const BRICK = surface(
  `vec3 b=blocks(uv,vec2(.30,.115));float j=smoothstep(.0,.008,b.x);float g=fb(vW*3.);vec3 glaze=mix(vec3(.018,.060,.046),vec3(.040,.110,.078),b.y*.7+g*.4);glaze=mix(glaze,vec3(.095,.070,.035),step(.93,b.z));col=mix(vec3(.050,.052,.044),glaze,j);col*=.72+.45*fb(vW*13.);float drip=smoothstep(.56,.8,vn(vec3(uv.x*6.,uv.y*.6,2.)));col*=1.-.35*drip;H=j*.008+fb(vW*22.)*.0022+b.z*.003;rough=mix(.9,.26+.25*g,j);`,
);
const PANEL = surface(
  `float m=mod(uv.x+.4,.8)-.4;vec2 q=abs(vec2(m,uv.y-.50))-vec2(.29,.34);float e=max(q.x,q.y);float bevel=smoothstep(.0,.022,abs(e));col=mix(vec3(.020,.032,.026),vec3(.046,.066,.050),fb(vec3(uv.x*2.,uv.y*22.,1.)));col*=mix(.45,1.,bevel);col*=.75+.4*fb(vW*11.);H=smoothstep(.0,.03,e)*.012+fb(vec3(uv.x*3.,uv.y*30.,1.))*.0012;rough=.42;`,
);
const TILE = surface(
  `vec2 p=mat2(.7071,-.7071,.7071,.7071)*vW.xz/.42;vec2 c=floor(p),f=fract(p);float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float j=smoothstep(.0,.018,e);float k=mod(c.x+c.y,2.);float id=h31(vec3(c,1.));col=mix(vec3(.014,.020,.019),vec3(.125,.120,.096),k)*(.75+.45*id);float v=smoothstep(.03,.0,abs(fb(vW*3.+id*9.)-.5));col=mix(col,col*.55+.03,v*.6);col*=mix(.25,1.,j);float worn=fb(vW*2.3);col*=.75+.4*fb(vW*14.);H=j*.003+fb(vW*9.)*.0025;rough=mix(.7,.16+.30*worn,j);`,
);
const PLASTER = surface('col=vec3(.10,.105,.085)*(.65+.6*fb(vW*2.));H=fb(vW*12.)*.004;rough=.95;');
const WOOD = surface(
  `vec3 a=abs(vWN);vec2 g=a.y>.6?vP.xz:(a.x>.6?vP.zy:vP.xy);float n=fb(vec3(g.x*1.4,g.y*16.,2.));float r=sin(g.y*80.+n*15.)*.5+.5;col=mix(vec3(.048,.022,.012),vec3(.150,.074,.036),n)*(.75+.4*r);float burn=smoothstep(.62,.70,vn(vec3(vW.xz*5.,3.)))*step(.6,a.y);col=mix(col,vec3(.015,.012,.010),burn*.6);H=n*.0025;rough=.36+.2*n;`,
);
const BRASS = surface(
  'float r=fb(vW*16.);col=mix(vec3(.60,.39,.14),vec3(.16,.13,.08),smoothstep(.50,.74,r));rough=mix(.24,.65,smoothstep(.48,.70,r));H=fb(vW*50.)*.0008;',
  { metalness: 0.85 },
);
const COPPER = surface(
  'float w=sin(vP.y*900.);float r=fb(vW*12.);col=mix(vec3(.62,.27,.13),vec3(.20,.09,.05),smoothstep(.5,.75,r));col*=.72+.28*w;H=w*.0016;rough=.30;',
  { metalness: 0.85 },
);
const STEEL = surface('float r=fb(vW*9.);col=vec3(.42,.45,.46)*(.7+.4*r);rough=.20+.25*r;H=fb(vW*40.)*.0006;', { metalness: 0.9 });
const IRON = surface(
  'float r=fb(vW*18.);col=mix(vec3(.028,.032,.032),vec3(.085,.048,.026),smoothstep(.52,.72,r));rough=mix(.42,.9,smoothstep(.5,.7,r));H=fb(vW*60.)*.0015;',
  { metalness: 0.55 },
);
const CORK = surface('col=vec3(.30,.18,.09)*(.6+.6*vn(vP*160.));H=vn(vP*120.)*.0016;rough=.9;');
const SPINES = surface(
  'float b=floor(vW.x/.043);float h=h31(vec3(b,2.,1.));col=mix(mix(vec3(.16,.035,.026),vec3(.035,.085,.060),step(.35,h)),mix(vec3(.12,.075,.030),vec3(.045,.050,.090),step(.82,h)),step(.62,h))*(.6+.6*fb(vW*30.));float gd=step(abs(fract(vP.y*9.)-.5),.06);col=mix(col,vec3(.50,.34,.12),gd*.8);H=fb(vW*60.)*.0008;rough=.6;',
);

// What the night outside is doing; the glass in the room catches it.
const sky = { uDay: { value: 0 }, uFlash: { value: 0 } };

/** Thin glass: clear in the middle, bright at the rim, with a window and a lamp caught in it. */
const glassPaint = (tint = [0.55, 0.9, 0.75], body = 0.05) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    premultipliedAlpha: true,
    uniforms: { uTint: { value: new THREE.Vector3(...tint) }, uBody: { value: body }, uDay: sky.uDay },
    vertexShader:
      'varying vec3 n,e,w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(modelMatrix)*normal);e=cameraPosition-w;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec3 n,e,w;uniform vec3 uTint;uniform float uBody,uDay;void main(){vec3 N=normalize(n),E=normalize(e);if(dot(N,E)<0.)N=-N;float f=pow(1.-dot(N,E),2.6);vec3 R=reflect(-E,N);
      vec2 win=vec2(R.x*2.2+.15,R.y*1.5-.35);float pane=step(.07,abs(fract(win.x*1.5+.5)-.5)*1.)*step(.09,abs(fract(win.y*2.)-.5));float a=smoothstep(.55,.48,abs(win.x))*smoothstep(.72,.62,abs(win.y))*step(0.,-R.z)*pane;
      float lamp=pow(max(0.,dot(R,normalize(vec3(.35,.75,.55)))),90.)*5.+pow(max(0.,dot(R,normalize(vec3(-.7,.25,.45)))),40.)*.9;
      vec3 c=uTint*(f*.55)+a*mix(vec3(.35,.55,.60),vec3(1.5,1.25,.9),uDay)*.55+lamp*vec3(1.,.95,.75);gl_FragColor=vec4(c,clamp(f*.45+uBody+a*.15,0.,.9));}`,
  });

/** What is in the glass: it glows a little, darker at the edge, with bubbles going up. */
const brew = (color, boil = 1) => {
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: time, uC: { value: new THREE.Color(...color) }, uBoil: { value: boil } },
    vertexShader:
      'varying vec3 n,e,p;void main(){p=position;n=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);e=-m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader: `varying vec3 n,e,p;uniform float uT,uBoil;uniform vec3 uC;${NOISE}void main(){float d=abs(dot(normalize(n),normalize(e)));vec3 c=uC*(.14+.50*d*d);vec2 g=vec2(atan(p.x,p.z)*4.,p.y*55.-uT*2.4*uBoil);vec2 i=floor(g),f=fract(g)-.5;float h=h31(vec3(i,3.));float b=smoothstep(.24*h,.10*h,length(f-vec2(h-.5,0.)*.4))*step(.62,h)*uBoil;c+=uC*b*.9+b*.07;c*=.8+.5*fb(vec3(p.xz*30.,p.y*18.-uT*.3));gl_FragColor=vec4(c,1.);}`,
  });
  return m;
};

export function laboratory() {
  const group = new THREE.Group();
  const add = (shape, paint, { cast = true, to = group, receive = true } = {}) => {
    const mesh = new THREE.Mesh(shape, paint);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    to.add(mesh);
    return mesh;
  };
  const BACK = -3.6;

  add(new THREE.PlaneGeometry(9, 11).rotateX(-Math.PI / 2).translate(0, 0, 1.5), TILE, { cast: false });
  add(new THREE.PlaneGeometry(9, 11).rotateX(Math.PI / 2).translate(0, 3.5, 1.5), PLASTER, { cast: false });

  // the back wall and its arched window
  const W = { x: -0.15, half: 0.82, sill: 1.05, spring: 2.25 };
  const wall = new THREE.Shape(
    [
      [-4.2, 0],
      [4.2, 0],
      [4.2, 3.6],
      [-4.2, 3.6],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  );
  const arch = (r, grow = 0) => {
    const path = new THREE.Path();
    path.moveTo(W.x - W.half - grow, W.sill - grow);
    path.lineTo(W.x - W.half - grow, W.spring);
    path.absarc(W.x, W.spring, W.half + grow, Math.PI, 0, true);
    path.lineTo(W.x + W.half + grow, W.sill - grow);
    path.closePath();
    return path;
  };
  wall.holes.push(arch());
  add(new THREE.ExtrudeGeometry(wall, { depth: 0.3, bevelEnabled: false, curveSegments: 30 }).translate(0, 0, BACK - 0.3), BRICK);
  const frame = new THREE.Shape(arch(0, 0.09).getPoints(30));
  frame.holes.push(arch(0, -0.02));
  add(
    new THREE.ExtrudeGeometry(frame, {
      depth: 0.07,
      bevelEnabled: true,
      bevelSize: 0.012,
      bevelThickness: 0.012,
      bevelSegments: 2,
      curveSegments: 30,
    }).translate(0, 0, BACK - 0.02),
    PANEL,
  );
  const bars = [];
  for (const x of [-0.41, 0, 0.41]) bars.push(box(0.03, 2.1, 0.04, W.x + x, W.sill + 0.98, BACK - 0.16));
  for (let y = W.sill + 0.33; y < 3; y += 0.38) bars.push(box(1.64, 0.024, 0.035, W.x, y, BACK - 0.16));
  bars.push(new THREE.TorusGeometry(0.42, 0.014, 8, 40, Math.PI).translate(W.x, W.spring, BACK - 0.16));
  add(merged(bars), IRON);
  const night = outside();
  night.position.set(W.x, 2.1, BACK - 3);
  group.add(night);

  for (const side of [-1, 1]) {
    add(new THREE.PlaneGeometry(11, 3.6).rotateY((-side * Math.PI) / 2).translate(side * 3.5, 1.8, 1.5), BRICK, { cast: false });
    add(box(0.05, 0.98, 11, side * 3.47, 0.49, 1.5), PANEL);
    add(box(0.09, 0.05, 11, side * 3.45, 1.0, 1.5), WOOD);
  }
  add(merged([box(3.05, 0.98, 0.05, -2.52, 0.49, BACK + 0.02), box(8, 0.98, 0.05, 0, 0.49, BACK + 0.02)]), PANEL);
  add(box(8, 0.05, 0.09, 0, 1.0, BACK + 0.05), WOOD);

  // pipes along the wall, a valve, a cord with a ring
  const pipe = (points, r) =>
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        points.map((p) => new THREE.Vector3(...p)),
        false,
        'catmullrom',
        0.08,
      ),
      60,
      r,
      12,
    );
  add(
    merged([
      pipe(
        [
          [3.3, 0, -2.9],
          [3.3, 2.7, -2.9],
          [3.2, 2.95, -2.9],
          [1.3, 3.0, -3.4],
          [1.2, 3.5, -3.45],
        ],
        0.05,
      ),
      pipe(
        [
          [-3.3, 0, -0.9],
          [-3.3, 3.5, -0.9],
        ],
        0.07,
      ),
      pipe(
        [
          [3.3, 1.6, 1.5],
          [3.3, 1.6, -2.85],
        ],
        0.032,
      ),
    ]),
    BRASS,
  );
  const wheel = merged([
    new THREE.TorusGeometry(0.13, 0.016, 10, 36),
    box(0.25, 0.018, 0.018),
    box(0.018, 0.25, 0.018),
    new THREE.SphereGeometry(0.03, 12, 10),
  ]);
  add(
    wheel
      .clone()
      .rotateY(-Math.PI / 2)
      .translate(3.2, 1.6, -1.2),
    IRON,
  );
  const cord = new THREE.Group();
  add(rod(0.006, 1.75, 0, -0.875, 0, 6), CORK, { to: cord });
  add(new THREE.TorusGeometry(0.055, 0.009, 10, 30).translate(0, -1.8, 0), BRASS, { to: cord });
  cord.position.set(-0.68, 3.5, 0.28);
  group.add(cord);

  // the coil
  const coil = new THREE.Group();
  coil.position.set(-1.95, 0, -2.25);
  group.add(coil);
  add(box(0.98, 0.62, 0.72, 0, 0.37, 0), WOOD, { to: coil });
  add(merged([box(1.06, 0.05, 0.8, 0, 0.7, 0), box(1.06, 0.05, 0.8, 0, 0.06, 0)]), WOOD, { to: coil });
  const trim = [];
  for (const x of [-0.47, 0.47])
    for (const z of [-0.34, 0.34]) trim.push(box(0.05, 0.62, 0.05, x, 0.37, z), new THREE.SphereGeometry(0.035, 12, 10).translate(x, 0.02, z));
  trim.push(new THREE.TorusGeometry(0.11, 0.014, 10, 36).translate(-0.27, 0.41, 0.37));
  for (const x of [0.03, 0.17]) trim.push(new THREE.CylinderGeometry(0.034, 0.042, 0.05, 20).rotateX(Math.PI / 2).translate(x, 0.41, 0.385));
  trim.push(box(0.1, 0.12, 0.012, 0.35, 0.42, 0.365), new THREE.CylinderGeometry(0.01, 0.008, 0.13, 8).rotateX(0.9).translate(0.35, 0.45, 0.42));
  add(merged(trim), BRASS, { to: coil });
  const dial = gauge();
  dial.position.set(-0.27, 0.41, 0.372);
  coil.add(dial);
  const spiral = [];
  for (let i = 0; i <= 420; i++) {
    const a = (i / 420) * Math.PI * 2 * 7;
    const r = 0.17 + 0.3 * (i / 420);
    spiral.push(new THREE.Vector3(Math.cos(a) * r, 0.78 + 0.05 * (i / 420), Math.sin(a) * r * 0.82));
  }
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiral), 620, 0.0095, 8), BRASS, { to: coil });
  add(rod(0.105, 1.15, 0, 1.33, 0, 40), COPPER, { to: coil });
  add(merged([rod(0.125, 0.04, 0, 0.765, 0, 30), rod(0.125, 0.04, 0, 1.92, 0, 30), rod(0.03, 0.14, 0, 2.0, 0)]), WOOD, { to: coil });
  const toroid = add(
    merged([new THREE.TorusGeometry(0.265, 0.095, 24, 64).rotateX(Math.PI / 2).translate(0, 2.13, 0), rod(0.26, 0.02, 0, 2.13, 0, 40)]),
    STEEL,
    { to: coil },
  );
  for (const x of [-0.38, 0.38]) {
    const jar = new THREE.Group();
    jar.position.set(x, 0.725, 0.24);
    coil.add(jar);
    add(
      lathe([
        [0, 0],
        [0.065, 0],
        [0.065, 0.2],
        [0.05, 0.225],
        [0.05, 0.25],
      ]),
      glassPaint(),
      { to: jar, cast: false, receive: false },
    );
    add(rod(0.06, 0.12, 0, 0.07, 0, 24), STEEL, { to: jar });
    add(
      merged([rod(0.005, 0.2, 0, 0.27, 0, 8), new THREE.SphereGeometry(0.022, 16, 12).translate(0, 0.38, 0), rod(0.05, 0.02, 0, 0.25, 0, 20)]),
      BRASS,
      { to: jar },
    );
  }

  // the bench, with him behind it
  const bench = new THREE.Group();
  bench.position.set(0.75, 0, -1.0);
  group.add(bench);
  add(box(2.3, 0.055, 0.74, 0, 0.893, 0), WOOD, { to: bench });
  const legs = [box(2.1, 0.09, 0.03, 0, 0.81, 0.32), box(2.1, 0.09, 0.03, 0, 0.81, -0.32), box(2.1, 0.035, 0.6, 0, 0.24, 0)];
  for (const x of [-1.03, 1.03]) for (const z of [-0.31, 0.31]) legs.push(box(0.07, 0.87, 0.07, x, 0.435, z));
  add(merged(legs), WOOD, { to: bench });
  const set = glassware(bench, add);

  // shelves right of the window: jars that should not be opened, and books
  const shelf = new THREE.Group();
  shelf.position.set(2.1, 0, BACK + 0.17);
  group.add(shelf);
  const boards = [];
  for (const y of [1.3, 1.72, 2.14, 2.56]) boards.push(box(1.9, 0.03, 0.3, 0, y, 0));
  for (const x of [-0.95, 0.95]) boards.push(box(0.035, 1.5, 0.3, x, 1.87, 0));
  add(merged(boards), WOOD, { to: shelf });
  const rand = seeded(11);
  const COLORS = [
    [0.04, 0.5, 0.16],
    [0.5, 0.24, 0.03],
    [0.34, 0.05, 0.42],
    [0.03, 0.3, 0.42],
    [0.5, 0.05, 0.04],
    [0.3, 0.42, 0.04],
  ];
  for (const [row, y] of [1.315, 1.735, 2.155].entries()) {
    for (let x = -0.84; x < 0.88; x += 0.15 + rand() * 0.06) {
      if (row === 1 && x < -0.1) continue;
      const r = 0.042 + rand() * 0.02;
      const h = 0.13 + rand() * 0.13;
      const jar = new THREE.Group();
      jar.position.set(x, y, (rand() - 0.5) * 0.08);
      shelf.add(jar);
      const fill = h * (0.4 + rand() * 0.45);
      const shape =
        rand() > 0.5
          ? [
              [0, 0],
              [r, 0],
              [r, h],
              [r * 0.6, h + 0.025],
              [r * 0.6, h + 0.05],
            ]
          : [
              [0, 0],
              [r * 0.9, 0],
              [r * 1.15, h * 0.35],
              [r * 0.45, h * 0.85],
              [r * 0.4, h + 0.06],
            ];
      add(lathe(shape, 24), glassPaint(), { to: jar, cast: false, receive: false });
      const inner = shape.filter(([, at]) => at <= fill).map(([a, b]) => [Math.max(0, a - 0.004), b + 0.003]);
      const [tr] = inner.at(-1);
      add(
        lathe([...inner, [tr, fill], [0, fill]], 24),
        brew(
          COLORS[Math.floor(rand() * 6)].map((c) => c * 0.55),
          0,
        ),
        { to: jar, cast: false, receive: false },
      );
      add(rod(r * 0.45, 0.03, 0, h + 0.06, 0, 14), CORK, { to: jar });
    }
  }
  const books = [];
  for (let x = -0.9; x < -0.16; x += 0.043) books.push(box(0.04, 0.24 + rand() * 0.1, 0.2, x, 0, 0).translate(0, 1.735 + 0.15, 0));
  add(merged(books), SPINES, { to: shelf });

  add(new THREE.PlaneGeometry(1.15, 0.82), chart()).position.set(-2.55, 2.45, BACK + 0.02);

  // a green-shaded lamp over the bench
  const lamp = new THREE.Group();
  lamp.position.set(0.75, 2.34, -0.85);
  group.add(lamp);
  add(rod(0.008, 1.2, 0, 0.72, 0, 8), BRASS, { to: lamp });
  add(
    lathe(
      [
        [0.035, 0.15],
        [0.07, 0.12],
        [0.19, 0.03],
        [0.215, 0],
        [0.205, 0],
        [0.18, 0.025],
        [0.06, 0.11],
      ],
      48,
    ),
    new THREE.MeshPhysicalMaterial({
      color: 0x0b4a2c,
      emissive: 0x0c5a30,
      emissiveIntensity: 0.55,
      roughness: 0.15,
      clearcoat: 1,
      side: THREE.DoubleSide,
    }),
    { to: lamp, cast: false },
  );
  const bulb = add(new THREE.SphereGeometry(0.05, 20, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4, 2.4) }), {
    to: lamp,
    cast: false,
  });
  bulb.position.y = 0.035;

  const arcs = new Arcs(coil.position.clone().add(new THREE.Vector3(0, 2.13, 0)));
  group.add(arcs.group);

  return { group, sky, lamp, bulb, cord, toroid, arcs, dial, ...set };
}

/** Everything that stands on the bench. Places are given from the middle of the bench top. */
function glassware(bench, add) {
  const TOP = 0.921;
  const stand = (x, z) => {
    const g = new THREE.Group();
    g.position.set(x, TOP, z);
    bench.add(g);
    return g;
  };
  const vessel = (to, outline, fill, color, { boil = 1, tint } = {}) => {
    add(lathe(outline, 44), glassPaint(tint), { to, cast: false, receive: false });
    if (!fill) return null;
    const inner = outline.filter(([, y]) => y < fill).map(([r, y]) => [Math.max(0, r - 0.0045), y + 0.004]);
    const i = outline.findIndex(([, y]) => y >= fill);
    const [[r0, y0], [r1, y1]] = [outline[i - 1], outline[i]];
    const r = r0 + ((r1 - r0) * (fill - y0)) / (y1 - y0) - 0.0045;
    return add(lathe([...inner, [r, fill], [0, fill]], 44), brew(color, boil), { to, cast: false, receive: false });
  };
  const ball = (r, neck, tall, n = 12) => {
    const out = [[0, 0]];
    const open = Math.asin(neck / r);
    for (let k = 1; k <= n; k++) {
      const a = -Math.PI / 2 + ((Math.PI - open) * k) / n;
      out.push([Math.cos(a) * r, r + Math.sin(a) * r]);
    }
    out.push([neck, r * 2 + tall], [neck * 1.35, r * 2 + tall + 0.006]);
    return out;
  };
  const cone = (r, h, neck) => [
    [0, 0],
    [r, 0],
    [r * 1.02, 0.01],
    [neck, h * 0.78],
    [neck, h],
    [neck * 1.3, h + 0.006],
  ];

  // a retort stand with a round flask over a burner
  const still = stand(0.72, 0.02);
  add(
    merged([
      box(0.16, 0.018, 0.24, 0, 0.009, -0.04),
      rod(0.007, 0.62, 0, 0.32, -0.12, 10),
      box(0.012, 0.012, 0.13, 0, 0.36, -0.06),
      new THREE.TorusGeometry(0.03, 0.005, 8, 24).rotateX(Math.PI / 2).translate(0, 0.36, 0.01),
    ]),
    IRON,
    { to: still },
  );
  const flask = new THREE.Group();
  flask.position.set(0, 0.15, 0.01);
  still.add(flask);
  vessel(flask, ball(0.088, 0.021, 0.07), 0.095, [0.05, 0.85, 0.22]);
  add(merged([rod(0.016, 0.075, 0, 0.05, 0.01, 14), rod(0.045, 0.014, 0, 0.007, 0.01, 20)]), BRASS, { to: still });
  const flame = burner();
  flame.position.set(0, 0.088, 0.01);
  still.add(flame);
  const bend = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(
      [
        [0, 0.37, 0.01],
        [0.01, 0.45, 0.01],
        [0.08, 0.47, 0.01],
        [0.24, 0.36, 0.02],
        [0.3, 0.27, 0.02],
      ].map((p) => new THREE.Vector3(...p)),
    ),
    50,
    0.0085,
    10,
  );
  add(bend, glassPaint(), { to: still, cast: false, receive: false });
  const catcher = stand(1.02, 0.04);
  vessel(catcher, cone(0.062, 0.17, 0.019), 0.05, [0.85, 0.42, 0.04], { boil: 0 });

  // the one that cracks
  const culprit = stand(-0.5, 0.12);
  vessel(culprit, ball(0.115, 0.03, 0.09), 0.15, [0.12, 1.0, 0.18], { boil: 1.4 });
  add(new THREE.TorusGeometry(0.062, 0.014, 10, 30).rotateX(Math.PI / 2).translate(0, 0.012, 0), CORK, { to: culprit });
  const crack = new THREE.Group();
  const lines = [];
  const rand = seeded(5);
  for (let k = 0; k < 9; k++) {
    let a = 0.25;
    let y = 0.12;
    let dir = k * 0.7;
    for (let s = 0; s < 7; s++) {
      const on = (q, h) =>
        new THREE.Vector3(
          Math.sin(q) * Math.sqrt(Math.max(0, 0.0133 - (h - 0.115) ** 2)),
          h,
          Math.cos(q) * Math.sqrt(Math.max(0, 0.0133 - (h - 0.115) ** 2)),
        );
      const from = on(a, y);
      dir += (rand() - 0.5) * 1.1;
      a += Math.cos(dir) * 0.11;
      y += Math.sin(dir) * 0.011;
      lines.push(new THREE.TubeGeometry(new THREE.LineCurve3(from, on(a, y)), 1, 0.00085 * (1 - s / 9), 4));
    }
  }
  add(merged(lines), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 2.6, 1.7) }), { to: crack, cast: false, receive: false });
  const plume = gasPlume();
  plume.position.set(0.03, 0.12, 0.1);
  crack.add(plume);
  culprit.add(crack);

  // a rack of tubes, a tall cylinder, a small bottle, a mortar
  const rack = stand(0.2, 0.16);
  add(
    merged([
      box(0.3, 0.012, 0.07, 0, 0.006, 0),
      box(0.3, 0.012, 0.07, 0, 0.1, 0),
      box(0.012, 0.11, 0.07, -0.145, 0.055, 0),
      box(0.012, 0.11, 0.07, 0.145, 0.055, 0),
    ]),
    WOOD,
    { to: rack },
  );
  [
    [0.6, 0.04, 0.03],
    [0.05, 0.35, 0.75],
    [0.75, 0.55, 0.04],
    [0.45, 0.05, 0.6],
    [0.05, 0.7, 0.25],
  ].forEach((c, i) => {
    const tube = new THREE.Group();
    tube.position.set(-0.11 + i * 0.055, 0.015, 0);
    rack.add(tube);
    vessel(
      tube,
      [
        [0, 0],
        [0.008, 0.002],
        [0.0125, 0.012],
        [0.0125, 0.15],
        [0.0155, 0.153],
      ],
      0.05 + 0.04 * ((i * 7) % 3),
      c,
      { boil: 0 },
    );
  });
  vessel(
    stand(-0.86, -0.08),
    [
      [0, 0],
      [0.055, 0],
      [0.055, 0.012],
      [0.026, 0.02],
      [0.026, 0.33],
      [0.032, 0.336],
    ],
    0.2,
    [0.05, 0.4, 0.8],
    { boil: 0.4 },
  );
  vessel(stand(-0.98, 0.16), cone(0.075, 0.19, 0.022), 0.07, [0.55, 0.06, 0.6], { boil: 0 });
  const mortar = stand(0.46, 0.22);
  add(
    lathe(
      [
        [0, 0],
        [0.04, 0],
        [0.035, 0.012],
        [0.055, 0.035],
        [0.062, 0.075],
        [0.054, 0.075],
        [0.04, 0.03],
        [0, 0.022],
      ],
      36,
    ),
    STEEL,
    { to: mortar },
  );
  add(new THREE.CylinderGeometry(0.008, 0.014, 0.14, 12).rotateZ(0.7).translate(0.03, 0.085, 0), STEEL, { to: mortar });
  const book = stand(-0.18, -0.02);
  book.rotation.y = 0.25;
  add(merged([box(0.17, 0.018, 0.24, -0.088, 0.012, 0).rotateZ(0.05), box(0.17, 0.018, 0.24, 0.088, 0.012, 0).rotateZ(-0.05)]), pages(), {
    to: book,
  });

  // what he holds
  const held = new THREE.Group();
  vessel(held, cone(0.055, 0.15, 0.018), 0.055, [0.1, 0.95, 0.3], { boil: 1 });
  return { culprit, crack, plume, held, flame };
}

function pages() {
  return surface(
    'vec3 a=abs(vWN);float l=smoothstep(.30,.22,abs(fract(vP.z*52.)-.5))*step(abs(abs(vP.x)-.09),.062)*step(abs(vP.z),.10)*step(.4,vn(vec3(vP.x*190.,floor(vP.z*52.),1.)))*step(.5,a.y);col=mix(vec3(.56,.48,.32),vec3(.10,.06,.03),l*.8)*(.75+.4*fb(vW*20.));rough=.9;',
  );
}

/** The dial on the coil: the needle climbs as the room goes wrong. */
function gauge() {
  const m = new THREE.ShaderMaterial({
    uniforms: { uV: { value: 0.2 } },
    vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v;uniform float uV;void main(){float r=length(v),a=atan(v.x,v.y);vec3 c=vec3(.50,.45,.31)*(1.-.35*r*r);float t=abs(fract(a/.314+.5)-.5)*.314*r;c=mix(c,vec3(.05),step(.72,r)*step(r,.88)*step(abs(a),2.3)*smoothstep(.03,.015,t));c=mix(c,vec3(.55,.05,.03),step(.90,r)*step(r,.95)*step(1.3,a)*step(a,2.3));float w=mix(-2.2,2.2,uV);vec2 n=vec2(sin(w),cos(w));float d=abs(v.x*n.y-v.y*n.x);c=mix(c,vec3(.02),smoothstep(.045,.02,d)*step(0.,dot(v,n))*step(r,.78));c=mix(c,vec3(.02),step(r,.09));gl_FragColor=vec4(c*.6,1.);}`,
  });
  const g = new THREE.Mesh(new THREE.CircleGeometry(0.1, 36), m);
  return g;
}

function burner() {
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uT: time },
    vertexShader: 'varying vec2 v;void main(){v=uv;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy;gl_Position=projectionMatrix*c;}',
    fragmentShader: `varying vec2 v;uniform float uT;${NOISE}void main(){vec2 p=vec2(v.x-.5,v.y);p.x+=(vn(vec3(p.y*9.-uT*6.,1.,uT))-.5)*.08*p.y;float w=.15*sqrt(max(0.,p.y+.02))*(1.-p.y)*2.2;float a=smoothstep(.03,-.05,abs(p.x)-w);float i=smoothstep(.02,-.04,abs(p.x)-w*.5)*step(p.y,.55);gl_FragColor=vec4(vec3(.10,.28,1.)*a*1.5+vec3(.3,.8,1.2)*i*1.6,1.);}`,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.075).translate(0, 0.036, 0), m);
}

/** Gas hissing out of the crack and spilling over the bench. */
function gasPlume() {
  const n = 90;
  const g = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  g.setIndex(quad.index);
  g.setAttribute('position', quad.attributes.position);
  g.setAttribute('uv', quad.attributes.uv);
  g.setAttribute(
    's',
    new THREE.InstancedBufferAttribute(
      new Float32Array(n * 3).map(() => Math.random()),
      3,
    ),
  );
  g.instanceCount = n;
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uT: time },
    vertexShader: `attribute vec3 s;uniform float uT;varying vec2 v;varying float a,k;void main(){v=uv-.5;float t=fract(s.x+uT*(.16+.10*s.y));k=s.z*40.;vec3 p=vec3((s.y-.35)*.55*t,.10*t-.42*t*t,(.10+.55*s.z)*t+.04*t);p.y=max(p.y,-.105+.02*s.y);a=smoothstep(0.,.08,t)*(1.-t);vec4 m=modelViewMatrix*vec4(p,1.);m.xy+=position.xy*(.05+.42*t);gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying vec2 v;varying float a,k;uniform float uT;${NOISE}void main(){float r=length(v)*2.;float n=fb(vec3(v*4.5+k,uT*.35+k));float d=smoothstep(1.,.2,r)*smoothstep(.30,.75,n+.15);gl_FragColor=vec4(mix(vec3(.05,.20,.05),vec3(.42,.85,.24),n),d*a*.34);}`,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  return mesh;
}

/** Streamers from the coil: new ones many times a second, each a jagged line with a branch or two. */
class Arcs {
  constructor(from) {
    this.from = from;
    this.group = new THREE.Group();
    this.core = new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 8, 16) });
    this.light = new THREE.PointLight(0x9fb4ff, 0, 9, 1.8);
    this.light.position.copy(from).add(new THREE.Vector3(0.25, 0.05, 0.45));
    this.group.add(this.light);
    this.next = 0;
    this.count = 0;
    this.targets = [];
    this.bolts = new THREE.Mesh(new THREE.BufferGeometry(), this.core);
    this.bolts.frustumCulled = false;
    this.group.add(this.bolts);
    this.rand = seeded(23);
  }

  strike(t) {
    if (t < this.next) return;
    this.next = t + 0.055 + this.rand() * 0.06;
    const { rand, from } = this;
    const tubes = [];
    const bolt = (a, b, r, fork) => {
      const points = [a];
      const n = 15;
      const span = a.distanceTo(b);
      const wander = new THREE.Vector3();
      for (let i = 1; i <= n; i++) {
        wander.add(new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(span * 0.13));
        points.push(
          a
            .clone()
            .lerp(b, i / n)
            .addScaledVector(wander, Math.sin((i / n) * Math.PI)),
        );
      }
      const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.02);
      tubes.push(plain(new THREE.TubeGeometry(curve, 48, r, 5)));
      if (fork)
        for (let k = 0; k < 2; k++) {
          const p = points[4 + Math.floor(rand() * 7)];
          bolt(p, p.clone().add(new THREE.Vector3(rand() - 0.5, rand() - 0.62, rand() - 0.3).multiplyScalar(span * 0.6)), r * 0.5, false);
        }
    };
    for (let k = 0; k < this.count; k++) {
      const to =
        this.targets.length && k < this.targets.length
          ? this.targets[k].clone().add(new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.1))
          : from.clone().add(new THREE.Vector3((rand() - 0.5) * 2.4, rand() * 1.1 - 0.15, rand() * 1.3 - 0.3));
      const out = to.clone().sub(from).setY(0).normalize().multiplyScalar(0.35);
      bolt(from.clone().add(out), to, 0.0055 + rand() * 0.003, true);
    }
    this.bolts.geometry.dispose();
    this.bolts.geometry = tubes.length ? mergeGeometries(tubes) : new THREE.BufferGeometry();
    this.bolts.visible = tubes.length > 0;
    this.light.intensity = this.count ? this.count * (4 + 5 * rand()) : 0;
  }
}

/** Rain on the other side of the glass, chimneys, and lightning far off; or a clear morning. */
function outside() {
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: time, ...sky },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v;uniform float uT,uDay,uFlash;${NOISE}
    void main(){vec3 n=mix(vec3(.060,.105,.115),vec3(.018,.034,.048),v.y);float c=fb(vec3(v*vec2(4.,6.)+vec2(uT*.03,0.),uT*.03));n+=vec3(.10,.16,.16)*smoothstep(.42,.75,c);n+=uFlash*vec3(.9,1.1,1.3)*smoothstep(.3,.8,c);
      vec3 d=mix(vec3(2.1,1.35,.72),vec3(.45,.75,1.25),smoothstep(.35,.9,v.y));d+=vec3(.7,.5,.3)*smoothstep(.45,.8,c);vec3 s=mix(n,d,uDay);
      float x=v.x*26.;float roof=.30+.035*step(.5,fract(x*.31))+.05*abs(fract(x*.5)-.5)*step(.4,h31(vec3(floor(x*.5),1.,1.)));float ch=floor(x*1.3);if(h31(vec3(ch,2.,2.))>.62&&abs(fract(x*1.3)-.5)<.14)roof+=.07+.05*h31(vec3(ch,3.,1.));
      if(v.y<roof){s=mix(vec3(.010,.016,.018),vec3(.20,.12,.10),uDay);float w=step(.5,h31(vec3(floor(x*2.6),floor(v.y*46.),4.)))*step(abs(fract(x*2.6)-.5),.17)*step(abs(fract(v.y*46.)-.5),.24)*step(.72,h31(vec3(floor(x*2.6),floor(v.y*46.),9.)));s+=w*vec3(1.1,.62,.20)*(1.-uDay);}
      float r=step(.965,vn(vec3(v.x*190.+v.y*14.,v.y*9.+uT*13.,1.)));s+=r*vec3(.10,.15,.16)*(1.-uDay);gl_FragColor=vec4(s,1.);}`,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(9, 6), m);
}

/** A wall chart of the elements, drawn on a canvas. */
function chart() {
  const c = document.createElement('canvas');
  c.width = 1150;
  c.height = 820;
  const g = c.getContext('2d');
  g.fillStyle = '#b9ab82';
  g.fillRect(0, 0, 1150, 820);
  g.fillStyle = '#2b2415';
  g.textAlign = 'center';
  g.font = '44px "Pirata One", "IM Fell English", Georgia, serif';
  g.fillText('The Table of Elements', 575, 72);
  const rows = [
    'H................He',
    'LiBe..........BCNOFNe',
    'NaMg..........AlSiPSClAr',
    'KCaScTiVCrMnFeCoNiCuZnGaGeAsSeBrKr',
    'RbSrYZrNbMoTcRuRhPdAgCdInSnSbTeIXe',
    'CsBaLaHfTaWReOsIrPtAuHgTlPbBiPoAtRn',
  ];
  const TINT = ['#a8553a', '#b98239', '#8d9a4f', '#4f8a72', '#4c6f93', '#7a5a8c'];
  rows.forEach((row, y) => {
    let x = 0;
    for (const [sign] of row.matchAll(/[A-Z][a-z]?|\./g)) {
      if (sign !== '.') {
        g.fillStyle = TINT[x < 2 ? x % 2 : x < 12 ? 2 : x < 15 ? 3 : x < 17 ? 4 : 5];
        g.globalAlpha = 0.72;
        g.fillRect(54 + x * 58, 118 + y * 88, 54, 82);
        g.globalAlpha = 1;
        g.fillStyle = '#1c170d';
        g.font = '30px Georgia, serif';
        g.fillText(sign, 81 + x * 58, 168 + y * 88);
      }
      x++;
    }
  });
  g.fillStyle = '#2b2415';
  g.font = 'italic 26px "IM Fell English", Georgia, serif';
  g.fillText('Do not taste.', 575, 700);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(60,40,10,${Math.random() * 0.06})`;
    g.fillRect(Math.random() * 1150, Math.random() * 820, Math.random() * 26, Math.random() * 14);
  }
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: texture, color: 0x8f8f8f, roughness: 0.92 });
}

function seeded(s) {
  let r = s * 7919;
  return () => (r = (r * 16807) % 2147483647) / 2147483647;
}
