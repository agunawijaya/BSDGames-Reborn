// The bridge of the Void Vessel: a ribbed hull, a window on a planet, an airlock, and an eye on a long arm.
import * as THREE from '../../vendor/three/three.mjs';
import { NOISE, surface, time } from './paint.mjs';

const { mergeGeometries } = THREE;
const merged = (list) => mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)));
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const lamp = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
const points = (list) => list.map(([x, y]) => new THREE.Vector2(x, y));

const BACK = -3.6;
const FRONT = 4.4;
export const LOCK = { x: 3.5, y: 1.32, z: -1.1, r: 0.8 };

/** A box with rounded corners and soft edges. */
function slab(w, h, d, r = 0.05) {
  const a = w / 2 - r;
  const b = h / 2 - r;
  const shape = new THREE.Shape();
  shape.absarc(a, b, r, 0, Math.PI / 2);
  shape.absarc(-a, b, r, Math.PI / 2, Math.PI);
  shape.absarc(-a, -b, r, Math.PI, Math.PI * 1.5);
  shape.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2);
  const edge = Math.min(0.012, r / 2);
  return new THREE.ExtrudeGeometry(shape, {
    depth: d - edge * 2,
    bevelSize: edge,
    bevelThickness: edge,
    bevelSegments: 2,
    curveSegments: 5,
  }).translate(0, 0, -d / 2 + edge);
}

// ---- what the ship is made of
const PANELS = `vec3 b=blocks(uv,vec2(1.05,.56));float gap=smoothstep(.0,.010,b.x),lip=smoothstep(.010,.030,b.x);
  float wear=fb(vW*7.),fine=fb(vW*38.);col=mix(vec3(.085,.100,.112),vec3(.150,.168,.180),b.y*.65+wear*.35);
  col=mix(col,vec3(.24,.085,.022),step(.90,b.z)*.8);col*=mix(.12,1.,gap)*(.72+.45*fine);
  col=mix(col,vec3(.30,.31,.31),smoothstep(.60,.72,fine)*(1.-lip)*gap*.8);
  vec2 bolt=abs(fract(uv*vec2(4.76,8.9))-.5);H=gap*.006+lip*.002+fine*.0006;rough=.42+.3*wear;`;
const HULL = surface(PANELS, { metalness: 0.45 });
const HULL_BOTH = surface(PANELS + ' ', { metalness: 0.45, side: THREE.DoubleSide });
const FLOOR = surface(
  `vec2 p=vW.xz;float walk=step(abs(p.x),1.55);vec2 g=abs(fract(p*vec2(9.,9.)+vec2(floor(p.y*9.)*.5,0.))-.5);float stud=smoothstep(.20,.12,length(g));vec3 b=blocks(p,vec2(1.55,1.1));float gap=smoothstep(0.,.014,b.x);
  float w=fb(vW*6.);col=mix(vec3(.050,.058,.066),vec3(.085,.095,.105),w)*mix(.2,1.,gap);col=mix(col,col*1.5,stud*walk);float line=smoothstep(.030,.024,abs(abs(p.x)-1.62));col=mix(col,vec3(.62,.36,.03),line*smoothstep(.3,.5,fb(vW*12.)));H=stud*walk*.003+gap*.004;rough=.30+.28*w;`,
  { metalness: 0.5 },
);
const STEEL = surface('float s=fb(vW*26.);col=mix(vec3(.16,.175,.19),vec3(.30,.315,.33),s);H=s*.0006;rough=.28+.25*s;', {
  metalness: 0.8,
});
const DARK = surface('float s=fb(vW*20.);col=vec3(.022,.025,.030)*(.7+.7*s);H=s*.0007;rough=.38;', { metalness: 0.3 });
const SEAT = surface(
  'float s=fb(vW*24.);float seam=smoothstep(.012,.004,abs(fract(vP.y*7.)-.5)*.14);col=mix(vec3(.055,.060,.068),vec3(.10,.105,.115),s)*(1.-seam*.7);H=s*.0012-seam*.004;rough=.7;',
);
const HAZARD = surface(
  'float a=atan(vP.y,vP.x);float s=step(.5,fract(a*5.1+length(vP.xy)*3.));float w=smoothstep(.62,.5,fb(vW*15.));col=mix(vec3(.018),vec3(.62,.36,.02),s)*(.6+.4*w);rough=.55;',
);
const DOOR = surface(
  `float r=length(vP.xy);float w=fb(vW*9.);col=mix(vec3(.17,.185,.20),vec3(.27,.285,.30),w);float ring=smoothstep(.012,.004,abs(r-.58))+smoothstep(.012,.004,abs(r-.34));float spoke=smoothstep(.014,.006,abs(fract(atan(vP.y,vP.x)*1.2732)-.5)*r*.78)*step(.34,r)*step(r,.58);float cut=clamp(ring+spoke,0.,1.);col*=1.-cut*.85;float seam=smoothstep(.10,.095,abs(vP.x));float st=step(.5,fract((vP.y+vP.x)*7.));col=mix(col,mix(vec3(.02),vec3(.60,.34,.02),st),seam*.9);H=-cut*.006+w*.001;rough=.35+.2*w;`,
  { metalness: 0.55 },
);

// ---- outside: lit by one sun, and by nothing else
const SUN = new THREE.Vector3(0.62, 0.5, -0.1).normalize();
const SKY_VERT =
  'varying vec3 p,n,w;void main(){p=position;n=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}';
const outside = (body, uniforms = {}, options = {}) =>
  new THREE.ShaderMaterial({
    uniforms: { uT: time, uSun: { value: SUN }, ...uniforms },
    vertexShader: SKY_VERT,
    fragmentShader: `varying vec3 p,n,w;uniform float uT,uDay,uCrack,uFrost,uWarn;uniform vec3 uSun;uniform sampler2D tCrack;${NOISE}void main(){${body}}`,
    ...options,
  });

function space() {
  const group = new THREE.Group();
  const day = { value: 0 };
  const stars = outside(
    `vec3 d=normalize(p);vec3 c=vec3(.0015,.002,.004);
    for(int k=0;k<3;k++){float s=70.+70.*float(k);vec3 q=d*s,i=floor(q);float h=h31(i+float(k)*17.);vec3 o=vec3(h31(i+3.),h31(i+5.),h31(i+9.))*.6+.2;float r=length(q-i-o);c+=step(.965,h)*smoothstep(.16,.02,r)*mix(vec3(1.,.75,.55),vec3(.65,.80,1.),h31(i+2.))*(.35+2.2*pow(h31(i+7.),5.));}
    float band=exp(-pow(dot(d,normalize(vec3(.35,.80,.25))),2.)*14.);float n=fb(d*5.),m=fb(d*13.+4.);c+=band*smoothstep(.35,.8,n)*mix(vec3(.05,.035,.07),vec3(.03,.06,.09),m)*(.5+m)*(1.-.7*smoothstep(.5,.7,fb(d*9.+8.)));
    gl_FragColor=vec4(c,1.);`,
    { uDay: day },
    { side: THREE.BackSide, depthWrite: false },
  );
  const dome = new THREE.Mesh(new THREE.SphereGeometry(52, 32, 20), stars);

  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(15, 96, 64),
    outside(
      `vec3 N=normalize(n),V=normalize(cameraPosition-w),q=normalize(p);vec3 s=q*2.6;
      float land=smoothstep(.50,.56,fb(s*1.3+2.)+.10*(fb(s*7.)-.5));float high=fb(s*6.+1.);
      vec3 sea=mix(vec3(.006,.035,.085),vec3(.012,.085,.13),fb(s*3.)),ground=mix(vec3(.10,.085,.045),vec3(.055,.085,.035),high);ground=mix(ground,vec3(.28,.22,.15),smoothstep(.55,.75,high));
      vec3 c=mix(sea,ground,land);float ice=smoothstep(.78,.90,abs(q.y)+.12*(fb(s*5.)-.5));c=mix(c,vec3(.62,.68,.72),ice);
      vec3 f=s*vec3(1.2,2.6,1.2)+vec3(fb(s*2.),0.,fb(s*2.+5.))*1.4+uT*.004;float cloud=smoothstep(.48,.72,fb(f*1.4));c=mix(c,vec3(.72,.76,.80),cloud*.85);
      float l=dot(N,uSun),lit=smoothstep(-.10,.42,l);vec3 dusk=mix(vec3(1.,.42,.16),vec3(1.),smoothstep(.0,.35,l));
      vec3 h=normalize(uSun+V);c=c*lit*dusk*.52+pow(max(dot(N,h),0.),60.)*(1.-land)*(1.-cloud)*lit*vec3(.35,.31,.24);
      float town=step(.72,fb(s*9.))*step(.6,vn(s*60.))*land*(1.-cloud);c+=town*smoothstep(.05,-.15,l)*vec3(.9,.5,.15)*.6;
      float rim=pow(1.-max(dot(N,V),0.),2.6);c+=rim*mix(vec3(.08,.28,.60),vec3(.9,.45,.18),smoothstep(.25,-.05,l))*smoothstep(-.25,.35,l)*.85;gl_FragColor=vec4(c,1.);`,
      { uDay: day },
    ),
  );
  planet.position.set(-5.5, -8.5, -33);
  planet.rotation.set(0.35, 0.8, 0.3);
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(15.75, 96, 48),
    outside(
      'vec3 N=normalize(n),V=normalize(w-cameraPosition);float k=pow(clamp(dot(N,V)*2.7,0.,1.),3.2);float l=dot(N,uSun);gl_FragColor=vec4(mix(vec3(.12,.40,.85),vec3(1.2,.50,.18),smoothstep(.2,-.1,l))*k*smoothstep(-.3,.3,l)*(1.+uDay),1.);',
      { uDay: day },
      { side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending },
    ),
  );
  halo.position.copy(planet.position);

  // a wheel station, far off
  const parts = [
    new THREE.TorusGeometry(1.5, 0.15, 12, 60),
    new THREE.CylinderGeometry(0.22, 0.22, 1.1, 16).rotateX(Math.PI / 2),
  ];
  for (let k = 0; k < 3; k++) parts.push(box(0.09, 3, 0.09).rotateZ((k * Math.PI) / 3));
  parts.push(box(0.07, 0.07, 5, 0, 0, -2));
  for (const z of [-2.2, -3.1, -4]) for (const s of [-1, 1]) parts.push(box(1.7, 0.02, 0.7, s * 1.1, 0, z));
  const station = new THREE.Mesh(
    merged(parts),
    outside(
      'vec3 N=normalize(n);float l=max(dot(N,uSun),0.);float win=step(.78,vn(p*13.));vec3 c=vec3(.50,.52,.55)*(.03+l*1.3)*(.7+.5*fb(p*9.));c+=win*(1.-l)*vec3(.5,.35,.15)*.5;gl_FragColor=vec4(c,1.);',
      { uDay: day },
    ),
  );
  station.position.set(7.2, 5.1, -24);
  station.rotation.set(0.5, -0.7, 0.3);

  // the sun, for the morning
  const sun = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 26),
    outside(
      'float r=length(p.xy)/13.,a=atan(p.y,p.x);float ray=pow(.5+.5*sin(a*6.+.4),22.)*.5+pow(.5+.5*sin(a*4.),40.);vec3 c=vec3(1.,.82,.55)*(smoothstep(.050,.040,r)*14.+.085/(r*r*34.+.03)*smoothstep(1.,.25,r)+ray*.55*pow(max(0.,1.-r),5.));gl_FragColor=vec4(c,1.);',
      { uDay: day },
      { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending },
    ),
  );
  sun.position.set(4.6, 3.9, -30);
  group.add(dome, planet, halo, station, sun);
  return { group, sun, station, day };
}

// ---- the window's glass: frost creeping in from the frame, and the cracks
function cracks() {
  const c = document.createElement('canvas');
  c.width = 1536;
  c.height = 512;
  const g = c.getContext('2d');
  let r = 4711;
  const rand = () => (r = (r * 16807) % 2147483647) / 2147483647;
  g.lineCap = 'round';
  const [cx, cy] = [890, 215];
  const arms = [];
  for (let k = 0; k < 19; k++) {
    let a = (k / 19) * Math.PI * 2 + rand() * 0.25;
    let [x, y] = [cx, cy];
    const path = [[x, y]];
    const reach = 7 + Math.floor(rand() * 16);
    for (let j = 0; j < reach; j++) {
      a += (rand() - 0.5) * 0.42;
      const step = 9 + j * 3.4;
      x += Math.cos(a) * step;
      y += Math.sin(a) * step;
      path.push([x, y]);
      if (rand() < 0.2 && j > 2) {
        g.strokeStyle = 'rgba(255,255,255,.5)';
        g.lineWidth = 1.1;
        g.beginPath();
        g.moveTo(x, y);
        const b = a + (rand() < 0.5 ? -0.8 : 0.8);
        g.lineTo(x + Math.cos(b) * step * 2.2, y + Math.sin(b) * step * 2.2);
        g.stroke();
      }
    }
    arms.push(path);
  }
  for (const path of arms)
    path.slice(1).forEach(([x, y], j) => {
      g.strokeStyle = `rgba(255,255,255,${Math.max(0.35, 1 - j * 0.035)})`;
      g.lineWidth = Math.max(0.9, 3.4 - j * 0.16);
      g.beginPath();
      g.moveTo(...path[j]);
      g.lineTo(x, y);
      g.stroke();
    });
  // rings that join the arms, as broken glass has
  for (const j of [2, 4, 7])
    arms.forEach((path, k) => {
      const next = arms[(k + 1) % arms.length];
      if (!path[j] || !next[j] || rand() < 0.25) return;
      g.strokeStyle = 'rgba(255,255,255,.55)';
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(...path[j]);
      g.lineTo(...next[j]);
      g.stroke();
    });
  const map = new THREE.CanvasTexture(c);
  map.anisotropy = 8;
  return map;
}

function glass() {
  const uniforms = {
    tCrack: { value: cracks() },
    uCrack: { value: 0 },
    uFrost: { value: 0 },
    uWarn: { value: 0 },
    uDay: { value: 0 },
  };
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 2).translate(0, 1.84, BACK + 0.03),
    outside(
      `vec2 u=vec2(p.x/6.+.5,(p.y-.84)/2.);vec2 m=vec2(abs(p.x)<1.2?1.2-abs(p.x):min(abs(p.x)-1.34,2.9-abs(p.x)),min(p.y-.98,2.7-p.y));float edge=min(m.x,m.y);
      float grain=fb(vec3(p.xy*7.,1.)),fern=abs(fract(fb(vec3(p.x*5.+p.y*3.,p.y*5.-p.x*3.,2.))*9.+vn(vec3(p.xy*48.,5.))*.55)-.5)*.5;float f=smoothstep(uFrost*.95,uFrost*.15,edge+(grain-.5)*.55)*step(.01,uFrost);
      vec3 c=vec3(.40,.52,.60)*(.16+.75*smoothstep(.22,.0,fern)*grain*grain+.42*grain*vn(vec3(p.xy*90.,2.)));float a=f*(.35+.6*grain);
      float k=texture2D(tCrack,u).r;float near=smoothstep(uCrack,uCrack*.7,length((u-vec2(.58,.58))*vec2(3.,1.))+.0001)*step(.01,uCrack);k*=near;
      c=mix(c,mix(vec3(.85,1.,1.1),vec3(1.5,.35,.15),uWarn*.35)*1.3,k);a=max(a,k*.95);a=max(a,.025);gl_FragColor=vec4(c,a);`,
      uniforms,
      { transparent: true, depthWrite: false },
    ),
  );
  return { mesh, uniforms };
}

// ---- the life-support screens, painted afresh for each picture
const READINGS = [
  ['O₂', '%', [20.9, 18.7, 15.9, 12.8, 8.8, 3.1, 0]],
  ['CO₂', '%', [0.04, 0.9, 2.6, 4.8, 7.7, 9.9, 0]],
  ['PRESSURE', 'kPa', [101, 94, 81, 66, 43, 12, 0]],
  ['CABIN', '°C', [21, 14, 3, -11, -34, -71, -120]],
];
const GOOD = ['#46e0c4', '#46e0c4', '#f0b23c', '#f0822c', '#ff4a30', '#ff3a28', '#7a1c14'];
const STATE = ['NOMINAL', 'NOMINAL', 'CAUTION', 'CAUTION', 'DANGER', 'DANGER', 'NO CREW'];
const SAYS = [
  'GOOD MORNING, CREW',
  'WHO IS TYPING?',
  'YOU BREATHE TOO MUCH',
  'STEP AWAY FROM THE KEYS',
  'AIRLOCK: MY DECISION',
  'GOODBYE, CREW',
  'THE SHIP IS QUIET NOW',
];

class Screens {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 2048;
    this.canvas.height = 512;
    this.map = new THREE.CanvasTexture(this.canvas);
    this.map.colorSpace = THREE.SRGBColorSpace;
    this.map.anisotropy = 8;
    this.paint = new THREE.ShaderMaterial({
      uniforms: { t: { value: this.map }, uT: time, uPower: { value: 1 } },
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 v;uniform sampler2D t;uniform float uT,uPower;void main(){vec3 c=texture2D(t,v).rgb;c*=c;float line=.86+.14*sin(v.y*900.);gl_FragColor=vec4((c*1.5+vec3(.004,.010,.013))*line*uPower,1.);}',
    });
  }

  show(level, won) {
    const g = this.canvas.getContext('2d');
    g.fillStyle = '#04090c';
    g.fillRect(0, 0, 2048, 512);
    const color = won ? '#46e0c4' : GOOD[level];
    g.textBaseline = 'alphabetic';
    const face = '"Consolas","DejaVu Sans Mono",monospace';
    READINGS.forEach(([name, unit, values], k) => {
      const x = k * 410;
      const value = values[won ? 0 : level];
      const first = values[0];
      const share =
        name === 'CO₂'
          ? Math.min(1, value / 10)
          : Math.max(0.01, Math.min(1, name === 'CABIN' ? (value + 120) / 141 : value / first));
      g.strokeStyle = color;
      g.globalAlpha = 0.45;
      g.lineWidth = 3;
      g.strokeRect(x + 14, 14, 382, 484);
      g.globalAlpha = 1;
      g.fillStyle = color;
      g.font = `600 40px ${face}`;
      g.fillText(name, x + 36, 68);
      g.font = `700 104px ${face}`;
      g.fillText(String(value), x + 32, 178);
      g.font = `400 32px ${face}`;
      g.fillText(unit, x + 320, 68);
      for (let j = 0; j < 20; j++) {
        g.globalAlpha = j / 20 < share ? 1 : 0.14;
        g.fillRect(x + 36 + j * 17, 208, 12, 54);
      }
      g.globalAlpha = 1;
      g.lineWidth = 4;
      g.beginPath();
      for (let j = 0; j <= 60; j++) {
        const calm = won || level < 2;
        const wave =
          Math.sin(j * (calm ? 0.42 : 0.9) + k) * (calm ? 20 : 30) * (level > 5 && !won ? 0 : 1) +
          Math.sin(j * 2.7 + k * 4) * level * 2.4;
        g.lineTo(x + 36 + j * 5.6, 350 + wave);
      }
      g.stroke();
      g.font = `700 42px ${face}`;
      g.fillText(won ? 'NOMINAL' : STATE[level], x + 36, 468);
    });
    // the last screen is the Warden's own
    g.fillStyle = g.strokeStyle = won ? '#46e0c4' : level ? '#ff4a30' : '#f0b23c';
    g.lineWidth = 3;
    g.strokeRect(1654, 14, 380, 484);
    g.font = `700 38px ${face}`;
    g.fillText(won ? 'OVERRIDE' : 'WARDEN', 1676, 68);
    g.lineWidth = 9;
    for (const r of won ? [70] : [36, 70, 92]) {
      g.beginPath();
      g.arc(1844, 190, r, 0, 7);
      g.stroke();
    }
    if (!won) {
      g.beginPath();
      g.arc(1844, 190, 18, 0, 7);
      g.fill();
    }
    g.font = `600 34px ${face}`;
    const line = won ? 'WELCOME BACK, CAPTAIN' : SAYS[level];
    const rows = [''];
    for (const word of line.split(' ')) {
      if ((rows.at(-1) + word).length > 16) rows.push('');
      rows[rows.length - 1] += `${word} `;
    }
    rows.forEach((row, j) => g.fillText(row.trim(), 1676, 348 + j * 46));
    this.map.needsUpdate = true;
  }

  /** One of the five screens, cut from the long drawing. */
  piece(k, w, h) {
    const shape = new THREE.PlaneGeometry(w, h);
    const uv = shape.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, (k * 410 + uv.getX(i) * 406) / 2048);
    return shape;
  }
}

// ---- the Warden: an eye behind shutter blades, on an arm that can reach anywhere on the bridge
class Warden {
  constructor() {
    this.group = new THREE.Group();
    this.head = new THREE.Group();
    this.power = { value: 1 };
    const add = (shape, mat) => {
      const m = new THREE.Mesh(shape, mat);
      m.castShadow = m.receiveShadow = true;
      this.head.add(m);
      return m;
    };
    const turned = (list) => new THREE.LatheGeometry(points(list), 56).rotateX(Math.PI / 2);
    // +z is where it looks
    add(
      turned([
        [0, -0.3],
        [0.1, -0.29],
        [0.19, -0.22],
        [0.245, -0.1],
        [0.255, 0.03],
        [0.235, 0.1],
        [0.215, 0.115],
        [0.2, 0.085],
        [0.2, 0.02],
      ]),
      DARK,
    );
    add(new THREE.TorusGeometry(0.248, 0.014, 12, 64).translate(0, 0, 0.02), STEEL);
    add(new THREE.TorusGeometry(0.218, 0.012, 12, 64).translate(0, 0, 0.112), STEEL);
    const fins = [];
    for (let k = 0; k < 10; k++) fins.push(box(0.016, 0.07, 0.2, 0, 0.255, -0.08).rotateZ((k * Math.PI) / 5));
    add(merged(fins), STEEL);
    const blades = [];
    for (let k = 0; k < 9; k++) {
      const blade = new THREE.Shape(
        points([
          [0.205, -0.07],
          [0.205, 0.085],
          [0.12, 0.065],
          [0.085, 0.01],
          [0.13, -0.055],
        ]),
      );
      blades.push(
        new THREE.ExtrudeGeometry(blade, { depth: 0.006, bevelEnabled: false })
          .rotateY(0.16)
          .translate(0, 0, 0.045)
          .rotateZ((k * Math.PI * 2) / 9),
      );
    }
    this.blades = add(merged(blades), STEEL);
    this.lens = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 48, 32, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.42),
      new THREE.ShaderMaterial({
        uniforms: { uT: time, uPower: this.power },
        vertexShader:
          'varying vec3 p,n,e;void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}',
        fragmentShader: `varying vec3 p,n,e;uniform float uT,uPower;${NOISE}void main(){float r=length(p.xy)/.2,a=atan(p.y,p.x);float fibre=.55+.6*vn(vec3(cos(a)*9.,sin(a)*9.,r*3.-uT*.35));
          float iris=smoothstep(.17,.24,r)*smoothstep(.66,.50,r);vec3 c=vec3(.006,.007,.009);c+=uPower*iris*fibre*mix(vec3(5.5,1.5,.25),vec3(3.4,.10,.03),smoothstep(.2,.55,r));c+=uPower*vec3(9.,5.,2.4)*smoothstep(.15,.08,r)*(.85+.15*sin(uT*3.));
          for(int k=0;k<2;k++){float R=.74+.12*float(k);c+=uPower*vec3(1.5,.10,.03)*smoothstep(.020,.008,abs(r-R))*step(.25,fract(a*(1.9+float(k))+uT*(.12-.3*float(k))));}
          float f=pow(1.-abs(dot(normalize(n),normalize(e))),3.);c+=f*vec3(.10,.13,.16);vec3 h=normalize(n);c+=smoothstep(.965,.985,dot(h,normalize(vec3(-.45,.62,.64))))*vec3(.9,1.,1.1)*.6;gl_FragColor=vec4(c,1.);}`,
      }),
    );
    this.head.add(this.lens);
    this.light = new THREE.PointLight(0xff3a18, 3, 6, 2);
    this.light.position.z = 0.35;
    this.head.add(this.light);
    this.group.add(this.head);
    this.arm = new THREE.Group();
    this.group.add(this.arm);
  }

  /** Brings the eye to a place, looking at another; the arm follows from its mount on the ceiling. */
  reach(mount, at, look) {
    this.head.position.set(...at);
    this.head.lookAt(...look);
    for (const m of this.arm.children) m.geometry.dispose();
    this.arm.clear();
    const from = new THREE.Vector3(...mount);
    const neck = this.head.localToWorld(new THREE.Vector3(0, 0, -0.28));
    const behind = this.head.localToWorld(new THREE.Vector3(0, 0.02, -0.62));
    const curve = new THREE.CatmullRomCurve3([
      from,
      from.clone().add(new THREE.Vector3(0, -0.28, 0)),
      from
        .clone()
        .lerp(behind, 0.55)
        .add(new THREE.Vector3(0, 0.16, -0.12)),
      behind,
      neck,
    ]);
    const add = (shape, mat) => {
      const m = new THREE.Mesh(shape, mat);
      m.castShadow = m.receiveShadow = true;
      this.arm.add(m);
    };
    add(new THREE.TubeGeometry(curve, 80, 0.038, 14), DARK);
    const rings = [];
    const length = curve.getLength();
    const count = Math.round(length / 0.062);
    const up = new THREE.Vector3(0, 0, 1);
    for (let k = 1; k < count; k++) {
      const t = k / count;
      const turn = new THREE.Quaternion().setFromUnitVectors(up, curve.getTangentAt(t));
      const big = k % 8 === 0;
      rings.push(
        new THREE.TorusGeometry(big ? 0.058 : 0.043, big ? 0.02 : 0.0125, 8, 22)
          .applyQuaternion(turn)
          .translate(...curve.getPointAt(t)),
      );
    }
    add(merged(rings), STEEL);
    for (const [dx, dy] of [
      [0.05, 0.03],
      [-0.045, 0.04],
    ]) {
      const loose = new THREE.CatmullRomCurve3(
        [0, 0.2, 0.45, 0.7, 1].map((t) =>
          curve.getPointAt(t).add(new THREE.Vector3(dx * (1 + Math.sin(t * 9)), dy - 0.07 * Math.sin(t * Math.PI), 0)),
        ),
      );
      add(new THREE.TubeGeometry(loose, 50, 0.0085, 8), SEAT);
    }
    add(new THREE.CylinderGeometry(0.17, 0.2, 0.12, 32).translate(from.x, from.y - 0.02, from.z), STEEL);
  }
}

/** Air on its way out: streaks that bend toward the open lock. */
function gale() {
  const n = 520;
  const shape = new THREE.BufferGeometry();
  const seeds = new Float32Array(n * 2 * 3);
  const ends = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const s = [Math.random(), Math.random(), Math.random()];
    seeds.set([...s, ...s], i * 6);
    ends[i * 2 + 1] = 1;
  }
  shape.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  shape.setAttribute('end', new THREE.BufferAttribute(ends, 1));
  const force = { value: 1 };
  const mesh = new THREE.LineSegments(
    shape,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uT: time, uForce: force, uTo: { value: new THREE.Vector3(LOCK.x + 0.3, LOCK.y, LOCK.z) } },
      vertexShader:
        'attribute float end;uniform float uT,uForce;uniform vec3 uTo;varying float a;void main(){vec3 s=position;float t=fract(s.x*7.+uT*(.35+.5*s.y)*uForce);t=min(1.,t+end*.045*(.4+t*2.));vec3 from=vec3(-3.2+s.x*4.5,.15+s.y*2.8,-3.3+s.z*6.);float w=s.z*40.;vec3 hole=uTo+vec3(0.,sin(w),cos(w))*.62*fract(s.y*13.);vec3 q=mix(from,hole,t*t*(1.6-.6*t));q.y+=.10*sin(t*7.+w);a=smoothstep(0.,.25,t)*smoothstep(1.,.85,t)*(.25+.75*fract(s.z*19.))*(end>.5?1.:.1)*min(1.,uForce);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}',
      fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(vec3(.50,.66,.78)*a,1.);}',
    }),
  );
  mesh.frustumCulled = false;
  mesh.userData.force = force;
  return mesh;
}

export function bridge() {
  const group = new THREE.Group();
  const add = (shape, mat, { cast = true, to = group } = {}) => {
    const mesh = new THREE.Mesh(shape, mat);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    to.add(mesh);
    return mesh;
  };

  // the hull's cross-section, from the floor on the left round to the floor on the right
  const profile = [
    [-3.0, 0],
    [-3.5, 0.5],
    [-3.5, 2.25],
    [-2.6, 3.15],
    [2.6, 3.15],
    [3.5, 2.25],
    [3.5, 0.5],
    [3.0, 0],
  ];
  const long = FRONT - BACK;
  add(new THREE.PlaneGeometry(7, long).rotateX(-Math.PI / 2).translate(0, 0, (FRONT + BACK) / 2), FLOOR, { cast: false });
  profile.slice(1).forEach(([x1, y1], i) => {
    const [x0, y0] = profile[i];
    if (x0 === 3.5 && x1 === 3.5) return; // the lock's wall comes next
    const wall = new THREE.PlaneGeometry(Math.hypot(x1 - x0, y1 - y0), long);
    add(
      wall
        .rotateX(Math.PI / 2)
        .rotateZ(Math.atan2(y1 - y0, x1 - x0))
        .translate((x0 + x1) / 2, (y0 + y1) / 2, (FRONT + BACK) / 2),
      HULL_BOTH,
    );
  });
  const lockWall = new THREE.Shape(
    points([
      [BACK, 0.5],
      [FRONT, 0.5],
      [FRONT, 2.25],
      [BACK, 2.25],
    ]),
  );
  lockWall.holes.push(new THREE.Path().absarc(LOCK.z, LOCK.y, LOCK.r, 0, Math.PI * 2));
  add(new THREE.ShapeGeometry(lockWall, 40).rotateY(-Math.PI / 2).translate(3.5, 0, 0), HULL_BOTH);

  // ribs
  const inner = (d) => [
    [-3.0 + d, 0],
    [-3.5 + d, 0.5 + d * 0.4],
    [-3.5 + d, 2.25 - d * 0.4],
    [-2.6 + d * 0.4, 3.15 - d],
    [2.6 - d * 0.4, 3.15 - d],
    [3.5 - d, 2.25 - d * 0.4],
    [3.5 - d, 0.5 + d * 0.4],
    [3.0 - d, 0],
  ];
  const ribs = [-2.45, 0.15, 1.7].map((z) =>
    new THREE.ExtrudeGeometry(new THREE.Shape(points([...profile, ...inner(0.2).reverse()])), {
      depth: 0.2,
      bevelSize: 0.02,
      bevelThickness: 0.02,
      bevelSegments: 2,
    }).translate(0, 0, z - 0.1),
  );
  add(merged(ribs), STEEL);

  // the window wall: one wide pane and two that slope with the hull
  const wall = new THREE.Shape(points(profile));
  for (const pane of [
    [
      [-1.2, 0.98],
      [1.2, 0.98],
      [1.2, 2.72],
      [-1.2, 2.72],
    ],
    [
      [1.34, 0.98],
      [2.9, 0.98],
      [2.9, 2.15],
      [2.34, 2.72],
      [1.34, 2.72],
    ],
    [
      [-1.34, 0.98],
      [-1.34, 2.72],
      [-2.34, 2.72],
      [-2.9, 2.15],
      [-2.9, 0.98],
    ],
  ])
    wall.holes.push(new THREE.Path(points(pane)));
  add(
    new THREE.ExtrudeGeometry(wall, { depth: 0.14, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3 }).translate(
      0,
      0,
      BACK - 0.06,
    ),
    STEEL,
  );
  const pane = glass();
  group.add(pane.mesh);

  // the long desk under the window, with five screens
  const screens = new Screens();
  add(
    merged([
      slab(5.6, 0.62, 0.5, 0.06).translate(0, 0.33, BACK + 0.4),
      slab(5.7, 0.06, 0.62, 0.02).translate(0, 0.66, BACK + 0.42),
    ]),
    HULL,
  );
  for (let k = 0; k < 5; k++) {
    const stand = new THREE.Group();
    stand.position.set((k - 2) * 0.98, 0.93, BACK + 0.42);
    stand.rotation.set(-0.2, -(k - 2) * 0.09, 0, 'YXZ');
    group.add(stand);
    add(slab(0.9, 0.5, 0.05, 0.03), DARK, { to: stand });
    add(screens.piece(k, 0.83, 0.43).translate(0, 0, 0.028), screens.paint, { cast: false, to: stand });
  }

  // the helm, where the code goes in
  const helm = new THREE.Group();
  group.add(helm);
  add(
    merged([
      slab(0.95, 0.9, 0.3, 0.08).translate(0, 0.46, 0.08),
      slab(1.35, 0.07, 0.5, 0.03).rotateX(0.32).translate(0, 0.98, 0),
    ]),
    HULL,
    { to: helm },
  );
  add(
    merged([slab(1.43, 0.035, 0.05, 0.015).translate(0, 0.9, 0.25), slab(0.6, 0.4, 0.02, 0.04).translate(0, 0.5, 0.235)]),
    STEEL,
    { to: helm },
  );
  const strip = add(box(1.2, 0.012, 0.012, 0, 0.865, 0.255), lamp(0.5, 2.6, 2.2), { cast: false, to: helm });
  const keys = [];
  for (let r = 0; r < 4; r++)
    for (let k = 0; k < 15; k++) keys.push(slab(0.052, 0.018, 0.045, 0.006).translate(-0.46 + k * 0.066, 0, -0.12 + r * 0.06));
  const keyboard = add(merged(keys), lamp(0.35, 0.9, 0.85), { cast: false, to: helm });
  keyboard.rotation.x = 0.32;
  keyboard.position.y = 1.025;

  // two seats
  for (const s of [-1, 1]) {
    const seat = new THREE.Group();
    seat.position.set(s * 1.75, 0, -1.95);
    seat.rotation.y = Math.PI - s * 0.35;
    group.add(seat);
    add(
      merged([
        slab(0.56, 0.86, 0.14, 0.1).rotateX(-0.2).translate(0, 0.98, -0.25),
        slab(0.34, 0.2, 0.12, 0.05).rotateX(-0.14).translate(0, 1.5, -0.35),
        slab(0.58, 0.52, 0.14, 0.08)
          .rotateX(Math.PI / 2)
          .translate(0, 0.5, 0.05),
      ]),
      SEAT,
      { to: seat },
    );
    add(
      merged([
        new THREE.CylinderGeometry(0.06, 0.09, 0.45, 20).translate(0, 0.22, 0),
        new THREE.CylinderGeometry(0.28, 0.32, 0.05, 32).translate(0, 0.025, 0),
        slab(0.07, 0.05, 0.4, 0.02).translate(-0.33, 0.72, 0.03),
        slab(0.07, 0.05, 0.4, 0.02).translate(0.33, 0.72, 0.03),
      ]),
      STEEL,
      { to: seat },
    );
  }

  // the airlock
  const lock = new THREE.Group();
  lock.position.set(LOCK.x, LOCK.y, LOCK.z);
  lock.rotation.y = -Math.PI / 2; // its own +z looks into the room
  group.add(lock);
  const ring = (r0, r1, d) => {
    const s = new THREE.Shape().absarc(0, 0, r1, 0, Math.PI * 2);
    s.holes.push(new THREE.Path().absarc(0, 0, r0, 0, Math.PI * 2));
    return new THREE.ExtrudeGeometry(s, {
      depth: d,
      bevelSize: 0.012,
      bevelThickness: 0.012,
      bevelSegments: 2,
      curveSegments: 48,
    });
  };
  add(ring(0.8, 0.87, 0.09), STEEL, { to: lock });
  add(ring(0.88, 1.0, 0.035), HAZARD, { to: lock });
  add(new THREE.CylinderGeometry(0.8, 0.8, 0.7, 48, 1, true).rotateX(Math.PI / 2).translate(0, 0, -0.35), HULL_BOTH, {
    to: lock,
  });
  const halo = add(new THREE.TorusGeometry(0.835, 0.012, 8, 72).translate(0, 0, 0.105), lamp(1, 1, 1), { cast: false, to: lock });
  const leaves = [-1, 1].map((s) => {
    const half = new THREE.Shape().absarc(0, 0, 0.8, s > 0 ? -Math.PI / 2 : Math.PI / 2, s > 0 ? Math.PI / 2 : Math.PI * 1.5);
    return add(
      new THREE.ExtrudeGeometry(half, { depth: 0.07, bevelEnabled: false, curveSegments: 32 }).translate(0, 0, -0.1),
      DOOR,
      { to: lock },
    );
  });

  // a rail to hold on to
  const rail = new THREE.Group();
  group.add(rail);
  add(
    merged([
      new THREE.CylinderGeometry(0.021, 0.021, 0.92, 18).rotateX(Math.PI / 2),
      new THREE.CylinderGeometry(0.03, 0.03, 1.3, 18).translate(0, -0.64, 0.44),
      new THREE.CylinderGeometry(0.03, 0.03, 1.3, 18).translate(0, -0.64, -0.44),
    ]),
    HAZARD,
    { to: rail },
  );

  // pipes, cables and lamps under the roof
  const pipes = [];
  for (const s of [-1, 1])
    for (const [d, r] of [
      [0, 0.05],
      [0.13, 0.032],
      [0.22, 0.022],
    ])
      pipes.push(
        new THREE.CylinderGeometry(r, r, long, 14).rotateX(Math.PI / 2).translate(s * (2.95 - d), 2.68 + d, (FRONT + BACK) / 2),
      );
  add(merged(pipes), STEEL);
  const loops = [];
  for (let k = 0; k < 5; k++) {
    const z = -2.2 + k * 0.95;
    loops.push(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(
          [
            [-2.3, 3.05, z],
            [-1.4, 2.94 - (k % 2) * 0.1, z + 0.2],
            [-0.3, 2.99, z + 0.35],
            [1.1, 2.88, z + 0.15],
            [2.3, 3.05, z + 0.3],
          ].map((p) => new THREE.Vector3(...p)),
        ),
        40,
        0.016,
        8,
      ),
    );
  }
  add(merged(loops), DARK);
  const lampPaint = lamp(1, 1, 1);
  const tubes = [];
  for (const s of [-1, 1]) for (const z of [-1.15, 0.92]) tubes.push(box(0.1, 0.02, 1.1, s * 1.45, 3.1, z));
  add(merged(tubes), lampPaint, { cast: false });
  const low = lamp(0.1, 0.7, 0.65);
  add(merged([box(0.02, 0.02, long, -3.28, 0.3, 0.4), box(0.02, 0.02, long, 3.28, 0.3, 0.4)]), low, { cast: false });

  // what is not tied down
  const loose = new THREE.Group();
  group.add(loose);
  const paper = new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: 0.9, side: THREE.DoubleSide });
  for (const [x, y, z, a, b, k] of [
    [1.7, 1.95, -0.2, 0.6, 0.4, 0],
    [2.25, 1.0, -0.55, 2.1, 1.2, 0],
    [0.6, 2.2, -1.4, 1.1, 2.0, 0],
    [2.6, 1.75, -1.5, 0.2, 0.9, 0],
    [1.25, 0.62, -0.35, 1.7, 0.3, 1],
    [2.05, 2.2, -1.25, 0.9, 1.7, 2],
    [0.2, 1.7, -0.5, 2.6, 0.7, 2],
  ]) {
    const shape = [
      () => new THREE.PlaneGeometry(0.21, 0.29, 6, 6),
      () =>
        new THREE.LatheGeometry(
          points([
            [0, 0],
            [0.04, 0],
            [0.043, 0.1],
            [0.038, 0.1],
            [0.035, 0.01],
            [0, 0.01],
          ]),
          24,
        ),
      () => slab(0.16, 0.11, 0.05, 0.015),
    ][k]();
    if (k === 0) {
      const p = shape.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * Math.sin(p.getX(i) * 16 + a) + 0.03 * Math.cos(p.getY(i) * 14));
      shape.computeVertexNormals();
    }
    const m = add(shape, [paper, STEEL, HULL][k], { to: loose });
    m.position.set(x, y, z);
    m.rotation.set(a, b, a * b);
    m.userData.spin = 0.6 + a;
  }

  const sky = space();
  const warden = new Warden();
  const wind = gale();
  group.add(sky.group, warden.group, wind);
  return { group, sky, pane, screens, helm, strip, halo, leaves, rail, lamps: lampPaint, low, loose, warden, wind };
}
