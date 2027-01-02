// The stage's paints: one physical material whose colour, gloss and relief come from a shader snippet.
import * as THREE from '../../vendor/three/three.mjs';
export const time = { value: 0 },
  open = { value: 1 },
  glow = { value: 0 },
  watcher = { value: new THREE.Vector3() };
// open: this pose has its mouth open. glow: how much the eyes, or the goggles, shine. watcher: where the Warden's eye hangs.
export const NOISE = `
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return vn(p)*.5+vn(p*2.03+3.1)*.27+vn(p*4.1+7.7)*.15+vn(p*8.3+1.9)*.08;}
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}`;
/** The flood: how high it stands, what colour it is, and how fast it swallows what is under it. */
export const flood = { level: { value: -99 }, deep: { value: new THREE.Color(0x06201f) }, murk: { value: 1.1 } };

// How much water lies between the eye and a point, and the ripples of light it throws on what it covers.
const FLOOD = `uniform float uLevel,uMurk;uniform vec3 uDeep;
vec3 drowned(vec3 c,vec3 p,float t){
  float e=cameraPosition.y,L=length(p-cameraPosition),through=0.;
  if(p.y<uLevel)through=e<uLevel?L:L*(uLevel-p.y)/(e-p.y);else if(e<uLevel)through=L*(uLevel-e)/(p.y-e);
  if(p.y<uLevel){vec2 q=p.xz*2.6+p.y*.6;float a=vn(vec3(q,t*.55)),b=vn(vec3(q*1.7+4.,t*.7+3.));float web=pow(1.-abs(a-b)*1.5,7.);c*=.82+1.5*clamp(web,0.,1.)*exp(-(uLevel-p.y)*.5);}
  else c*=mix(.45,1.,smoothstep(0.,.10,p.y-uLevel+.03*vn(vec3(p.xz*9.,t*.3))));
  vec3 keep=exp(-through*uMurk*vec3(1.55,.72,.80));return mix(uDeep,c,keep);
}`;
const soak = (shader) => {
  shader.uniforms.uLevel = flood.level;
  shader.uniforms.uMurk = flood.murk;
  shader.uniforms.uDeep = flood.deep;
};
const SOAKED = '#include <opaque_fragment>\nif(uLevel>-50.)gl_FragColor.rgb=drowned(gl_FragColor.rgb,vW,uT);';

// one physical material whose colour, gloss and fine relief are painted by a snippet, in the part's own coordinates
export function paint(opts, code, vert = '') {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.6, metalness: 0, ...opts });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = time;
    s.uniforms.uOpen = open;
    s.uniforms.uGlow = glow;
    s.uniforms.uWatcher = watcher;
    soak(s);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec3 loc;attribute float ao;varying vec3 vL;varying float vAO;varying vec3 vW;uniform float uT;' +
          NOISE,
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvL=loc;vAO=ao;' + vert + '\nvW=(modelMatrix*vec4(transformed,1.)).xyz;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vL;varying float vAO;varying vec3 vW;uniform float uT;uniform float uOpen;uniform float uGlow;uniform vec3 uWatcher;' +
          NOISE +
          FLOOD,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
      float H=0.,rough=roughnessFactor,occ=vAO;vec3 col=diffuseColor.rgb,glow=vec3(0.);float face=gl_FrontFacing?1.:-1.;
      ${code}
      diffuseColor.rgb=col;roughnessFactor=clamp(rough,.06,1.);totalEmissiveRadiance+=glow;
      {vec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition);vec3 R1=cross(sy,normal),R2=cross(normal,sx);float det=dot(sx,R1)*(gl_FrontFacing?1.:-1.);float hx=dFdx(H),hy=dFdy(H);vec3 gr=sign(det)*(hx*R1+hy*R2);vec3 nn=abs(det)*normal-gr;if(dot(nn,nn)>0.)normal=normalize(nn);}`,
      )
      .replace(
        '#include <aomap_fragment>',
        `reflectedLight.indirectDiffuse*=occ;reflectedLight.indirectSpecular*=occ*occ;reflectedLight.directDiffuse*=mix(.45,1.,occ);reflectedLight.directSpecular*=mix(.25,1.,occ);`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness;')
      .replace('#include <opaque_fragment>', SOAKED);
  };
  m.customProgramCacheKey = () => code + vert;
  return m;
}
/** Walls, floors and furniture: painted in world coordinates (vW, uv) or in the thing's own (vP). */
export function surface(code, { helpers = '', ...opts } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, ...opts });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = time;
    soak(s);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec3 vWN;varying vec3 vP;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
  vP=position;
  #ifdef USE_INSTANCING
  vW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);
  #else
  vW=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);
  #endif`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vW;varying vec3 vWN;varying vec3 vP;uniform float uT;${NOISE}${FLOOD}${helpers}
  vec3 blocks(vec2 p,vec2 sz){p/=sz;float r=floor(p.y);p.x+=mod(r,2.)*.5+h31(vec3(r,1.,2.))*.25;vec2 c=floor(p),f=fract(p)*sz;vec2 e=min(f,sz-f);return vec3(min(e.x,e.y),h31(vec3(c,3.)),h31(vec3(c,7.)));}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
      float H=0.,rough=roughnessFactor;vec3 col=diffuseColor.rgb;vec3 an=abs(vWN);vec2 uv=an.y>.6?vW.xz:(an.x>an.z?vW.zy:vW.xy);
      ${code}
      diffuseColor.rgb=col;roughnessFactor=clamp(rough,.05,1.);{vec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition);vec3 R1=cross(sy,normal),R2=cross(normal,sx);float det=dot(sx,R1)*(gl_FrontFacing?1.:-1.);vec3 gr=sign(det)*(dFdx(H)*R1+dFdy(H)*R2);normal=normalize(abs(det)*normal-gr);}`,
      )
      .replace('#include <opaque_fragment>', SOAKED);
  };
  m.customProgramCacheKey = () => code;
  return m;
}

/** Hangs the sculpted parts together, each in the material of its name. */
export function figure(geos, mats) {
  const g = new THREE.Group();
  for (const geo of geos) {
    const key = geo.name.replace(/^[a-z]_/, ''),
      mat = mats[key];
    if (!mat) {
      console.log('no material for', key);
      continue;
    }
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    m.name = key;
    g.add(m);
  }
  return g;
}
