// The Pharaoh's Tomb: painted stone, papyrus columns, two jackals, a coffin that is not quite shut, and sand.
import * as THREE from '../../vendor/three/three.mjs';
import { flame } from './crypt-room.mjs';
import { figure, NOISE, paint, surface, time } from './paint.mjs';
import { loadSculpt } from './sculpts.mjs';

const { mergeGeometries } = THREE;
const plain = (g) => (g.index ? g.toNonIndexed() : g);
const merged = (list) => mergeGeometries(list.map(plain));
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const lathe = (points, n = 44) =>
  new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    n,
  );
const BACK = -3.9;
const HIGH = 3.9;

// ---- the writing on the walls, drawn once on a canvas: white is carved, and the colour is the paint left in it
const SIGNS = [
  (g) => {
    g.beginPath();
    g.ellipse(0, 0, 15, 8, 0, 0, 7);
    g.stroke();
    g.beginPath();
    g.arc(0, 0, 5, 0, 7);
    g.fill();
    g.beginPath();
    g.moveTo(-3, 8);
    g.lineTo(-6, 20);
    g.moveTo(6, 7);
    g.quadraticCurveTo(12, 20, 19, 16);
    g.stroke();
    g.beginPath();
    g.moveTo(-17, -9);
    g.quadraticCurveTo(0, -19, 18, -7);
    g.stroke();
  },
  (g) => {
    g.beginPath();
    g.ellipse(0, -11, 6, 9, 0, 0, 7);
    g.stroke();
    g.fillRect(-2.5, -3, 5, 23);
    g.fillRect(-12, 0, 24, 5);
  },
  (g) => {
    g.beginPath();
    g.moveTo(-15, 4);
    g.quadraticCurveTo(-6, -14, 6, -12);
    g.arc(8, -13, 5, 3, 7.5);
    g.lineTo(18, -11);
    g.lineTo(11, -7);
    g.quadraticCurveTo(10, 8, -3, 9);
    g.lineTo(-18, 12);
    g.closePath();
    g.fill();
    g.fillRect(-1, 8, 2.5, 11);
    g.fillRect(-4, 18, 10, 2.5);
  },
  (g) => {
    for (const y of [-7, 0, 7]) {
      g.beginPath();
      for (let x = -17; x <= 17; x += 5.6) g.lineTo(x, y + ((Math.round((x + 17) / 5.6) % 2) * 5 - 2));
      g.stroke();
    }
  },
  (g) => {
    g.beginPath();
    g.moveTo(0, 19);
    g.lineTo(0, -4);
    g.quadraticCurveTo(9, -12, 2, -20);
    g.quadraticCurveTo(-9, -8, 0, -2);
    g.fill();
    g.stroke();
  },
  (g) => {
    g.beginPath();
    g.arc(0, 0, 12, 0, 7);
    g.stroke();
    g.beginPath();
    g.arc(0, 0, 4, 0, 7);
    g.fill();
  },
  (g) => {
    g.beginPath();
    g.moveTo(-17, 10);
    g.bezierCurveTo(-8, 2, -6, 16, 2, 8);
    g.bezierCurveTo(8, 2, 4, -6, 9, -13);
    g.lineTo(15, -12);
    g.stroke();
  },
  (g) => {
    g.beginPath();
    g.ellipse(0, 2, 9, 12, 0, 0, 7);
    g.fill();
    g.beginPath();
    g.arc(0, -13, 6, 0, 7);
    g.fill();
    for (const s of [-1, 1])
      for (const y of [-4, 3, 10]) {
        g.beginPath();
        g.moveTo(s * 8, y);
        g.lineTo(s * 17, y + (y < 0 ? -6 : 4));
        g.stroke();
      }
  },
  (g) => {
    g.beginPath();
    g.arc(0, 4, 14, Math.PI, 0);
    g.closePath();
    g.fill();
  },
  (g) => {
    g.beginPath();
    g.moveTo(-16, 12);
    g.lineTo(0, -15);
    g.lineTo(16, 12);
    g.closePath();
    g.stroke();
  },
  (g) => {
    g.beginPath();
    g.moveTo(-8, 20);
    g.lineTo(-8, -6);
    g.arc(-2, -6, 6, Math.PI, 0);
    g.stroke();
    g.fillRect(8, -18, 3.5, 38);
    g.beginPath();
    g.moveTo(9, -18);
    g.lineTo(19, -12);
    g.lineTo(9, -7);
    g.fill();
  },
  (g) => {
    g.beginPath();
    g.moveTo(-16, -3);
    g.lineTo(16, -3);
    g.quadraticCurveTo(12, 11, 0, 11);
    g.quadraticCurveTo(-12, 11, -16, -3);
    g.fill();
  },
];
const PAINTS = ['#b0472a', '#1f5d86', '#c58a2c', '#2c7a5e', '#3a2a1c'];

/** A walking god, in the old way: head and legs to the side, shoulders to the front. */
function god(g, x, y, s, head, skin, kilt) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const fill = (c, draw) => {
    g.fillStyle = c;
    g.beginPath();
    draw();
    g.fill();
  };
  fill(skin, () => {
    g.moveTo(-10, 0);
    g.lineTo(-3, -62);
    g.lineTo(10, -62);
    g.lineTo(0, 0);
    g.lineTo(9, 3);
    g.lineTo(-10, 3);
  });
  fill(skin, () => {
    g.moveTo(16, 0);
    g.lineTo(6, -62);
    g.lineTo(19, -62);
    g.lineTo(26, 0);
    g.lineTo(36, 3);
    g.lineTo(16, 3);
  });
  fill(kilt, () => {
    g.moveTo(-9, -44);
    g.lineTo(-2, -88);
    g.lineTo(18, -88);
    g.lineTo(32, -42);
  });
  fill(skin, () => {
    g.moveTo(-2, -88);
    g.lineTo(-20, -128);
    g.lineTo(34, -128);
    g.lineTo(18, -88);
  });
  fill('#c58a2c', () => {
    g.ellipse(7, -126, 22, 9, 0, 0, Math.PI);
  });
  g.strokeStyle = skin;
  g.lineWidth = 7;
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(33, -125);
  g.lineTo(42, -100);
  g.lineTo(62, -104);
  g.stroke();
  g.beginPath();
  g.moveTo(-18, -125);
  g.lineTo(-25, -98);
  g.lineTo(-20, -70);
  g.stroke();
  g.strokeStyle = '#c58a2c';
  g.lineWidth = 3.5;
  g.beginPath();
  g.moveTo(62, 2);
  g.lineTo(62, -142);
  g.lineTo(70, -150);
  g.stroke();
  const hair = '#1f5d86';
  fill(hair, () => {
    g.moveTo(-6, -126);
    g.lineTo(-6, -152);
    g.quadraticCurveTo(6, -168, 16, -152);
    g.lineTo(14, -126);
  });
  if (head === 0)
    fill('#241a16', () => {
      g.moveTo(-4, -148);
      g.lineTo(-3, -180);
      g.lineTo(5, -162);
      g.lineTo(9, -180);
      g.lineTo(13, -160);
      g.lineTo(38, -149);
      g.lineTo(36, -143);
      g.lineTo(10, -138);
    });
  else if (head === 1) {
    fill('#6a4a26', () => {
      g.arc(6, -152, 12, 0, 7);
    });
    fill('#c58a2c', () => {
      g.moveTo(16, -157);
      g.quadraticCurveTo(30, -154, 25, -142);
      g.lineTo(15, -147);
    });
    fill('#b0472a', () => {
      g.arc(5, -176, 11, 0, 7);
    });
  } else if (head === 2) {
    fill('#dfe3d6', () => {
      g.arc(6, -152, 10, 0, 7);
    });
    g.strokeStyle = '#2a211a';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(14, -152);
    g.quadraticCurveTo(34, -152, 40, -130);
    g.stroke();
  } else {
    fill(skin, () => {
      g.moveTo(-3, -140);
      g.lineTo(0, -162);
      g.lineTo(16, -162);
      g.lineTo(21, -150);
      g.lineTo(15, -138);
    });
    fill('#dfe3d6', () => {
      g.moveTo(-4, -158);
      g.lineTo(-6, -196);
      g.quadraticCurveTo(4, -206, 8, -194);
      g.lineTo(17, -160);
    });
  }
  g.restore();
}

function inscriptions(seed, withGods) {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 1024;
  const g = c.getContext('2d');
  const rand = seeded(seed);
  g.fillStyle = '#000';
  g.fillRect(0, 0, 2048, 1024);
  const sign = (x, y, s, color) => {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.strokeStyle = g.fillStyle = color;
    g.lineWidth = 3.4;
    g.lineCap = 'round';
    SIGNS[Math.floor(rand() * SIGNS.length)](g);
    g.restore();
  };
  const line = (y, h, color) => {
    g.fillStyle = color;
    g.fillRect(0, y, 2048, h);
  };
  for (const y of [18, 150, 838, 1000]) {
    line(y, 5, '#c58a2c');
    line(y + 9, 4, '#1f5d86');
  }
  for (let x = 40; x < 2048; x += 62) {
    sign(x, 92, 1.25, PAINTS[Math.floor(rand() * 5)]);
    sign(x, 924, 1.35, PAINTS[Math.floor(rand() * 5)]);
  }
  for (let x = 0; x < 2048; x += 256) {
    if (withGods) {
      god(
        g,
        x + 92,
        800,
        2.9,
        Math.floor(x / 256) % 4,
        ['#3a2a1c', '#8a4424', '#8a4424', '#2c6a58'][Math.floor(x / 256) % 4],
        '#dcd2b4',
      );
      for (let y = 220; y < 560; y += 50) sign(x + 228, y, 0.92, PAINTS[Math.floor(rand() * 5)]);
      g.fillStyle = '#c58a2c';
      g.fillRect(x + 252, 180, 3, 640);
    } else {
      for (let k = 0; k < 4; k++) {
        g.fillStyle = '#c58a2c';
        g.fillRect(x + k * 64, 180, 2.5, 640);
        for (let y = 222; y < 810; y += 56) sign(x + k * 64 + 33, y, 1.1, PAINTS[Math.floor(rand() * 5)]);
      }
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 8;
  return map;
}

const SANDSTONE =
  'vec3 b=blocks(uv,vec2(1.18,.62));float j=smoothstep(.0,.014,b.x);float g=fb(vW*2.4);col=mix(vec3(.110,.078,.048),vec3(.225,.170,.110),g*.7+b.y*.35);col*=mix(.28,1.,j)*(.74+.45*fb(vW*15.));H=j*.012+fb(vW*9.)*.007+fb(vW*44.)*.0016+b.z*.005;rough=.90;';

/** Sandstone with the writing cut into it. `place` turns the wall's own (u, v) into the drawing's. */
function carved(map, place) {
  const m = surface(
    `${SANDSTONE}vec2 q=${place};if(q.y>0.&&q.y<1.){vec2 e=vec2(1./2048.,1./1024.)*1.6;vec3 t=texture2D(tSigns,q).rgb;float a=max(t.r,max(t.g,t.b));float cut=smoothstep(.06,.22,a);float worn=smoothstep(.34,.60,fb(vW*3.1+7.));col=mix(col,mix(col*.62,t*t*.62+col*.10,worn),cut*j);H-=cut*.0062;rough=mix(rough,.72,cut);}`,
    { helpers: 'uniform sampler2D tSigns;' },
  );
  const build = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    build(s);
    s.uniforms.tSigns = { value: map };
  };
  return m;
}

const PLAIN = surface(SANDSTONE);
const FLOOR = surface(
  'vec3 b=blocks(vW.xz,vec2(1.3,1.3));float j=smoothstep(.0,.016,b.x);col=mix(vec3(.130,.088,.050),vec3(.245,.175,.105),b.y*.5+fb(vW*2.)*.6)*mix(.3,1.,j)*(.75+.4*fb(vW*13.));H=j*.008+fb(vW*9.)*.004;rough=.72;',
);
const GRANITE = surface(
  'float s=vn(vW*120.),g=fb(vW*9.);col=mix(vec3(.035,.032,.034),vec3(.115,.088,.078),smoothstep(.45,.8,s)*.7+g*.3);H=fb(vW*40.)*.0008;rough=.30+.25*g;',
);
const GOLDEN = surface(
  'float t=fb(vW*30.);col=mix(vec3(.80,.52,.15),vec3(.30,.17,.05),smoothstep(.50,.80,t));rough=.25+.3*t;H=fb(vW*90.)*.0008;',
  { metalness: 0.9 },
);
const CLAY = surface(
  'float a=vP.y*9.;float band=step(.72,fract(a));col=mix(vec3(.33,.155,.075),vec3(.045,.07,.10),band*step(.4,h31(vec3(floor(a),1.,2.))))*(.7+.5*fb(vW*14.));H=fb(vW*30.)*.0015;rough=.75;',
);
const COLUMN =
  surface(`float a=atan(vP.z,vP.x);float y=vP.y;float flute=abs(sin(a*8.));float g=fb(vW*3.);col=mix(vec3(.130,.092,.056),vec3(.245,.185,.118),g);float band=step(.50,y)*step(y,.56)+step(2.28,y)*step(y,2.56);float k=mod(floor((y-2.28)/.056),4.);vec3 c=k<.5?vec3(.30,.07,.035):k<1.5?vec3(.50,.34,.12):k<2.5?vec3(.03,.12,.20):vec3(.05,.20,.15);col=mix(col,c,band*smoothstep(.3,.5,fb(vW*5.))*.85);
  float leaf=step(2.62,y)*smoothstep(.1,.0,abs(fract(a*2.546)-.5)-.28*(1.-smoothstep(2.62,3.05,y)*.6));col=mix(col,vec3(.05,.17,.11),leaf*.7*smoothstep(.3,.55,fb(vW*6.+2.)));col*=.72+.45*fb(vW*14.);H=flute*.010*step(.56,y)*step(y,2.28)+fb(vW*20.)*.003;rough=.86;`);

const SAND = `float g=fb(vW*3.),f=vn(vW*420.);col=mix(vec3(.245,.172,.096),vec3(.400,.295,.170),g)*(.80+.35*f);float rp=sin((vW.x*.75+vW.z*1.1+fb(vec3(vW.xz*1.3,1.))*1.5)*42.);H=rp*.0032*smoothstep(.25,.6,vn(vec3(vW.xz*.9,4.)))+f*.0014+fb(vW*30.)*.0022;float sp=step(.9975,h31(floor(vW*380.)));rough=mix(.95,.25,sp);col+=sp*vec3(.5,.4,.25);`;

const jackalMats = {
  stone: paint(
    { clearcoat: 0.5, clearcoatRoughness: 0.25 },
    'float g=fb(vL*16.);col=mix(vec3(.011,.011,.013),vec3(.034,.032,.034),g);H=fb(vL*50.)*.0009;rough=.26+.2*g;',
  ),
  gold: paint(
    { metalness: 0.9 },
    'float t=fb(vW*40.);col=mix(vec3(.80,.52,.15),vec3(.35,.20,.06),smoothstep(.5,.8,t));rough=.25+.3*t;',
  ),
};

// The lid's paint: gold, with the king's striped cloth, his eyes, a collar, wings and bands of writing.
const lidMats = {
  lid: paint(
    { metalness: 0.62, clearcoat: 0.25, clearcoatRoughness: 0.3 },
    `vec3 gold=mix(vec3(.80,.52,.15),vec3(.38,.22,.07),smoothstep(.42,.78,fb(vL*22.)));vec3 lapis=vec3(.014,.050,.215),red=vec3(.36,.045,.022),teal=vec3(.015,.20,.19);col=gold;rough=.28;float ax=abs(vL.x),y=vL.y;
    vec2 f=vec2(ax,y-1.775);bool mask=ax<.083&&f.y>-.118&&f.y<.088&&vL.z>.115;
    if(y>1.50&&!mask){float st=step(.5,fract(y*23.+ax*6.*step(1.79,y)));if(ax>.045||y>1.80){col=mix(gold,lapis,st*step(1.52,y));}}
    if(mask){float e=length((f-vec2(.034,.014))*vec2(1.,1.9));col=mix(col,vec3(.75,.72,.62),smoothstep(.022,.019,e));col=mix(col,vec3(.008),smoothstep(.0095,.0075,length(f-vec2(.034,.014))));float k=smoothstep(.0055,.0035,abs(e-.0235))+smoothstep(.0045,.0025,abs(f.y-.010))*step(.054,ax)*step(ax,.082)+smoothstep(.006,.004,abs(f.y-.040+.25*(ax-.03)*(ax-.03)*40.))*step(.012,ax)*step(ax,.062);col=mix(col,lapis*.5,clamp(k,0.,1.));}
    if(y<1.50&&y>1.335){float r=length(vec2(vL.x,(y-1.60)*1.0));float row=fract(r*26.),id=mod(floor(r*26.),4.);if(r<.30){vec3 c=id<.5?gold:id<1.5?lapis:id<2.5?red:teal;float bd=step(.16,row);col=mix(gold*.5,c,bd);}}
    if(y<1.13&&y>.80){float w=(1.13-y)/.33;float q=fract((y*15.)+ax*9.);float u=fract(ax*26.+floor(y*15.+ax*9.)*.5);float feather=smoothstep(.48,.36,length(vec2(u-.5,q-.35)));vec3 c=mod(floor(y*15.+ax*9.),3.)<.5?lapis:mod(floor(y*15.+ax*9.),3.)<1.5?teal:red;col=mix(gold*.6,c,feather*step(.03,ax));}
    if(y<.78&&y>.13){float cx=smoothstep(.040,.037,ax);col=mix(mix(gold,lapis,step(.5,fract(y*5.5))*step(.055,ax)*.9),gold,cx);vec2 s=vec2(vL.x*26.+.5,y*19.);float sg=step(.42,vn(vec3(s*3.1,2.)))*step(.18,fract(s.y))*step(fract(s.y),.82)*step(.2,s.x)*step(s.x,.8);col=mix(col,lapis*.6,cx*sg);}
    float chip=smoothstep(.66,.72,fb(vL*13.+5.));col=mix(col,vec3(.16,.095,.05),chip);rough=mix(rough,.85,chip);H=fb(vL*60.)*.0009-chip*.0014;col=mix(col*.25,col,smoothstep(.05,.55,vAO));`,
  ),
};

export async function tomb() {
  const group = new THREE.Group();
  const add = (shape, paintWith, { cast = true, to = group } = {}) => {
    const mesh = new THREE.Mesh(shape, paintWith);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    to.add(mesh);
    return mesh;
  };
  const gods = inscriptions(3, true);
  const words = inscriptions(8, false);

  add(new THREE.PlaneGeometry(10, 12).rotateX(-Math.PI / 2).translate(0, 0, 1.5), FLOOR, { cast: false });
  add(new THREE.PlaneGeometry(10, HIGH + 0.2).translate(0, HIGH / 2, BACK), carved(gods, 'vec2(vW.x/5.6+.5,(vW.y-.55)/2.95)'), {
    cast: false,
  });
  for (const side of [-1, 1])
    add(
      new THREE.PlaneGeometry(12, HIGH + 0.2).rotateY((-side * Math.PI) / 2).translate(side * 3.7, HIGH / 2, 1.5),
      carved(words, 'vec2(vW.z/5.6,(vW.y-.55)/2.95)'),
      { cast: false },
    );

  // the roof, and the shaft the light comes down
  const S = { x: 0.35, z: -1.5, w: 0.62 };
  const roof = new THREE.Shape(
    [
      [-5, -7.5],
      [5, -7.5],
      [5, 4.5],
      [-5, 4.5],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  );
  roof.holes.push(
    new THREE.Path(
      [
        [S.x - S.w, -S.z - S.w],
        [S.x + S.w, -S.z - S.w],
        [S.x + S.w, -S.z + S.w],
        [S.x - S.w, -S.z + S.w],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
    ),
  );
  add(new THREE.ExtrudeGeometry(roof, { depth: 0.3, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, HIGH, 0), PLAIN);
  const beams = [];
  for (const z of [-3.1, 0.35, 2.6]) beams.push(box(10, 0.36, 0.5, 0, HIGH - 0.18, z));
  add(merged(beams), PLAIN);
  // four spouts in the roof's edge: this is where the sand comes from
  const spouts = [
    [-1.55, -2.35],
    [1.95, -1.9],
    [-1.9, -0.15],
    [1.5, 0.3],
  ];
  add(merged(spouts.map(([x, z]) => box(0.42, 0.2, 0.42, x, HIGH - 0.06, z))), GRANITE);

  const pillar = lathe(
    [
      [0, 0],
      [0.36, 0],
      [0.36, 0.14],
      [0.3, 0.18],
      [0.255, 0.24],
      [0.285, 0.55],
      [0.275, 1.5],
      [0.235, 2.56],
      [0.25, 2.62],
      [0.33, 2.85],
      [0.47, 3.08],
      [0.49, 3.12],
      [0.4, 3.14],
      [0.3, 3.14],
      [0, 3.14],
    ],
    56,
  );
  const pillars = new THREE.Group();
  group.add(pillars);
  for (const [x, z] of [
    [-2.35, -2.7],
    [2.35, -2.7],
    [-2.5, 0.75],
    [2.5, 0.75],
  ]) {
    const p = add(pillar, COLUMN, { to: pillars });
    p.position.set(x, 0, z);
    add(box(0.66, 0.45, 0.66, x, 3.36, z), PLAIN, { to: pillars });
  }

  // the coffin, upright in its niche at the head of three steps
  add(
    merged([box(2.5, 0.14, 1.5, 0, 0.07, -3.15), box(2.0, 0.14, 1.15, 0, 0.21, -3.28), box(1.5, 0.14, 0.85, 0, 0.35, -3.4)]),
    GRANITE,
  );
  const coffin = new THREE.Group();
  coffin.position.set(0, 0.42, -3.42);
  group.add(coffin);
  const half = (y) => {
    const s = (a, b, v) => {
      const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    return (
      0.215 +
      0.115 * s(0, 1.3, y) -
      0.15 * s(1.44, 1.66, y) +
      0.035 * s(1.62, 1.78, y) -
      0.1 * s(1.92, 2.12, y) +
      0.035 * s(0.2, 0, y)
    );
  };
  const outline = (grow, from, to) => {
    const right = [];
    for (let k = 0; k <= 48; k++) {
      const y = from + ((to - from) * k) / 48;
      right.push([half(y) + grow - 0.07 * Math.max(0, (k - 44) / 4) ** 2, y]);
    }
    return [...right, ...right.map(([x, y]) => [-x, y]).reverse()].map(([x, y]) => new THREE.Vector2(x, y));
  };
  const shell = new THREE.Shape(outline(0.045, -0.02, 2.16));
  shell.holes.push(new THREE.Path(outline(-0.03, 0.06, 2.08)));
  add(
    new THREE.ExtrudeGeometry(shell, {
      depth: 0.36,
      bevelEnabled: true,
      bevelSize: 0.012,
      bevelThickness: 0.012,
      bevelSegments: 2,
    }).translate(0, 0, -0.38),
    GOLDEN,
    { to: coffin },
  );
  const INSIDE = surface('col=vec3(.030,.020,.016)*(.5+.8*fb(vW*9.));rough=.9;');
  add(
    new THREE.ExtrudeGeometry(new THREE.Shape(outline(0.03, 0, 2.14)), { depth: 0.02, bevelEnabled: false }).translate(
      0,
      0,
      -0.4,
    ),
    INSIDE,
    { to: coffin },
  );
  const lid = figure(await loadSculpt('coffin'), lidMats);
  coffin.add(lid);

  const dog = await loadSculpt('jackal');
  for (const side of [-1, 1]) {
    const plinth = new THREE.Group();
    plinth.position.set(side * 1.62, 0, -2.25);
    plinth.rotation.y = -side * 0.28;
    group.add(plinth);
    add(
      merged([box(0.62, 0.62, 1.5, 0, 0.31, 0), box(0.72, 0.07, 1.6, 0, 0.655, 0), box(0.72, 0.08, 1.6, 0, 0.04, 0)]),
      carvedBlock(words),
      { to: plinth },
    );
    const j = figure(dog, jackalMats);
    j.position.y = 0.69;
    plinth.add(j);
  }

  // fire bowls on tall stands
  const fires = [
    [-1.05, -1.95],
    [1.1, -2.0],
    [-2.75, 1.7],
    [2.75, 1.5],
  ].map(([x, z]) => {
    const f = new THREE.Group();
    f.position.set(x, 0, z);
    group.add(f);
    add(
      lathe(
        [
          [0, 0],
          [0.17, 0],
          [0.17, 0.03],
          [0.06, 0.07],
          [0.028, 0.16],
          [0.024, 1.05],
          [0.05, 1.09],
          [0.026, 1.13],
          [0.05, 1.18],
          [0.2, 1.27],
          [0.245, 1.36],
          [0.235, 1.37],
          [0.18, 1.29],
          [0, 1.26],
        ],
        36,
      ),
      GOLDEN,
      { to: f },
    );
    const blaze = [];
    for (let k = 0; k < 7; k++) {
      const a = k * 2.4;
      const fl = flame();
      const r = k ? 0.085 : 0;
      fl.position.set(Math.cos(a) * r, 1.29, Math.sin(a) * r);
      const size = k ? 1.9 : 2.9; // the flame always faces the eye, so its size is in its shape
      for (const q of fl.children) q.geometry.scale(size, size, 1);
      f.add(fl);
      blaze.push(fl);
    }
    const light = new THREE.PointLight(0xff9a45, 6, 8, 2);
    light.position.set(0, 1.62, 0.05);
    f.add(light);
    return { f, blaze, light };
  });

  // grave goods
  const goods = new THREE.Group();
  group.add(goods);
  const jar = (s, k) =>
    lathe(
      [
        [
          [0, 0],
          [0.09, 0],
          [0.17, 0.16],
          [0.19, 0.3],
          [0.13, 0.44],
          [0.075, 0.5],
          [0.1, 0.56],
          [0.08, 0.56],
          [0.06, 0.5],
          [0, 0.48],
        ],
        [
          [0, 0],
          [0.07, 0],
          [0.12, 0.2],
          [0.13, 0.42],
          [0.07, 0.56],
          [0.05, 0.66],
          [0.085, 0.7],
          [0.06, 0.7],
          [0, 0.66],
        ],
      ][k].map(([a, b]) => [a * s, b * s]),
      36,
    );
  for (const [x, z, s, k] of [
    [-2.95, -1.75, 1.15, 0],
    [-2.6, -1.35, 0.85, 1],
    [-3.05, -1.0, 1, 1],
    [2.95, -1.7, 1.2, 1],
    [2.55, -1.3, 0.8, 0],
    [3.1, -1.05, 0.95, 0],
    [-1.75, 1.0, 0.8, 1],
  ])
    add(jar(s, k), CLAY, { to: goods }).position.set(x, 0, z);
  add(merged([box(0.62, 0.3, 0.4, 0, 0.15, 0), box(0.66, 0.05, 0.44, 0, 0.325, 0)]), GOLDEN, { to: goods }).position.set(
    1.95,
    0,
    0.55,
  );

  // sand: a sheet that rises and heaps under each spout, and the falls that feed it
  const sand = new Dunes(spouts);
  group.add(sand.mesh);
  const falls = spouts.map(([x, z], i) => {
    const f = sandfall(i);
    f.position.set(x, HIGH - 0.16, z);
    group.add(f);
    return f;
  });

  // what the priest carries
  const staff = new THREE.Group();
  const hook = [];
  hook.push(new THREE.CylinderGeometry(0.0125, 0.0125, 1.72, 12).translate(0, 0.14, 0));
  hook.push(
    new THREE.TorusGeometry(0.052, 0.0135, 10, 30).scale(0.82, 1.25, 1).translate(0, 1.125, 0),
    box(0.2, 0.026, 0.024, 0, 1.035, 0),
    new THREE.SphereGeometry(0.022, 14, 10).translate(0, 0.99, 0),
  );
  add(merged(hook), GOLDEN, { to: staff });
  group.add(staff);
  return { group, coffin, lid, fires, sand, falls, staff, shaft: S, spouts };
}

/** The plinths' stone: the same writing, in each block's own coordinates. */
function carvedBlock(map) {
  const m = surface(
    `col=vec3(.050,.046,.046)*(.7+.6*fb(vW*9.));vec3 a=abs(vWN);vec2 p=abs(a.y)>.6?vec2(0.,9.):(abs(vP.x)>.305?vP.zy:vP.xy);vec2 q=vec2(p.x/3.2+.3,(p.y-.06)/1.9+.26);float cut=0.;if(p.y<.60&&p.y>.1){vec3 t=texture2D(tSigns,q).rgb;cut=smoothstep(.06,.22,max(t.r,max(t.g,t.b)));col=mix(col,vec3(.52,.33,.10),cut*.85);}H=fb(vW*40.)*.0008-cut*.003;rough=mix(.38,.35,cut);`,
    { helpers: 'uniform sampler2D tSigns;' },
  );
  const build = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    build(s);
    s.uniforms.tSigns = { value: map };
  };
  return m;
}

/** The sand on the floor: a height for every point, from how much has come down and where. */
class Dunes {
  constructor(spouts) {
    this.spouts = spouts;
    const shape = new THREE.PlaneGeometry(7.6, 8.6, 190, 210).rotateX(-Math.PI / 2).translate(0, 0, 0.35);
    this.mesh = new THREE.Mesh(shape, surface(SAND));
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = true;
  }

  heightAt(x, z, { level, heaps, hollow }) {
    let y =
      level + 0.05 * Math.sin(x * 1.7 + z * 0.9) + 0.035 * Math.sin(x * 3.9 - z * 2.3 + 1) + 0.012 * Math.sin(x * 9 + z * 7);
    this.spouts.forEach(([sx, sz], i) => {
      const d = Math.hypot(x - sx, z - sz);
      y += Math.max(0, heaps[i] - d * 0.62) * 0.9 + heaps[i] * 0.12 * Math.exp(-d * d);
    });
    // heaped a little against whoever stands in it, dished before him
    for (const [hx, hz, r, lift] of hollow ?? []) {
      const d = Math.hypot(x - hx, z - hz) / r;
      y += lift * Math.exp(-((d - 1) ** 2) * 5);
    }
    return y;
  }

  /** @param {{ level: number, heaps: number[], hollow?: number[][] }} how */
  pour(how) {
    const p = this.mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, this.heightAt(p.getX(i), p.getZ(i), how));
    p.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
    this.mesh.geometry.computeBoundingSphere();
  }
}

/** A column of falling sand: streaks that never repeat, looser toward the floor, with grains flying off it. */
function sandfall(seed) {
  const g = new THREE.Group();
  const shared = { uT: time, uS: { value: seed * 7.3 }, uDrop: { value: 3.7 } };
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: shared,
    vertexShader:
      'uniform float uDrop;varying vec2 v;varying vec3 n,e;void main(){v=uv;float d=1.-uv.y;vec3 p=position;p.xz*=.045+.045*d;p.y=-d*uDrop;vec4 m=modelViewMatrix*vec4(p,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader: `varying vec2 v;varying vec3 n,e;uniform float uT,uS,uDrop;${NOISE}void main(){float d=(1.-v.y)*uDrop;float a=v.x*6.2832;float fall=d*.55-uT*(1.6+.25*d);float s=fb(vec3(cos(a)*5.+uS,sin(a)*5.,fall*1.3));float t=vn(vec3(cos(a)*16.,sin(a)*16.+uS,fall*5.));float rim=abs(dot(normalize(n),normalize(e)));float k=smoothstep(.16,.46,s*.75+t*.35)*smoothstep(.05,.45,rim);vec3 c=mix(vec3(.26,.155,.065),vec3(.78,.55,.29),s*.7+t*.4);float lane=smoothstep(.30,.72,vn(vec3(cos(a)*3.+uS,sin(a)*3.,fall*2.6))*.6+vn(vec3(cos(a)*8.,sin(a)*8.+uS,fall*1.1))*.4);gl_FragColor=vec4(c*vec3(.42,.36,.27)*(.55+.75*lane),k*(.35+.6*lane)*smoothstep(0.,.45,uDrop-d));}`,
  });
  const column = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 28, 40, true), m);
  column.frustumCulled = false; // the shader stretches it far past its own shape
  g.add(column);
  const n = 700;
  const grains = new THREE.BufferGeometry();
  grains.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array(n * 3).map(() => Math.random()),
      3,
    ),
  );
  const dots = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: shared,
    vertexShader:
      'uniform float uT,uDrop;varying float a;void main(){vec3 s=position;float t=fract(s.x+uT*(.42+.2*s.y));float w=s.z*6.2832*7.;vec3 p;if(s.y>.35){float f=t*t*.55+t*.45;p=vec3(cos(w),0.,sin(w))*(.05+.13*fract(s.z*31.)*(.3+f));p.y=-f*uDrop;a=.85;}else{float q=t;float r=.10+.75*q*(.3+fract(s.z*17.));p=vec3(cos(w)*r,-uDrop+.34*q*(1.-q)*4.*(.25+fract(s.z*23.)),sin(w)*r);a=(1.-q)*.55;}vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=(3.+4.*fract(s.y*29.))/max(.5,-m.z)*1.6;gl_Position=projectionMatrix*m;}',
    fragmentShader:
      'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.40,.28,.15),a*smoothstep(.5,.2,d));}',
  });
  const cloud = new THREE.Points(grains, dots);
  cloud.frustumCulled = false;
  g.add(cloud);
  g.userData.drop = shared.uDrop;
  return g;
}

function seeded(s) {
  let r = s * 7919;
  return () => (r = (r * 16807) % 2147483647) / 2147483647;
}
