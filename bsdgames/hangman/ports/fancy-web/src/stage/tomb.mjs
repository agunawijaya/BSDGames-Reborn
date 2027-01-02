// The Pharaoh's Tomb: seven pictures and a morning. Each miss pours in more sand, and lets Amun-Rekh further out.
// level: the sand's height; heaps: how high it stands under each of the four spouts; lid: 0 shut, 1 ajar, 2 off;
// staff: where the priest holds it, and its lean.
import * as THREE from '../../vendor/three/three.mjs';
import { dust } from './crypt-room.mjs';
import { spot, surroundings } from './engine.mjs';
import { figure, open } from './paint.mjs';
import { mummyMats, priestMats } from './pharaoh.mjs';
import { tomb as buildTomb } from './tomb-room.mjs';

const none = [0, 0, 0, 0];
const scenes = [
  {
    c: [-0.35, 1.35, 2.5],
    l: [0.05, 1.5, -2],
    f: 48,
    n: 0.44,
    who: [['pcalm', [0.62, 0, -0.75], -22]],
    staff: [0.13, 1.2, -0.27, 0.03],
    lid: 0,
    level: -0.2,
    heaps: none,
    key: [[-1.8, 2.7, 1.7], [0.3, 1.2, -1], 0xffd9a0, 15],
    fill: 0.31,
  },
  {
    c: [0.55, 1.15, 1.35],
    l: [-0.35, 1.62, -1.4],
    f: 52,
    n: 0.36,
    who: [['plook', [0.25, 0, -0.55], -38]],
    staff: [-0.24, 1.18, -0.68, 0.04],
    lid: 0,
    level: -0.05,
    heaps: [0.75, 0, 0.35, 0],
    on: [1, 0, 1, 0],
    key: [[-0.4, 2.9, 1.3], [0.1, 1.3, -0.6], 0xffdcaa, 14],
    fill: 0.31,
    mouth: 1,
  },
  {
    c: [-0.5, 1.72, -2.0],
    l: [0.06, 1.86, -3.5],
    f: 44,
    n: 0.28,
    who: [['mpeek', [0.02, 0.44, -3.66], 0]],
    lid: 1,
    level: 0.08,
    heaps: [1, 0.6, 0.5, 0],
    on: [1, 1, 1, 0],
    key: [[-1.15, 1.75, -1.6], [0, 1.9, -3.3], 0xffc080, 7],
    fill: 0.22,
  },
  {
    c: [0.42, 0.98, 0.35],
    l: [-0.02, 1.38, -1.9],
    f: 45,
    n: 0.29,
    who: [['mwalk', [0, 0.16, -1.95], 2]],
    lid: 2,
    level: 0.3,
    heaps: [1.1, 0.9, 0.6, 0.3],
    on: [1, 1, 1, 1],
    key: [[-1.1, 1.9, 0.3], [0, 1.3, -1.7], 0xffcf98, 11],
    fill: 0.26,
  },
  {
    c: [0.02, 1.35, 2.0],
    l: [0.02, 1.3, -0.8],
    f: 45,
    n: 0.44,
    who: [
      ['mgrab', [-0.92, 0.02, -0.72], 80],
      ['pward', [0.86, 0, -0.62], -84],
    ],
    staff: [0.42, 1.44, -0.78, -0.12],
    lid: 2,
    level: 0.58,
    heaps: [1.15, 1.0, 0.7, 0.5],
    on: [1, 1, 1, 1],
    key: [[-0.1, 2.7, 1.9], [0, 1.2, -0.7], 0xffd6a4, 20],
    fill: 0.31,
    mouth: 1,
  },
  {
    c: [0.5, 1.62, 1.25],
    l: [0.02, 1.52, -0.9],
    f: 44,
    n: 0.33,
    who: [
      ['psink', [0.28, -0.03, -0.55], 6],
      ['mgrab', [-0.5, 0, -1.5], 42],
    ],
    lid: 2,
    level: 1.08,
    heaps: [1.1, 1.0, 0.7, 0.6],
    on: [1, 1, 1, 1],
    key: [[0.9, 2.7, 1.1], [0.05, 1.6, -0.8], 0xffdcb0, 13],
    fill: 0.28,
    mouth: 1,
  },
  {
    c: [0.06, 1.76, 0.32],
    l: [0.0, 1.66, -1.1],
    f: 46,
    n: 0.28,
    who: [['mgrab', [0, 0.1, -0.92], 2]],
    lid: 2,
    level: 1.2,
    heaps: [1.2, 1.1, 0.8, 0.5],
    on: [1, 1, 1, 1],
    lost: true,
    key: [[-0.75, 2.5, 0.25], [0, 1.6, -0.75], 0xffb070, 6],
    fill: 0.19,
    steady: true,
  },
  {
    c: [-0.35, 1.35, 2.5],
    l: [0.05, 1.5, -2],
    f: 48,
    n: 0.44,
    who: [['ppraise', [0.35, 0, -1.1], -4]],
    lid: 0,
    level: 0.0,
    heaps: [0.5, 0.45, 0.3, 0.3],
    warm: 1,
    key: [[1.6, 2.9, 1.9], [0.3, 1.3, -1], 0xfff0d0, 15],
    fill: 1,
    mouth: 1,
    steady: true,
  },
];

export const tomb = {
  name: 'tomb',
  scenes,
  shade: [0.97, 0.98, 1.0],

  dress: (name, parts) => figure(parts, name.startsWith('m') ? mummyMats : priestMats),

  async build(stage) {
    const world = new THREE.Scene();
    world.background = new THREE.Color(0x060302);
    world.fog = new THREE.FogExp2(0x1c1008, 0.05);
    world.environment = surroundings(
      stage.renderer,
      [0.03, 0.02, 0.012],
      [
        [0xffa050, 8, [-4, 1, 2], 1, 1.6],
        [0xffa050, 8, [4, 1, 1], 1, 1.6],
        [0xffe2b0, 8, [0.5, 5, -1], 1.6, 1.6],
        [0x5a3a20, 1, [0, 0, 6], 8, 4],
      ],
    );
    const beam = spot(world, { angle: 0.13, soft: 0.2, near: 3, far: 16, bias: -0.0005, normalBias: 0.014, radius: 3 });
    const key = spot(world, { far: 9 });
    const fill = new THREE.HemisphereLight(0xb4c0d2, 0x3a2814, 0.5);
    world.add(fill);
    const room = await buildTomb();
    const { shaft } = room;
    beam.position.set(shaft.x + 1.6, 11.2, shaft.z - 1.9);
    beam.target.position.set(shaft.x, 3.9, shaft.z);
    const motes = dust(520);
    world.add(room.group, motes);
    const air = stage.air.uniforms;
    let now = scenes[0];

    return {
      world,
      beam,
      key,

      apply(scene) {
        now = scene;
        const day = Boolean(scene.warm);
        open.value = scene.mouth ? 1 : 0;
        const [at, turn] = [
          [
            [0, 0, 0],
            [0, 0, 0],
          ],
          [
            [0.3, 0, 0.13],
            [0, 0.5, -0.03],
          ],
          [
            [1.02, -0.36, 0.12],
            [-0.16, 0.25, -0.62],
          ],
        ][scene.lid];
        room.lid.position.set(...at);
        room.lid.rotation.set(...turn, 'YXZ');
        const how = {
          level: scene.level,
          heaps: scene.heaps,
          hollow: scene.who.map(([, [x, , z]]) => [x, z, 0.3, scene.level > 0.2 ? 0.06 : 0]),
        };
        room.sand.mesh.visible = scene.level > -0.15;
        room.sand.pour(how);
        room.falls.forEach((fall, i) => {
          fall.visible = Boolean(scene.on?.[i]);
          const [x, z] = room.spouts[i];
          fall.userData.drop.value = 3.74 - Math.max(0, room.sand.heightAt(x, z, how));
        });
        room.staff.visible = Boolean(scene.staff);
        if (scene.staff) {
          const [x, y, z, lean] = scene.staff;
          room.staff.position.set(x, y, z);
          room.staff.rotation.set(0.04, 0, lean);
        }
        room.fires.forEach(({ blaze, light }, i) => {
          const lit = !scene.lost || i === 1;
          for (const f of blaze) f.visible = lit;
          light.userData.lit = lit ? 1 : 0;
        });
        beam.color.set(day ? 0xffe6bc : 0xdfe6ea);
        beam.intensity = day ? 1000 : scene.lost ? 120 : 250;
        air.uColor.value.set(day ? 0xffd9a0 : 0xd8cfb8);
        air.uAmount.value = (day ? 3 : 3) * (scene.on ? 1.15 : 1);
        air.uBack.value = -3.9;
        world.fog.color.set(day ? 0x3a2814 : 0x1c1008);
        world.environmentIntensity = day ? 0.75 : 0.42;
        fill.intensity = scene.fill;
      },

      tick(t) {
        room.fires.forEach(({ light }, i) => {
          light.intensity =
            light.userData.lit *
            5.2 *
            (0.86 + 0.1 * Math.sin(t * (8 + i * 1.3)) * Math.sin(t * 5.1 + i) + 0.06 * Math.sin(t * 19 + i));
        });
        if (!now.on) return;
        room.falls.forEach((fall, i) => (fall.rotation.y = i + t * 0.1));
      },
    };
  },
};
