// The Pirate's Hold: seven pictures and a morning. Each miss lets the sea rise over Captain Blackrot.
// c, l, f, n: camera, as in the crypt; level: the height of the water; lamp: where his lantern hangs;
// raft: the barrel he clings to, and its turn; rings: what stands in the water (x, z, strength).
import * as THREE from '../../vendor/three/three.mjs';
import { captainMats } from './captain.mjs';
import { dust } from './crypt-room.mjs';
import { spot, surroundings } from './engine.mjs';
import { hold as buildHold, Sea } from './hold-room.mjs';
import { figure, flood } from './paint.mjs';

const scenes = [
  {
    c: [-0.6, 1.3, 2.9],
    l: [0.12, 1.25, -2],
    f: 47,
    n: 0.44,
    who: [['klamp', [0.15, 0, -0.75], -4]],
    level: 0,
    lamp: [0.57, 1.5, -0.38],
    key: [[1.5, 2.1, 2.6], [0.1, 1.2, -0.8], 0xffd2a6, 12],
    fill: 0.55,
  },
  {
    c: [0.55, 1.28, 1.5],
    l: [-0.95, 0.98, -1.1],
    f: 50,
    n: 0.42,
    who: [['kstartle', [0.1, 0, -1.25], -50]],
    level: 0.24,
    jets: true,
    key: [[1.6, 2.15, 1.3], [-0.6, 1, -1.1], 0xffc894, 13],
    fill: 0.6,
    rings: [
      [-1.05, -1.35, 1],
      [-1.45, -0.75, 0.8],
      [0.1, -1.25, 0.6],
    ],
  },
  {
    c: [-0.18, 1.42, 0.72],
    l: [0.2, 1.5, -0.8],
    f: 42,
    n: 0.27,
    who: [['klamp', [0.15, 0, -0.85], 2]],
    level: 0.68,
    lamp: [0.6, 1.5, -0.5],
    jets: true,
    key: [[-0.5, 2.1, 1.5], [0.2, 1.45, -0.8], 0xffdcb8, 4.6],
    fill: 0.55,
    rings: [[0.15, -0.85, 0.8]],
  },
  {
    c: [0.72, 1.66, 0.95],
    l: [0.02, 1.36, -0.6],
    f: 44,
    n: 0.33,
    who: [['khug', [0, 0.05, -0.75], 8]],
    level: 1.0,
    raft: [[0.05, 1.08, -0.39], 8],
    key: [[1.5, 2.15, 1.6], [0, 1.25, -0.5], 0xffcc98, 12],
    fill: 0.55,
    rings: [
      [0.05, -0.45, 1],
      [0, -0.8, 0.6],
    ],
  },
  {
    c: [0.62, 1.72, 1.15],
    l: [0.0, 1.8, -0.7],
    f: 44,
    n: 0.3,
    who: [
      ['kreach', [0, 0, -0.75], 6],
      ['khat', [0.88, 0, 0.02], 40],
    ],
    level: 1.5,
    hat: 1.5,
    key: [[1.3, 2.25, 1.1], [0, 1.7, -0.7], 0xffd0a0, 8],
    fill: 0.5,
    rings: [
      [0, -0.75, 1],
      [0.88, 0.02, 0.5],
    ],
  },
  {
    c: [0.42, 2.17, 0.62],
    l: [-0.18, 2.1, -0.75],
    f: 42,
    n: 0.27,
    who: [
      ['kreach', [-0.05, 0.02, -0.85], 6],
      ['khat', [0.5, 0, -0.5], 160],
    ],
    level: 1.95,
    hat: 1.95,
    key: [[1.0, 2.25, 0.35], [-0.1, 2.08, -0.8], 0xffcf9c, 9],
    fill: 0.75,
    rings: [
      [-0.3, -0.73, 0.9],
      [0.5, -0.5, 0.6],
    ],
  },
  {
    c: [0.5, 1.02, 1.75],
    l: [0.0, 1.3, -0.6],
    f: 46,
    n: 0.34,
    who: [
      ['ksink', [0, 0, -0.5], 10],
      ['khat', [-0.75, 0, -0.9], 30],
    ],
    level: 2.06,
    hat: 2.0,
    key: [[-0.7, 2.5, 1.0], [0, 1.2, -0.6], 0x9fe8d8, 9],
    fill: 0.5,
    haze: 1.5,
    steady: true,
  },
  {
    c: [-0.45, 1.25, 2.2],
    l: [0.16, 1.18, -2],
    f: 47,
    n: 0.42,
    who: [
      ['kbow', [0.1, 0, -0.75], -12],
      ['khat', [0.66, 0, -0.56], 100],
    ],
    level: 0,
    hat: 1.1,
    warm: 1,
    key: [[-1.2, 1.7, 1.9], [0.15, 1.2, -0.7], 0xffe2bc, 15],
    fill: 1,
    steady: true,
  },
];

const HATCH = [-0.85, 2.56, -1.75];

export const hold = {
  name: 'hold',
  scenes,
  shade: [0.92, 1.0, 1.04],

  dress: (name, parts) => figure(parts, captainMats),

  async build(stage) {
    const world = new THREE.Scene();
    world.background = new THREE.Color(0x020303);
    world.fog = new THREE.FogExp2(0x0a1412, 0.05);
    world.environment = surroundings(
      stage.renderer,
      [0.014, 0.018, 0.018],
      [
        [0xff9a50, 8, [4, 0.5, 2], 1, 1.4],
        [0xff9a50, 5, [-5, 1, 0], 0.8, 1.2],
        [0x9fd8d0, 7, [-1, 5, -2], 2.4, 2.4],
        [0x29504a, 1, [0, 0, -6], 8, 3],
      ],
    );
    const beam = spot(world, { angle: 0.155, soft: 0.25, near: 3, far: 16, bias: -0.0005, normalBias: 0.014, radius: 2 });
    beam.position.set(HATCH[0] - 2.6, HATCH[1] + 7.4, HATCH[2] - 2.7);
    beam.target.position.set(...HATCH);
    const key = spot(world, { far: 9 });
    const fill = new THREE.HemisphereLight(0x7fa39a, 0x24170c, 0.5);
    world.add(fill);
    const room = buildHold();
    const sea = new Sea(world);
    const motes = dust(260);
    world.add(room.group, motes);
    let now = scenes[0];

    /** Stores stand where they belong until the water lifts them. */
    const settle = (things, height, t) => {
      for (const thing of things) {
        const [x, h, z, r] = thing.userData.home;
        const afloat = now.level - height * 0.62 > h - height / 2;
        const bob = afloat ? 0.02 * Math.sin(t * 1.1 + x * 3) : 0;
        thing.position.set(x, afloat ? Math.max(h, now.level + height * 0.06) + bob : h, z);
        thing.rotation.set(
          afloat ? 0.5 * Math.sin(r * 5 + 1) + 0.05 * Math.sin(t * 0.9 + z) : 0,
          r,
          afloat ? 1.25 + 0.06 * Math.sin(t * 0.8 + x) : 0,
        );
      }
    };

    return {
      world,
      beam,
      key,

      apply(scene, n, { onStage, air }) {
        now = scene;
        const day = Boolean(scene.warm);
        const under = scene.c[1] < scene.level;
        sea.level = scene.level || -99;
        flood.murk.value = under ? 0.42 : 0.95;
        flood.deep.value.set(under ? 0x0a4742 : 0x04201e);
        sea.paint.uniforms.uRough.value = n === 1 ? 1.5 : 1;
        sea.paint.uniforms.uRings.value.forEach((ring, i) => ring.set(...(scene.rings?.[i] ?? [0, 0, 0])));
        room.springs.visible = Boolean(scene.jets);
        room.sinking.visible = under;
        motes.visible = !under;
        room.raft.visible = Boolean(scene.raft);
        if (scene.raft) {
          room.raft.position.set(...scene.raft[0]);
          room.raft.rotation.set(0, (scene.raft[1] * Math.PI) / 180, Math.PI / 2);
        }
        room.chest.position.set(-1.25, 0, -2.2);
        room.chest.rotation.y = 0.5;
        room.carried.visible = Boolean(scene.lamp);
        if (scene.lamp) room.carried.position.set(...scene.lamp);
        for (const l of room.lanterns) {
          const lit = l.position.y - 0.62 > scene.level;
          l.userData.fire.visible = l.userData.glass.visible = lit;
          l.userData.lit = lit ? 1 : 0;
        }
        room.carried.userData.lit = scene.lamp ? 1 : 0;
        scene.who.forEach(([name], i) => {
          if (name !== 'khat') return;
          const held = n === 7;
          onStage[i].position.y = scene.hat;
          onStage[i].rotation.set(held ? 0.5 : 0.09, onStage[i].rotation.y, held ? -0.5 : 0.06, 'YXZ');
          for (const part of onStage[i].children) part.position.y = held ? -0.1 : -0.085;
        });
        beam.color.set(day ? 0xffdca8 : under ? 0x8ff0dc : 0xa8d8d2);
        beam.intensity = day ? 2600 : under ? 1700 : 1500;
        air.uniforms.uColor.value.set(day ? 0xffcf95 : under ? 0x58d8c4 : 0x77b0a8);
        air.uniforms.uAmount.value = (scene.haze ?? 1) * (day ? 2.6 : 2);
        air.uniforms.uBack.value = -4;
        world.fog.color.set(day ? 0x3a2a18 : 0x0a1412);
        world.environmentIntensity = day ? 0.8 : 0.5;
        fill.color.set(day ? 0xffdcb0 : under ? 0x4fb0a0 : 0x7fa39a);
        fill.intensity = scene.fill;
        room.sea.material.uniforms.uFull.value = Math.min(1, scene.level / 1.5);
        room.sea.material.uniforms.uDay.value = day ? 1 : 0;
        settle(room.stores, 0.86, 0);
        settle(room.crates, 0.55, 0);
      },

      prepare: (on) => sea.reflect(on),

      tick(t) {
        settle(room.stores, 0.86, t);
        settle(room.crates, 0.55, t);
        for (const [i, l] of [...room.lanterns, room.carried].entries()) {
          l.userData.light.intensity = l.userData.lit * (i === 2 ? 2.4 : 5) * (0.9 + 0.1 * Math.sin(t * (8 + i)) * Math.sin(t * 5.3 + i));
          l.userData.swing.rotation.set(0.05 * Math.sin(t * 0.9 + i), 0, 0.07 * Math.sin(t * 0.7 + i * 2));
        }
        if (room.sinking.visible) room.fall(t);
        const hat = now.who.findIndex(([name]) => name === 'khat');
        if (hat >= 0 && !now.warm && stage.onStage[hat]) stage.onStage[hat].position.y = now.hat + 0.012 * Math.sin(t * 1.3);
      },
    };
  },
};
