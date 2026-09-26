// The arcade room: blacklight carpet, matte black walls and ceiling, an
// entrance landing with three lit steps down onto the floor. The room itself
// is neutral and dark — the colour belongs to the cabinets and a few neon
// signs (art-direction.md).

import * as THREE from 'three';
import { DIM } from './layout.js';
import { carpetCanvases, wallPanelCanvas, canvasTexture } from './textures.js';

export function buildRoom(layout, { tier }) {
  const group = new THREE.Group();
  group.name = 'room';
  const { room } = layout;
  const W = room.maxX - room.minX;
  const L = room.maxZ - room.minZ;
  const cz = (room.maxZ + room.minZ) / 2;
  const H = room.height;
  const disposables = [];
  const track = (x) => { disposables.push(x); return x; };

  // ── carpet (fluorescent inks glow faintly, as under UV tubes) ──
  const cc = carpetCanvases(tier === 'lite' ? 512 : 1024);
  const carpetMap = track(canvasTexture(cc.map, { repeat: [W / 2, L / 2] }));
  const carpetGlow = track(canvasTexture(cc.glow, { repeat: [W / 2, L / 2] }));
  const carpetMat = track(new THREE.MeshStandardMaterial({ map: carpetMap, emissiveMap: carpetGlow, emissive: 0xffffff, emissiveIntensity: tier === 'lite' ? 0.24 : 0.13, roughness: 1, metalness: 0 }));
  const floor = new THREE.Mesh(track(new THREE.PlaneGeometry(W, L)), carpetMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, cz);
  group.add(floor);

  // ── walls: matte black panels, a slightly lighter skirting ──
  const panel = track(canvasTexture(wallPanelCanvas(tier === 'lite' ? 256 : 512)));
  const wallMat = (len) => {
    const t = panel.clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(len / 2.4, H / 2.4);
    t.needsUpdate = true;
    track(t);
    return track(new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, metalness: 0 }));
  };
  const skirtMat = track(new THREE.MeshStandardMaterial({ color: 0x24262d, roughness: 0.6 }));
  const addWall = (w, x, z, rotY, h = H, y = H / 2) => {
    const m = new THREE.Mesh(track(new THREE.PlaneGeometry(w, h)), wallMat(w));
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    group.add(m);
    const s = new THREE.Mesh(track(new THREE.PlaneGeometry(w, 0.12)), skirtMat);
    s.position.set(x, 0.06, z);
    s.rotation.y = rotY;
    s.translateZ(0.004);
    group.add(s);
  };
  addWall(L, room.minX, cz, Math.PI / 2);
  addWall(L, room.maxX, cz, -Math.PI / 2);
  addWall(W, 0, room.minZ, 0);
  const doorHalf = 1.1;
  const side = W / 2 - doorHalf;
  addWall(side, -(doorHalf + side / 2), room.maxZ, Math.PI);
  addWall(side, doorHalf + side / 2, room.maxZ, Math.PI);
  addWall(doorHalf * 2, 0, room.maxZ, Math.PI, 0.9, H - 0.45);

  // ── ceiling: black ──
  const ceiling = new THREE.Mesh(track(new THREE.PlaneGeometry(W, L)), track(new THREE.MeshStandardMaterial({ color: 0x07080a, roughness: 1 })));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, H, cz);
  group.add(ceiling);

  // ── entrance landing: a raised platform and three steps down, each nosing lit ──
  const Ld = DIM.landing;
  const landingMat = track(new THREE.MeshStandardMaterial({ color: 0x1b1c22, roughness: 0.85 }));
  const top = new THREE.Mesh(track(new THREE.BoxGeometry(W, Ld.h, Ld.z1 - Ld.z0)), landingMat);
  top.position.set(0, Ld.h / 2, (Ld.z0 + Ld.z1) / 2);
  group.add(top);
  const landingCarpet = new THREE.Mesh(track(new THREE.PlaneGeometry(W, Ld.z1 - Ld.z0)), carpetMat);
  landingCarpet.rotation.x = -Math.PI / 2;
  landingCarpet.position.set(0, Ld.h + 0.002, (Ld.z0 + Ld.z1) / 2);
  group.add(landingCarpet);
  const nosing = track(new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffd9a0, emissiveIntensity: 1.1 }));
  const stepH = Ld.h / Ld.steps, stepD = 0.3, stepW = 3.2;
  for (let i = 0; i < Ld.steps; i++) {
    const h = Ld.h - (i + 1) * stepH; // steps descend toward -z
    if (h > 0.001) {
      const st = new THREE.Mesh(track(new THREE.BoxGeometry(stepW, h, stepD)), landingMat);
      st.position.set(0, h / 2, Ld.z0 - (i + 0.5) * stepD);
      group.add(st);
    }
    const strip = new THREE.Mesh(track(new THREE.BoxGeometry(i === 0 ? W : stepW, 0.012, 0.02)), nosing);
    strip.position.set(0, Ld.h - i * stepH + 0.002, Ld.z0 - i * stepD - 0.01);
    group.add(strip);
  }
  // a rail along the landing edge, open where the steps go down
  const railMat = track(new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.3, metalness: 0.85 }));
  for (const sx of [-1, 1]) {
    const len = W / 2 - stepW / 2 - 0.3;
    const rail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, len, 10)), railMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(sx * (stepW / 2 + len / 2), Ld.h + 0.95, Ld.z0 + 0.08);
    group.add(rail);
    for (let k = 0; k <= 4; k++) {
      const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 0.95, 8)), railMat);
      post.position.set(sx * (stepW / 2 + (k * len) / 4), Ld.h + 0.475, Ld.z0 + 0.08);
      group.add(post);
    }
  }

  return {
    group,
    mirror: null,
    update() {},
    setReducedMotion() {},
    dispose() { disposables.forEach((d) => d.dispose?.()); },
  };
}
