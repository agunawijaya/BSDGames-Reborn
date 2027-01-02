// The Vampire's Crypt: seven pictures and a morning. Each miss puts out a candle and cuts to the next.
// c: camera, l: where it looks, f: lens, n: half-width that must stay in view, who: [sculpt, place, turn],
// lid: 0 shut, 1 pushed aside, 2 off; moon: a point it stands behind, and its size; key: from, to, colour, power.
import * as THREE from '../../vendor/three/three.mjs';
import { countMats } from './count.mjs';
import { bats, crypt as buildCrypt, dust, mist, sky } from './crypt-room.mjs';
import { spot, surroundings } from './engine.mjs';
import { figure, open } from './paint.mjs';
import { loadSculpt } from './sculpts.mjs';
import { fur, wolfMats } from './werewolf.mjs';

const wide = { c: [-0.35, 1.25, 4.7], l: [0.05, 1.95, -3], f: 44, n: 0.4, who: [['wstand', [-1.15, 0, 0.35], 122]], lid: 0 };

const scenes = [
  { ...wide, moon: [0.62, 3.55, -6.3, 0.06], key: [[-3.4, 2.8, 3.2], [-1.0, 1.2, 0.3], 0xffc79a, 30], fill: 0.55 },
  {
    c: [-0.4, 1.27, -2.22],
    l: [0.13, 1.115, -2.93],
    f: 35,
    n: 0.24,
    who: [['hand', [0.16, 1.045, -2.885], 0]],
    lid: 1,
    moon: [0.6, 3.4, -6.3, 0.05],
    key: [[-1.5, 1.62, -1.9], [0.15, 1.05, -2.9], 0xfff0e2, 3.6],
    fill: 0.35,
    haze: 0.6,
  },
  {
    c: [0.2, 1.36, -0.85],
    l: [0.02, 2.12, -3.3],
    f: 32,
    n: 0.24,
    who: [['rise', [0, 0.58, -3.3], 2]],
    lid: 2,
    moon: [-0.02, 2.5, -3.3, 0.085],
    key: [[-2.3, 2.75, -1.9], [0, 2.1, -3.3], 0xffdcc0, 14],
    fill: 0.42,
    haze: 0.7,
    mouth: 1,
  },
  {
    c: [0.34, 0.92, 2.1],
    l: [0.2, 1.44, -1.2],
    f: 42,
    n: 0.31,
    who: [
      ['whowl', [-0.02, 0, -0.9], 48],
      ['rise', [1.3, 0.32, -2.25], -36],
    ],
    lid: 2,
    moon: [0, 2.02, -0.9, 0.09],
    key: [[2.0, 2.2, 1.9], [0, 1.4, -0.9], 0xe4e0ea, 22],
    fill: 0.6,
    mouth: 1,
  },
  {
    c: [0.02, 1.02, 2.35],
    l: [0.02, 1.24, -0.6],
    f: 44,
    n: 0.46,
    who: [
      ['wsnarl', [-1.05, 0, -0.65], 76],
      ['lunge', [1.05, 0, -0.75], -80],
    ],
    lid: 2,
    moon: [-0.06, 1.78, -0.6, 0.066],
    key: [[-0.3, 2.5, 2.6], [0, 1.15, -0.7], 0xffe0c8, 24],
    fill: 0.6,
  },
  {
    c: [-0.28, 1.22, 1.45],
    l: [0.1, 1.46, -0.8],
    f: 38,
    n: 0.3,
    who: [
      ['grip', [0.4, 0, -0.75], -90],
      ['wthroat', [-0.2, 0.03, -0.75], 90],
    ],
    lid: 2,
    moon: [0.1, 1.95, -0.75, 0.075],
    key: [[0.1, 2.3, 1.9], [0.1, 1.5, -0.75], 0xffd8c0, 15],
    fill: 0.55,
  },
  {
    c: [-0.03, 1.42, 0.82],
    l: [0.03, 1.5, -0.6],
    f: 45,
    n: 0.42,
    who: [['strike', [0, 0, -0.62], 0]],
    lid: 2,
    moon: [0.3, 1.88, -0.62, 0.07],
    key: [[-0.75, 2.15, 1.05], [0, 1.5, -0.5], 0xc4d2ff, 11],
    fill: 0.45,
    haze: 0.8,
    mouth: 1,
    steady: true,
  },
  { ...wide, warm: 1, moon: [0.6, 3.5, -6.3, 0.05], key: [[2.6, 2.6, 4.4], [-1.0, 1.2, 0.3], 0xffdcb4, 20], fill: 1, steady: true },
];

const LAST_CANDLES = [0, 3, 2, 5, 1, 4]; // the order in which the six candles go out

export const crypt = {
  name: 'crypt',
  scenes,

  dress(name, parts) {
    const wolf = name.startsWith('w');
    const body = figure(parts, wolf ? wolfMats : countMats);
    if (wolf) body.add(fur(parts, innerWidth < 700 ? 80000 : 130000));
    return body;
  },

  async build(stage) {
    const world = new THREE.Scene();
    world.background = new THREE.Color(0x010205);
    world.fog = new THREE.FogExp2(0x0a1020, 0.045);
    world.environment = surroundings(
      stage.renderer,
      [0.01, 0.013, 0.022],
      [
        [0x8fb0ff, 9, [0, 2.4, -6], 3, 5],
        [0xff9a50, 7, [-5, 0, 2], 0.8, 1.6],
        [0xff9a50, 5, [5, 0, 1], 0.8, 1.6],
        [0x30406a, 1, [0, 6, 0], 8, 8],
      ],
    );
    const beam = spot(world, { angle: 0.235, soft: 0.35, near: 11, far: 34, bias: -0.0004, normalBias: 0.02, radius: 3 });
    beam.position.set(1.4, 9.7, -20.3);
    beam.target.position.set(-0.95, -1.1, 3.2);
    const key = spot(world, {});
    const fill = new THREE.HemisphereLight(0x6f8ac8, 0x1a120c, 0.5);
    world.add(fill);
    const candles = [-2.05, 2.05].map((x) => {
      const light = new THREE.PointLight(0xffac68, 3, 7, 2);
      light.position.set(x, 1.95, -2.05);
      world.add(light);
      return light;
    });
    const [skull] = await loadSculpt('skull');
    const room = buildCrypt(skull);
    const outside = sky();
    const floorMist = mist();
    const flock = bats();
    world.add(room.group, outside, floorMist, dust(), flock);
    const heavens = outside.material.uniforms;

    return {
      world,
      beam,
      key,

      apply(scene, n) {
        const dawn = Boolean(scene.warm);
        open.value = scene.mouth ? 1 : 0;
        placeLid(room, scene.lid);
        standMoonBehind(heavens, scene);
        heavens.uDawn.value = dawn ? 1 : 0;
        beam.color.set(dawn ? 0xffb878 : 0x9db9ff);
        beam.intensity = dawn ? 4200 : 2400;
        stage.air.uniforms.uColor.value.set(dawn ? 0xffa860 : 0x6f92e8);
        stage.air.uniforms.uAmount.value = (scene.haze ?? 1) * (dawn ? 1.5 : 1);
        stage.air.uniforms.uBack.value = -6.25;
        floorMist.userData.mat.uniforms.uC.value.set(dawn ? 0x5a4030 : 0x29354f);
        floorMist.userData.mat.uniforms.uI.value = n === 6 ? 0.5 : 1;
        world.fog.color.set(dawn ? 0x3a2618 : 0x0a1020);
        world.environmentIntensity = dawn ? 0.7 : 0.42;
        fill.intensity = scene.fill * (dawn ? 1.3 : 1);
        fill.color.set(dawn ? 0xffc898 : 0x6f8ac8);
        flock.visible = !dawn && !stage.still;
        const out = dawn ? 0 : n;
        room.flames.forEach((flame, i) => (flame.visible = LAST_CANDLES.indexOf(i) >= out));
        candles.forEach((light, side) => (light.userData.lit = room.flames.slice(side * 3, side * 3 + 3).filter((f) => f.visible).length));
      },

      tick(t, bolt) {
        heavens.uFlash.value = bolt;
        flock.userData.fly(t);
        candles.forEach((light, i) => (light.intensity = light.userData.lit * 1.5 * (0.88 + 0.1 * Math.sin(t * (9 + i) + i) * Math.sin(t * 6.1))));
      },
    };
  },
};

function placeLid({ lid, lidY }, where) {
  const [at, turn] = [
    [
      [0, lidY, 0],
      [0, 0, 0],
    ],
    [
      [0.06, lidY, -0.47],
      [0, 0.13, 0],
    ],
    [
      [0.25, 0.02, -1],
      [-1.12, 0.12, 0],
    ],
  ][where];
  lid.position.set(...at);
  lid.rotation.set(...turn, 'YXZ');
}

/** Puts the moon where the camera sees it behind the given point. */
function standMoonBehind(heavens, { c: [cx, cy, cz], moon: [x, y, z, size] }) {
  const reach = (-24 - cz) / (z - cz);
  heavens.uMoon.value.set((cx + (x - cx) * reach) / 34 + 0.5, (cy + (y - cy) * reach - 6.2) / 22 + 0.5);
  heavens.uMR.value = size;
}
