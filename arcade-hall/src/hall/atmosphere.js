// Light: recessed warm downlights over the aisles, each laying a soft pool on
// the carpet. The room light is neutral and warm; zone colour is carried by
// the cabinets and the neon signs, not by the lights.
//
// Real lights are expensive, so a small fixed pool of point lights "roams":
// every few frames they move to the downlights nearest the camera. The light
// count never changes, so no shader ever recompiles (ADR-007 D4 tiers:
// high 6 lights, low 3, lite 0 — Lite relies on the pools and emissives).

import * as THREE from 'three';
import { DIM } from './layout.js';
import { canvasTexture, glowCanvas } from './textures.js';

const WARM = new THREE.Color(0xffe6c8);

export function buildAtmosphere(layout, { tier }) {
  const group = new THREE.Group();
  group.name = 'lighting';
  const H = layout.room.height;
  const poolTex = canvasTexture(glowCanvas(256, [[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,255,255,.5)'], [0.65, 'rgba(255,255,255,.12)'], [1, 'rgba(255,255,255,0)']]));
  const poolMat = new THREE.MeshBasicMaterial({ map: poolTex, color: WARM.clone().multiplyScalar(tier === 'lite' ? 0.2 : 0.11), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x2a2c33, roughness: 0.4, metalness: 0.6 });
  const lensMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe2b8).multiplyScalar(2.2) });
  const lensGeo = new THREE.CircleGeometry(0.075, 20);
  const trimGeo = new THREE.RingGeometry(0.075, 0.11, 24);
  const poolGeo = new THREE.PlaneGeometry(3.4, 3.4);

  // Downlights: over the central aisle and over each half-row's aisle, between rows.
  const spots = [];
  for (let r = 0; r < layout.room.rows; r++) {
    const z = -r * DIM.rowPitch + DIM.rowPitch / 2 + 0.2;
    for (const x of [0, -(DIM.rowInner + DIM.rowOuter) / 2, (DIM.rowInner + DIM.rowOuter) / 2]) spots.push(new THREE.Vector3(x, H - 0.01, z));
  }
  spots.push(new THREE.Vector3(0, H - 0.01, layout.room.counterZ + 1.6));
  spots.push(new THREE.Vector3(-4.8, H - 0.01, layout.room.counterZ + 1.6));
  spots.push(new THREE.Vector3(4.8, H - 0.01, layout.room.counterZ + 1.6));
  for (const p of spots) {
    const lens = new THREE.Mesh(lensGeo, lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.copy(p);
    const trim = new THREE.Mesh(trimGeo, trimMat);
    trim.rotation.x = Math.PI / 2;
    trim.position.copy(p).setY(H - 0.012);
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(p.x, 0.005, p.z);
    group.add(lens, trim, pool);
  }

  const nLights = tier === 'high' ? 6 : tier === 'low' ? 3 : 0;
  const lights = [];
  for (let i = 0; i < nLights; i++) {
    const L = new THREE.PointLight(WARM, 0, 7.5, 1.5);
    group.add(L);
    lights.push(L);
  }
  const tmp = new THREE.Vector3();
  let frame = 0;
  return {
    group,
    update(t, camera) {
      if (!lights.length || frame++ % 8) return;
      const cam = camera.getWorldPosition(tmp);
      const near = [...spots].sort((a, b) => a.distanceToSquared(cam) - b.distanceToSquared(cam)).slice(0, lights.length);
      near.forEach((p, i) => { lights[i].position.set(p.x, H - 0.35, p.z); lights[i].intensity = 9; });
    },
    setPixelScale() {},
    setReducedMotion() {},
  };
}
