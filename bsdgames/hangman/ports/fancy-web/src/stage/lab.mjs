// The Alchemist's Laboratory: seven pictures and a morning. Each miss lets more of the green out.
// gas: how thick, top: how high it stands; arcs: streamers from the coil; flask: where he holds one;
// glow: how much his goggles shine.
import * as THREE from '../../vendor/three/three.mjs';
import { doktorMats, WHITE_HAIR } from './doktor.mjs';
import { dust } from './crypt-room.mjs';
import { spot, surroundings } from './engine.mjs';
import { laboratory } from './lab-room.mjs';
import { figure, glow, open } from './paint.mjs';
import { fur } from './werewolf.mjs';

const behind = [0.55, 0, -1.78];

const scenes = [
  {
    c: [-0.55, 1.3, 1.55],
    l: [0.02, 1.32, -1.8],
    f: 47,
    n: 0.44,
    who: [['dpour', behind, -4]],
    flask: [0.28, 1.43, -1.31, 1.1],
    arcs: 1,
    key: [[1.2, 2.75, 1.6], [0.45, 1.2, -1.6], 0xffe2b8, 11],
    fill: 0.38,
  },
  {
    c: [-0.38, 1.3, 0.22],
    l: [0.4, 1.19, -1.25],
    f: 42,
    n: 0.33,
    who: [['drecoil', behind, -14]],
    crack: true,
    gas: 0.5,
    top: 0.15,
    arcs: 1,
    key: [[-0.6, 2.3, 0.7], [0.3, 1.05, -1.0], 0xffe6c4, 7],
    fill: 0.36,
    mouth: 1,
  },
  {
    c: [0.3, 1.5, -0.42],
    l: [0.56, 1.56, -1.9],
    f: 40,
    n: 0.26,
    who: [['drecoil', behind, -6]],
    crack: true,
    gas: 0.75,
    top: 0.85,
    arcs: 1,
    glow: 0.12,
    key: [[-0.5, 2.4, -0.3], [0.55, 1.55, -1.85], 0xffe4c0, 7],
    fill: 0.36,
    mouth: 1,
  },
  {
    c: [0.35, 1.45, 1.35],
    l: [-0.95, 1.38, -1.6],
    f: 50,
    n: 0.42,
    who: [['dshield', [-0.62, 0, -0.75], 24]],
    crack: true,
    gas: 0.85,
    top: 1.0,
    arcs: 4,
    glow: 0.2,
    key: [[-1.9, 2.45, -1.2], [-0.6, 1.25, -0.7], 0xb4c6ff, 9],
    fill: 0.36,
    mouth: 1,
  },
  {
    c: [0.12, 1.34, 0.05],
    l: [0.56, 1.22, -1.6],
    f: 41,
    n: 0.28,
    who: [['dcough', behind, -8]],
    crack: true,
    gas: 1.0,
    top: 1.15,
    arcs: 1,
    glow: 0.35,
    key: [[-0.4, 2.5, 0.1], [0.55, 1.25, -1.5], 0xf2f0c0, 10],
    fill: 0.36,
    mouth: 1,
  },
  {
    c: [0.34, 1.0, 1.8],
    l: [-0.36, 1.12, -0.1],
    f: 46,
    n: 0.32,
    who: [['dkneel', [-0.38, 0, 0], 16]],
    gas: 0.75,
    top: 1.25,
    arcs: 2,
    glow: 0.8,
    key: [[0.9, 2.5, 1.6], [-0.35, 1.05, 0.05], 0xeaf2c0, 30],
    fill: 0.36,
    mouth: 1,
  },
  {
    c: [-0.12, 0.62, 1.1],
    l: [0.32, 0.62, -0.4],
    f: 43,
    n: 0.3,
    who: [['dfaint', [0.35, 0, -0.42], -8]],
    gas: 0.8,
    top: 2.0,
    arcs: 2,
    glow: 3.2,
    key: [[-0.6, 1.7, 0.9], [0.35, 0.6, -0.35], 0xe0f4b8, 22],
    fill: 0.45,
    mouth: 1,
    steady: true,
  },
  {
    c: [-0.55, 1.3, 1.55],
    l: [0.02, 1.32, -1.8],
    f: 47,
    n: 0.44,
    who: [['dtoast', behind, -4]],
    flask: [0.22, 1.62, -1.47, 0.35],
    warm: 1,
    key: [[-1.1, 2.6, 2.2], [0.45, 1.2, -1.6], 0xfff0d6, 15],
    fill: 1,
    mouth: 1,
    steady: true,
  },
];

const GREEN = new THREE.Color(0.11, 0.34, 0.06);

export const lab = {
  name: 'lab',
  scenes,
  shade: [0.93, 1.06, 0.98],

  dress(name, parts) {
    const body = figure(parts, doktorMats);
    body.add(fur(parts, 9000, WHITE_HAIR));
    return body;
  },

  async build(stage) {
    const world = new THREE.Scene();
    world.background = new THREE.Color(0x020504);
    world.fog = new THREE.FogExp2(0x08120e, 0.045);
    world.environment = surroundings(
      stage.renderer,
      [0.016, 0.026, 0.022],
      [
        [0xffe0a8, 9, [1.5, 4, 1], 1.6, 1.6],
        [0x8fb8c8, 5, [0, 1.5, -5], 2.4, 3.2],
        [0x7f98ff, 4, [-4, 2, -2], 0.8, 0.8],
        [0x2c6a4a, 1, [4, 0, 2], 4, 4],
      ],
    );
    const beam = spot(world, { angle: 0.2, soft: 0.3, near: 3, far: 20, bias: -0.0005, normalBias: 0.016, radius: 3 });
    beam.position.set(0.9, 6.6, -12.2);
    beam.target.position.set(-0.3, 1.55, -3.0);
    const key = spot(world, { far: 9 });
    const fill = new THREE.HemisphereLight(0x8fb8a4, 0x1d1a12, 0.5);
    world.add(fill);
    const room = laboratory();
    const motes = dust(200);
    world.add(room.group, motes, room.held);
    const hanging = new THREE.PointLight(0xffdca0, 5, 7, 2);
    hanging.position.set(0.75, 2.22, -0.85);
    const greenLight = new THREE.PointLight(0x58ff70, 1, 3.2, 2);
    greenLight.position.set(0.3, 1.15, -0.75);
    world.add(hanging, greenLight);
    const air = stage.air.uniforms;
    let now = scenes[0];
    let wrong = 0;

    return {
      world,
      beam,
      key,

      apply(scene, n) {
        now = scene;
        wrong = scene.warm ? 0 : n;
        const day = Boolean(scene.warm);
        open.value = scene.mouth ? 1 : 0;
        glow.value = scene.glow ?? 0;
        room.sky.uDay.value = day ? 1 : 0;
        room.crack.visible = Boolean(scene.crack);
        room.held.visible = Boolean(scene.flask);
        if (scene.flask) {
          const [x, y, z, tip] = scene.flask;
          room.held.position.set(x, y, z);
          room.held.rotation.set(0.1, 0, -tip);
        }
        room.cord.position.set(...(n === 5 ? [-0.66, 3.5, 0.42] : [-2.6, 3.5, 0.2]));
        room.arcs.count = scene.arcs ?? 0;
        room.arcs.next = 0;
        room.arcs.targets = n === 3 ? [new THREE.Vector3(-0.72, 1.72, -0.5), new THREE.Vector3(-3.4, 2.5, -2.6)] : [];
        beam.color.set(day ? 0xffdca4 : 0xa9cfd6);
        beam.intensity = day ? 620 : 300;
        air.uColor.value.set(day ? 0xffd9a0 : 0x86b4ae);
        air.uAmount.value = day ? 1.3 : 1.7;
        air.uBack.value = -3.6;
        air.uGas.value = scene.gas ?? 0;
        air.uGasTop.value = scene.top ?? 0;
        air.uGasColor.value.copy(GREEN).multiplyScalar(0.95);
        world.fog.color.set(day ? 0x30281a : 0x08120e);
        world.environmentIntensity = day ? 0.85 : 0.5;
        fill.color.set(day ? 0xffe6c0 : 0x8fb8a4);
        fill.intensity = scene.fill;
        motes.visible = !scene.gas;
      },

      tick(t, bolt) {
        room.sky.uFlash.value = bolt;
        room.arcs.strike(t);
        room.arcs.light.visible = room.arcs.count > 0;
        const spark = room.arcs.light.intensity;
        air.uGlowAt.value.copy(room.arcs.light.position);
        air.uGlowColor.value.setRGB(0.05, 0.065, 0.11).multiplyScalar(now.gas ? spark * 0.16 : 0);
        room.dial.material.uniforms.uV.value = 0.15 + wrong * 0.13 + 0.02 * Math.sin(t * 9) * (wrong > 2 ? 1 : 0.2);
        hanging.intensity = 5 * (now.arcs > 1 ? 0.55 + 0.45 * Math.abs(Math.sin(t * 13) * Math.sin(t * 4.1)) : 1);
        room.bulb.material.color.setRGB(5, 4, 2.4).multiplyScalar(hanging.intensity / 5);
        greenLight.intensity = 0.7 + 0.15 * Math.sin(t * 2.3) + (now.crack ? 0.7 : 0);
        room.cord.rotation.z = 0.05 * Math.sin(t * 1.1);
      },
    };
  },
};
