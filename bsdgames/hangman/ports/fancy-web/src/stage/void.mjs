// The Void Vessel: seven pictures and a morning. Each miss takes more of the air, and brings the Warden closer.
// eye: where its lens hangs and what it looks at; frost, crack: the window's; lock: how far the airlock stands open;
// helm: where the keyboard stands; wind: how hard the air goes out.
import * as THREE from '../../vendor/three/three.mjs';
import { dust } from './crypt-room.mjs';
import { spot, surroundings } from './engine.mjs';
import { figure, glow, open, watcher } from './paint.mjs';
import { spacerMats } from './spacer.mjs';
import { bridge, LOCK } from './void-room.mjs';

const MOUNT = [-0.95, 3.15, -1.55];
const HELM = [0.55, 0, -0.5];
const AT_HELM = [0.55, 0, -1.05];

const scenes = [
  {
    c: [-0.5, 1.5, 2.35],
    l: [0.05, 1.5, -2],
    f: 49,
    n: 0.44,
    who: [['stype', AT_HELM, -4]],
    helm: HELM,
    eye: [
      [-1.0, 2.2, -1.2],
      [0.5, 1.6, -0.9],
    ],
    eyePower: 0.45,
    key: [[-1.5, 2.8, 1.5], [0.5, 1.3, -1], 0xdff0ff, 13],
    fill: 0.55,
    steady: true,
  },
  {
    c: [0.45, 1.42, 0.95],
    l: [-0.12, 1.74, -1.4],
    f: 46,
    n: 0.56,
    who: [['slook', [0.55, 0, -1.25], -46]],
    helm: [0.95, 0, -0.45],
    eye: [
      [-0.72, 1.98, -0.72],
      [0.1, 1.66, 0.35],
    ],
    eyePower: 1,
    frost: 0.1,
    key: [[1.6, 2.6, 0.8], [0.3, 1.5, -1.2], 0xcfe6ff, 10],
    fill: 0.4,
  },
  {
    c: [0.16, 1.66, -0.36],
    l: [0.4, 1.72, -1.35],
    f: 37,
    n: 0.2,
    who: [['slook', [0.45, 0, -1.25], -10]],
    eye: [
      [-0.35, 1.98, -0.2],
      [0.4, 1.7, -1.1],
    ],
    eyePower: 1,
    eyeLight: 0.35,
    frost: 0.28,
    visor: 1,
    key: [[1.1, 2.3, 0.1], [0.4, 1.65, -1.2], 0xc4deff, 5],
    fill: 0.34,
  },
  {
    c: [-0.35, 1.42, 0.85],
    l: [0.25, 1.62, -2.2],
    f: 48,
    n: 0.36,
    who: [['sshield', [-0.42, 0, -1.35], 30]],
    eye: [
      [1.35, 2.2, -1.7],
      [-0.3, 1.5, -1.2],
    ],
    eyePower: 1,
    frost: 0.42,
    crack: 1.35,
    visor: 0.5,
    key: [[0.3, 2.7, 0.8], [-0.3, 1.3, -1.3], 0xcfe2ff, 8],
    fill: 0.34,
  },
  {
    c: [-0.55, 1.45, 0.95],
    l: [1.5, 1.38, -1.15],
    f: 50,
    n: 0.4,
    who: [['sshield', [0.72, 0, -0.95], 58]],
    eye: [
      [1.5, 2.25, -2.0],
      [0.7, 1.5, -0.9],
    ],
    eyePower: 1.2,
    frost: 0.5,
    crack: 1.5,
    visor: 0.5,
    lock: 0.3,
    wind: 0.6,
    key: [[-0.6, 2.7, 0.7], [0.9, 1.3, -1], 0xffb090, 9],
    fill: 0.3,
  },
  {
    c: [0.95, 1.5, 1.35],
    l: [1.72, 1.3, -1.1],
    f: 48,
    n: 0.38,
    who: [['scling', [1.62, 0.06, -1.1], -90]],
    rail: [0.9, 1.3, -1.1],
    eye: [
      [0.35, 2.2, -1.75],
      [1.4, 1.3, -1.0],
    ],
    eyePower: 1.3,
    frost: 0.55,
    crack: 1.5,
    visor: 0.4,
    lock: 1,
    wind: 1.5,
    key: [[0.4, 2.7, 0.9], [1.6, 1.25, -1.1], 0xffc4a4, 15],
    fill: 0.34,
    steady: true,
  },
  {
    c: [0.0, 1.66, -1.35],
    l: [0.05, 1.82, -3.6],
    f: 46,
    n: 0.34,
    who: [['sdrift', [-0.02, 0.9, -5.7], 205]],
    eye: [
      [-0.72, 1.98, -2.55],
      [0.9, 1.72, -2.3],
    ],
    eyePower: 1.4,
    frost: 0.62,
    crack: 1.5,
    visor: 0.4,
    key: [[2.6, 4.0, -4.3], [0, 1.9, -5.7], 0xfff2e0, 34],
    fill: 0.16,
    lost: true,
    steady: true,
  },
  {
    c: [-0.5, 1.5, 2.35],
    l: [0.05, 1.5, -2],
    f: 49,
    n: 0.44,
    who: [['ssalute', [0.35, 0, -0.75], -6]],
    eye: [
      [-1.0, 1.55, -1.5],
      [-0.75, 0.2, -0.8],
    ],
    eyePower: 0,
    warm: 0.7,
    key: [[-1.4, 2.8, 1.8], [0.3, 1.3, -0.9], 0xfff0dc, 15],
    fill: 0.95,
    steady: true,
  },
];

export const voidship = {
  name: 'void',
  scenes,
  shade: [0.9, 1.0, 1.1],

  dress: (name, parts) => figure(parts, spacerMats),

  async build(stage) {
    const world = new THREE.Scene();
    world.background = new THREE.Color(0x000102);
    world.fog = new THREE.FogExp2(0x060b10, 0.03);
    world.environment = surroundings(
      stage.renderer,
      [0.016, 0.022, 0.03],
      [
        [0xbfe4ff, 7, [-1.6, 4, 0], 0.6, 3],
        [0xbfe4ff, 7, [1.6, 4, 0], 0.6, 3],
        [0x3f7fb0, 2.4, [-1, 0.5, -5], 5, 2.4],
        [0x20c0a8, 1.6, [0, -1, -4], 5, 0.5],
        [0x28323c, 1, [0, 0, 6], 8, 4],
      ],
    );
    const beam = spot(world, { angle: 0.3, soft: 0.25, near: 3, far: 20, bias: -0.0005, normalBias: 0.016, radius: 3 });
    beam.position.set(4.4, 6.6, -12);
    beam.target.position.set(-0.35, 0.6, -1.2);
    const key = spot(world, { far: 9 });
    const fill = new THREE.HemisphereLight(0xa8c8e0, 0x1a2026, 0.5);
    world.add(fill);
    const desk = new THREE.PointLight(0x46e0c4, 1, 3, 2);
    desk.position.set(0, 1.15, -2.65);
    const doorLight = new THREE.PointLight(0xff3018, 1, 4, 2);
    doorLight.position.set(LOCK.x - 0.6, LOCK.y + 0.5, LOCK.z);
    const helmLight = new THREE.PointLight(0x70e8dc, 0.5, 1.8, 2);
    const ship = bridge();
    const motes = dust(160);
    world.add(ship.group, motes, desk, doorLight, helmLight);
    const air = stage.air.uniforms;
    let now = scenes[0];

    return {
      world,
      beam,
      key,

      apply(scene, n) {
        now = scene;
        const won = Boolean(scene.warm);
        open.value = scene.visor ?? 0; // on a visor, this is the frost
        glow.value = scene.eyePower;
        ship.warden.power.value = scene.eyePower;
        ship.warden.reach(MOUNT, ...scene.eye);
        watcher.value.set(...scene.eye[0]);
        ship.screens.show(won ? 0 : n, won);
        ship.helm.visible = helmLight.visible = Boolean(scene.helm);
        if (scene.helm) {
          ship.helm.position.set(...scene.helm);
          helmLight.position.set(scene.helm[0], 1.3, scene.helm[2] - 0.15);
        }
        ship.rail.visible = Boolean(scene.rail);
        if (scene.rail) ship.rail.position.set(...scene.rail);
        ship.pane.uniforms.uFrost.value = scene.frost ?? 0;
        ship.pane.uniforms.uCrack.value = scene.crack ?? 0;
        ship.pane.uniforms.uWarn.value = scene.lock ? 1 : 0;
        ship.leaves.forEach((leaf, i) => {
          leaf.position.x = (i ? 1 : -1) * 0.79 * (scene.lock ?? 0);
          leaf.visible = (scene.lock ?? 0) < 1;
        });
        ship.wind.visible = Boolean(scene.wind);
        ship.loose.visible = Boolean(scene.wind);
        ship.wind.userData.force.value = scene.wind ?? 0;
        ship.sky.sun.visible = won;
        ship.sky.day.value = won ? 1 : 0;
        const alarm = scene.lock || scene.lost;
        ship.halo.material.color.setRGB(...(alarm ? [5, 0.35, 0.12] : won ? [0.4, 3, 2] : [2.6, 1.3, 0.2]));
        ship.low.color.setRGB(...(alarm ? [1.8, 0.12, 0.04] : n > 1 && !won ? [1.2, 0.55, 0.06] : [0.1, 1.0, 0.9]));
        const light = won ? 3.2 : [2.6, 1.5, 0.7, 0.5, 0.3, 0.3, 0.12][n];
        ship.lamps.color.setRGB(light * 0.9, light, light * 1.06);
        desk.color.set(won || n < 2 ? 0x46e0c4 : n < 4 ? 0xf0a23c : 0xff4a30);
        desk.intensity = 1.1;
        doorLight.intensity = alarm ? 4 : 0.3;
        beam.color.set(won ? 0xffdcae : 0xdcecff);
        beam.intensity = won ? 900 : 420;
        air.uColor.value.set(won ? 0xffd2a0 : 0x8fb4d2);
        air.uAmount.value = won ? 1.5 : 1.2;
        air.uBack.value = -3.6;
        world.environmentIntensity = won ? 0.9 : [0.6, 0.42, 0.34, 0.32, 0.28, 0.3, 0.16][n];
        fill.intensity = scene.fill;
        motes.visible = !scene.wind;
      },

      tick(t) {
        const pulse = 0.72 + 0.28 * Math.sin(t * 4.2);
        ship.warden.light.intensity = 2.6 * now.eyePower * (now.eyeLight ?? 1) * (0.9 + 0.1 * Math.sin(t * 3));
        ship.warden.blades.rotation.z = 0.25 * Math.sin(t * 0.7);
        if (now.lock) doorLight.intensity = 4.5 * pulse;
        ship.sky.station.rotation.z = 0.3 + t * 0.02;
        if (now.wind)
          ship.loose.children.forEach((thing, i) => {
            thing.rotation.x += 0.012 * thing.userData.spin * now.wind;
            thing.position.y += 0.0006 * Math.sin(t * 3 + i);
          });
      },
    };
  },
};
