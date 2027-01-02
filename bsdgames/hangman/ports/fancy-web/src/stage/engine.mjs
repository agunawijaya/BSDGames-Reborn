// The stage: one canvas behind the whole page. A room gives it seven pictures and a morning; the
// stage frames them for any window, lights the air, finishes the image and cuts between them.
import * as THREE from '../../vendor/three/three.mjs';
import { NOISE, time } from './paint.mjs';
import { loadSculpt } from './sculpts.mjs';

const { EffectComposer, ShaderPass, UnrealBloomPass } = THREE;
const SCREEN = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const vec = (a) => new THREE.Vector3(...a);

// Light in the air: walk along each line of sight and ask the beam's own shadow map what is lit.
const AIR = `#include <packing>
varying vec2 v;uniform sampler2D tDepth,tShadow;uniform mat4 uShadow,uUnproject;uniform vec3 uEye,uColor;uniform float uAmount,uT,uBack;
uniform float uGas,uGasTop;uniform vec3 uGasColor,uGlowAt,uGlowColor;${NOISE}
void main(){
  vec4 w=uUnproject*vec4(vec3(v,texture2D(tDepth,v).r)*2.-1.,1.);
  vec3 d=w.xyz/w.w-uEye;float far=min(length(d),14.);d=normalize(d);
  if(d.z<0.)far=min(far,(uBack-uEye.z)/d.z);
  float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  const int N=30;float sum=0.,pace=far/float(N);vec3 cloud=vec3(0.);float clear=1.;
  for(int i=0;i<N;i++){
    vec3 q=uEye+d*pace*(float(i)+jitter);vec4 s=uShadow*vec4(q,1.);vec3 c=s.xyz/s.w;
    float lit=c.x<.001||c.x>.999||c.y<.001||c.y>.999?0.:step(c.z,unpackRGBAToDepth(texture2D(tShadow,c.xy)));
    sum+=clear*lit*smoothstep(-.1,.5,q.y)*mix(1.,.45,smoothstep(-6.,2.,q.z));
    // a heavy gas, rolling, thick at the floor
    if(uGas>0.){
      vec3 r=q*vec3(1.5,2.2,1.5)+vec3(uT*.10,-uT*.06,uT*.05);float n=vn(r)*.56+vn(r*2.3+4.)*.29+vn(r*5.3+9.)*.15;
      float body=smoothstep(.45,-.35,q.y-uGasTop-(n-.5)*1.3)*(.10+1.25*smoothstep(.34,.66,n));
      float thick=body*uGas*pace*smoothstep(.15,1.5,distance(q,uEye));float glow=1./(1.+2.2*dot(q-uGlowAt,q-uGlowAt));
      cloud+=clear*thick*(uGasColor*(.16+.95*lit)*mix(vec3(.72,1.,.9),vec3(1.5,1.12,.7),n)+uGlowColor*glow);clear*=exp(-thick*1.5);
    }
  }
  float drift=.55+.9*fb(vec3(v*3.+uT*.02,uT*.03));
  gl_FragColor=vec4(uColor*sum*pace*.034*drift*uAmount+cloud,clear);
}`;

// The air is drawn at half size; it is softened as it is laid over the picture.
const JOIN = `varying vec2 v;uniform sampler2D tPicture,tAir;uniform vec2 uTexel;
void main(){
  vec4 air=vec4(0.);
  for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++)air+=texture2D(tAir,v+(vec2(x,y)-.5)*uTexel);
  air/=16.;gl_FragColor=vec4(min(texture2D(tPicture,v).rgb,vec3(24.))*air.a+air.rgb,1.);
}`;

// Exposure, vignette, a cool or warm shade, film curve, grain.
const FINISH = `varying vec2 v;uniform sampler2D tDiffuse;uniform float uT,uFlash,uWarm,uAspect;uniform vec3 uShade;
vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec3 c=texture2D(tDiffuse,v).rgb*1.32;c+=uFlash*vec3(.10,.13,.22)*(.4+c);
  c*=1.-smoothstep(.32,.95,length((v-.5)*vec2(min(uAspect,1.25),1.)))*.72;
  float l=dot(c,vec3(.3,.59,.11));
  c=mix(c*mix(uShade,vec3(1.06,.98,.92),uWarm),c*vec3(1.05,1.,.94),smoothstep(0.,.35,l));
  c=pow(film(c),vec3(1./2.2));c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.06);
  float g=fract(sin(dot(gl_FragCoord.xy+fract(uT*3.)*61.,vec2(12.9898,78.233)))*43758.5453)-.5;
  gl_FragColor=vec4(c+g*.022,1.);
}`;

export class Stage {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false; // the figures hold their pose, so once per picture is enough
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.08, 60);
    this.buildFinish();
    this.figures = new Map();
    this.onStage = [];
    this.scene = 0;
    this.still = false; // reduced motion
    this.held = false; // the pause card
    this.flash = 0;
    this.clock = 0;
    this.cutAt = 0;
    this.last = null;
    this.ratio = Math.min(globalThis.devicePixelRatio || 1, 1.5);
    this.pace = { mean: 0, frames: 0 };
    /** How much of the window's height the cipher and the keys cover, in CSS pixels. */
    this.covered = () => 0;
    addEventListener('resize', () => this.resize());
  }

  buildFinish() {
    const half = { type: THREE.HalfFloatType };
    this.picture = new THREE.WebGLRenderTarget(4, 4, { ...half, samples: 4 });
    this.picture.depthTexture = new THREE.DepthTexture(4, 4);
    this.airTarget = new THREE.WebGLRenderTarget(4, 4, half);
    this.air = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      vertexShader: SCREEN,
      fragmentShader: AIR,
      uniforms: {
        tDepth: { value: this.picture.depthTexture },
        tShadow: { value: null },
        uShadow: { value: new THREE.Matrix4() },
        uUnproject: { value: new THREE.Matrix4() },
        uEye: { value: this.camera.position },
        uColor: { value: new THREE.Color() },
        uAmount: { value: 1 },
        uBack: { value: -6.25 },
        uGas: { value: 0 },
        uGasTop: { value: 0 },
        uGasColor: { value: new THREE.Color() },
        uGlowAt: { value: new THREE.Vector3() },
        uGlowColor: { value: new THREE.Color(0) },
        uT: time,
      },
    });
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.air);
    sheet.frustumCulled = false;
    this.airScene = new THREE.Scene().add(sheet);
    this.airCamera = new THREE.Camera();
    this.join = new ShaderPass({
      vertexShader: SCREEN,
      fragmentShader: JOIN,
      uniforms: { tDiffuse: { value: null }, tPicture: { value: null }, tAir: { value: null }, uTexel: { value: new THREE.Vector2() } },
    });
    this.join.uniforms.tPicture.value = this.picture.texture;
    this.join.uniforms.tAir.value = this.airTarget.texture;
    this.finish = new ShaderPass({
      vertexShader: SCREEN,
      fragmentShader: FINISH,
      uniforms: {
        tDiffuse: { value: null },
        uT: time,
        uFlash: { value: 0 },
        uWarm: { value: 0 },
        uAspect: { value: 1 },
        uShade: { value: new THREE.Vector3(0.9, 0.97, 1.12) },
      },
    });
    this.composer = new EffectComposer(this.renderer, new THREE.WebGLRenderTarget(4, 4, half));
    this.composer.addPass(this.join);
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), 0.32, 0.7, 1.05));
    this.composer.addPass(this.finish);
  }

  /** Puts a room on the stage and shows its first picture; the other sculpts follow in the background. */
  async open(room) {
    this.close();
    const turn = (this.turn = Symbol(room.name));
    this.room = room;
    this.air.uniforms.uGas.value = 0;
    this.set = await room.build(this);
    if (this.turn !== turn) return false;
    this.finish.uniforms.uShade.value.set(...(room.shade ?? [0.9, 0.97, 1.12]));
    this.resize();
    await this.show(0, { cut: false });
    for (const { who } of room.scenes)
      for (const [name] of who) {
        if (this.turn !== turn) return false;
        await this.figure(name);
      }
    return true;
  }

  close() {
    this.turn = null;
    this.set?.world.traverse((node) => {
      node.geometry?.dispose();
      for (const m of [node.material].flat()) m?.dispose?.();
      node.shadow?.dispose?.();
    });
    this.set = null;
    this.room = null;
    this.figures.clear();
    this.onStage = [];
  }

  /** A figure of the room, fetched once. */
  figure(name) {
    if (!this.figures.has(name)) {
      const { set, room } = this;
      this.figures.set(
        name,
        loadSculpt(name).then((parts) => {
          const figure = room.dress(name, parts);
          figure.visible = false;
          set.world.add(figure);
          return figure;
        }),
      );
    }
    return this.figures.get(name);
  }

  async show(n, { cut = true } = {}) {
    const { room, set, turn } = this;
    if (!set) return;
    const ask = (this.ask = Symbol('scene'));
    const scene = room.scenes[n];
    const figures = await Promise.all(scene.who.map(([name]) => this.figure(name)));
    if (this.turn !== turn || this.ask !== ask) return;
    for (const figure of this.onStage) figure.visible = false;
    this.onStage = figures;
    scene.who.forEach(([, at, turnBy], i) => {
      figures[i].visible = true;
      figures[i].position.set(...at);
      figures[i].rotation.y = (turnBy * Math.PI) / 180;
    });
    this.scene = n;
    this.cutAt = this.clock;
    const [from, to, color, power] = scene.key;
    set.key.position.set(...from);
    set.key.target.position.set(...to);
    set.key.color.set(color);
    set.key.userData.power = power;
    this.finish.uniforms.uWarm.value = scene.warm ?? 0;
    set.apply(scene, n, this);
    if (cut && !this.still && !scene.warm) this.flash = 1;
    this.renderer.shadowMap.needsUpdate = true;
    this.draw();
  }

  resize() {
    const w = innerWidth;
    const h = innerHeight;
    const W = Math.round(w * this.ratio);
    const H = Math.round(h * this.ratio);
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(this.ratio);
    this.composer.setSize(w, h);
    this.picture.setSize(W, H);
    this.airTarget.setSize(W >> 1, H >> 1);
    this.join.uniforms.uTexel.value.set(2 / W, 2 / H);
    this.finish.uniforms.uAspect.value = w / h;
    this.draw();
  }

  /** Frames the picture: its subject stays above the keys, and a narrow window steps back to keep `n` in view. */
  frame(push) {
    const scene = this.room.scenes[this.scene];
    const w = innerWidth;
    const h = innerHeight;
    const covered = Math.min(this.covered(), h * 0.6);
    const open = 0.5 + 0.5 * (1 - (covered * 0.72) / h);
    const tall = Math.tan((scene.f * Math.PI) / 360) / open;
    const { camera } = this;
    camera.aspect = w / h;
    camera.fov = Math.min(88, (2 * Math.atan(Math.max(tall, scene.n / camera.aspect)) * 180) / Math.PI);
    camera.setViewOffset(w, h, 0, covered * 0.36, w, h);
    const look = vec(scene.l);
    camera.position.copy(vec(scene.c).lerp(look, push));
    camera.lookAt(look);
    camera.updateProjectionMatrix();
  }

  tick(now) {
    if (!this.set) return;
    const dt = this.last === null ? 0 : Math.min(0.1, now - this.last);
    this.last = now;
    if (this.held) return;
    if (!this.still) this.clock += dt;
    this.flash = Math.max(0, this.flash - dt * 2.2);
    this.keepPace(dt);
    this.draw();
  }

  /** A slow machine gets fewer pixels instead of fewer frames. */
  keepPace(dt) {
    const { pace } = this;
    pace.frames++;
    pace.mean = pace.mean * 0.95 + dt * 0.05;
    if (pace.frames % 90 === 0 && pace.mean > 0.045 && this.ratio > 0.7) {
      this.ratio = Math.max(0.7, this.ratio * 0.8);
      this.resize();
    }
  }

  draw() {
    const { set, renderer, camera, flash } = this;
    if (!set) return;
    const t = (time.value = this.clock);
    this.frame(this.still ? 0 : 0.055 * (1 - Math.exp(-(t - this.cutAt) * 0.12)));
    // Lightning: a flash, a dark beat, a longer flash.
    const bolt = flash > 0.55 ? 1 : flash > 0.42 ? 0.15 : flash * 1.6;
    this.finish.uniforms.uFlash.value = bolt * 5;
    const flicker = 0.88 + 0.09 * Math.sin(t * 11) * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 23);
    set.key.intensity = set.key.userData.power * (this.room.scenes[this.scene].steady ? 1 : flicker);
    this.onStage.forEach((figure, i) => (figure.scale.y = 1 + 0.0022 * Math.sin(t * 1.7 + i)));
    set.tick?.(t, bolt, this);
    set.prepare?.(this);
    renderer.setRenderTarget(this.picture);
    renderer.render(set.world, camera);
    if (set.beam?.shadow.map) {
      this.air.uniforms.tShadow.value = set.beam.shadow.map.texture;
      this.air.uniforms.uShadow.value.copy(set.beam.shadow.matrix);
      this.air.uniforms.uUnproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
      renderer.setRenderTarget(this.airTarget);
      renderer.render(this.airScene, this.airCamera);
    }
    renderer.setRenderTarget(null);
    this.composer.render();
  }
}

/** A lamp that throws a shadow; the key light of every picture. */
export function spot(
  world,
  { color = 0xffffff, power = 1, angle = 0.75, soft = 0.8, near = 0.3, far = 12, bias = -0.0006, normalBias = 0.008, radius = 4 },
) {
  const light = new THREE.SpotLight(color, power, 0, angle, soft, 2);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.camera.near = near;
  light.shadow.camera.far = far;
  light.shadow.bias = bias;
  light.shadow.normalBias = normalBias;
  light.shadow.radius = radius;
  world.add(light, light.target);
  return light;
}

/** What shiny things see: a dark room with a few bright cards in it. Each card: colour, brightness, place, width, height. */
export function surroundings(renderer, dark, cards) {
  const box = new THREE.Scene();
  box.background = new THREE.Color(...dark);
  for (const [color, bright, at, w, h] of cards) {
    const card = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(bright), side: THREE.DoubleSide }),
    );
    card.position.set(...at);
    card.lookAt(0, 0, 0);
    box.add(card);
  }
  const maker = new THREE.PMREMGenerator(renderer);
  const { texture } = maker.fromScene(box, 0.03);
  maker.dispose();
  return texture;
}
