// What the werewolf is made of, and his coat.
import * as THREE from '../../vendor/three/three.mjs';
import { paint, time } from './paint.mjs';
const HIDE = `float fl=length(vL);float m1=fb(vW*9.),m2=fb(vW*38.);col=mix(vec3(.060,.064,.078),vec3(.115,.118,.135),m1);col=mix(col,vec3(.045,.040,.046),smoothstep(.5,.75,m2)*.6);H=(m2*.0024+fb(vW*130.)*.0011);float vein=abs(vn(vW*22.)-.5);H+=smoothstep(.05,.0,vein)*.0011;rough=.58;col*=mix(.55,1.,smoothstep(.09,.01,fl));`;
export const wolfMats = {
  body: paint({ sheen: 0.4, sheenColor: new THREE.Color(0.1, 0.12, 0.18), sheenRoughness: 0.5 }, HIDE),
  paws: paint({}, HIDE + 'col*=.75;'),
  head: paint({}, HIDE.replace(/float vein.*?0011;/, '') + 'col*=.42;rough=mix(.42,.7,smoothstep(.0,.012,fl));'),
  eyes: paint(
    { roughness: 0.08, clearcoat: 1 },
    `vec3 c=vec3(sign(vL.x)*.0425,.0185,.0800);vec3 q=(vL-c)/.0165;vec3 f=normalize(vec3(sign(vL.x)*.30,.03,1.));float r=acos(clamp(dot(normalize(q),f),-1.,1.));col=vec3(.02);float ir=smoothstep(.62,.54,r);vec3 am=mix(vec3(1.,.60,.08),vec3(.75,.22,.01),smoothstep(.2,.6,r));col=mix(col,am,ir);glow=ir*am*1.6;float pu=smoothstep(.22,.17,r);col*=1.-pu;glow*=1.-pu;`,
  ),
  teeth: paint({ roughness: 0.22, clearcoat: 0.7 }, `col=mix(vec3(.70,.60,.42),vec3(.42,.30,.16),vn(vL*120.)*.6);`),
  mouth: paint(
    { roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.2 },
    `col=mix(vec3(.10,.012,.018),vec3(.24,.05,.06),smoothstep(-.06,-.02,vL.y)*.4+.3*vn(vL*60.));H=vn(vL*260.)*.0006;`,
  ),
  claws: paint({ roughness: 0.25, clearcoat: 0.6 }, `col=vec3(.020,.018,.020);H=vn(vW*300.)*.0005;`),
};
// hair: tens of thousands of tapering strands, rooted in the skin and lying the way each part says
const WOLF = { parts: /body|head|paws/, dark: 'vec3(.014,.015,.021)', mid: 'vec3(.044,.052,.080)', light: 'vec3(.150,.175,.245)', width: 1 };

export function fur(geos, count, { parts, dark, mid, light, width } = WOLF) {
  let r = 7919;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const src = geos.filter((g) => parts.test(g.name)),
    tris = [];
  let area = 0;
  const a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    c = new THREE.Vector3();
  for (const g of src) {
    const p = g.attributes.position,
      l = g.attributes.loc,
      I = g.index.array;
    const dens = /head/.test(g.name) ? 2.6 : /paws/.test(g.name) ? 0.9 : 1;
    for (let i = 0; i < I.length; i += 3) {
      a.fromBufferAttribute(p, I[i]);
      b.fromBufferAttribute(p, I[i + 1]);
      c.fromBufferAttribute(p, I[i + 2]);
      const ln = Math.hypot(l.getX(I[i]), l.getY(I[i]), l.getZ(I[i]));
      const s = b.sub(a).cross(c.sub(a)).length() * dens * (ln < 0.0075 ? 0 : 1) * (0.45 + Math.min(1, ln / 0.07));
      if (s > 0) {
        area += s;
        tris.push([area, g, I[i], I[i + 1], I[i + 2]]);
      }
    }
  }
  const R = new Float32Array(count * 3),
    N = new Float32Array(count * 3),
    D = new Float32Array(count * 4),
    A = new Float32Array(count);
  let k = 0;
  const step = area / count;
  let at = step * rnd();
  for (const t of tris)
    while (at < t[0] && k < count) {
      at += step;
      let u = rnd(),
        v = rnd();
      if (u + v > 1) {
        u = 1 - u;
        v = 1 - v;
      }
      const w = 1 - u - v,
        [, g, i0, i1, i2] = t,
        mix = (at, j) => at.array[i0 * 3 + j] * w + at.array[i1 * 3 + j] * u + at.array[i2 * 3 + j] * v;
      for (let j = 0; j < 3; j++) {
        R[k * 3 + j] = mix(g.attributes.position, j);
        N[k * 3 + j] = mix(g.attributes.normal, j);
        D[k * 4 + j] = mix(g.attributes.loc, j);
      }
      A[k] = g.attributes.ao.array[i0];
      D[k * 4 + 3] = rnd();
      k++;
    }
  const S = 4,
    pos = [],
    idx = [];
  for (let i = 0; i <= S; i++) pos.push(-1, i / S, 0, 1, i / S, 0);
  for (let i = 0; i < S; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const g = new THREE.InstancedBufferGeometry();
  g.instanceCount = k;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(0.577), 3));
  g.setIndex(idx);
  g.setAttribute('iR', new THREE.InstancedBufferAttribute(R, 3));
  g.setAttribute('iN', new THREE.InstancedBufferAttribute(N, 3));
  g.setAttribute('iD', new THREE.InstancedBufferAttribute(D, 4));
  g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 1));
  const VS = `attribute vec3 iR;attribute vec3 iN;attribute vec4 iD;attribute float iA;uniform float uT;varying float vT;varying float vAO;varying float vRn;vec3 hairAt(float t){vec3 n=normalize(iN);vec3 c=iD.xyz;float L=length(c)*(.65+.7*iD.w);vec3 d=c/max(length(c),1e-4);d=normalize(d-n*dot(d,n)*.8);float h1=fract(iD.w*57.3)-.5,h2=fract(iD.w*131.7)-.5;vec3 sd=cross(d,n);float cl=sin(dot(iR,vec3(61.,43.,57.)))*.5;d=normalize(d+sd*(h1*.55+cl*.35)+n*h2*.25);vec3 p=iR+n*(L*.50*t*(1.-.45*t))+d*(L*t*(.55+.45*t))-vec3(0.,1.,0.)*L*.22*t*t;p+=sd*sin(uT*1.3+iR.y*5.+iD.w*3.)*L*.03*t*t;return p;}`;
  const begin = `vT=position.y;vAO=iA;vRn=iD.w;vec3 hp=hairAt(position.y),hq=hairAt(position.y+.05);vec3 tg=normalize(hq-hp);vec3 vw=normalize((inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz-hp);vec3 sdw=normalize(cross(tg,vw));float wd=${width.toFixed(2)}*min(.00165,.00026+.0190*length(iD.xyz))*(1.-vT*vT*.94);vec3 transformed=hp+sdw*position.x*wd;`;
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.48, side: THREE.DoubleSide, sheen: 0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = time;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + VS)
      .replace(
        '#include <beginnormal_vertex>',
        `vec3 _a=hairAt(position.y),_b=hairAt(position.y+.05);vec3 _t=normalize(_b-_a);vec3 _v=normalize((inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz-_a);vec3 _f=normalize(_v-_t*dot(_v,_t));vec3 objectNormal=normalize(normalize(iN-_t*dot(iN,_t)*.6)*.85+_f*.15+normalize(cross(_t,_v))*position.x*.45);`,
      )
      .replace('#include <begin_vertex>', begin);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vT;varying float vAO;varying float vRn;')
      .replace('#include <color_fragment>', `float gy=fract(vRn*17.3);diffuseColor.rgb=mix(${dark},mix(${mid},${light},gy*gy*gy),vT*(.55+.45*gy));`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace(
        '#include <aomap_fragment>',
        'float oc=mix(vAO,1.,vT*.7)*mix(.35,1.,vT);reflectedLight.indirectDiffuse*=oc;reflectedLight.indirectSpecular*=oc*.5;reflectedLight.directDiffuse*=mix(.4,1.,oc);reflectedLight.directSpecular*=oc*.7;',
      );
  };
  m.customProgramCacheKey = () => `hair${dark}${width}`;
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.name = 'fur';
  return mesh;
}
