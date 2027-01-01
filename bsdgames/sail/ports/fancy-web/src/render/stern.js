// The ship's name in gilt on a dark board across her counter, painted on a runtime canvas.

import * as THREE from 'three';
import { toShip } from './ship-models.js';

const W = 1024;
const H = 96;

function paintBoard(name, gold) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#17100a';
  g.fillRect(0, 0, W, H);
  const gilt = g.createLinearGradient(0, 0, 0, H);
  gilt.addColorStop(0, '#fff1b8');
  gilt.addColorStop(0.45, gold);
  gilt.addColorStop(1, '#5a4214');
  g.strokeStyle = gilt;
  g.lineWidth = 6;
  g.strokeRect(5, 5, W - 10, H - 10);
  g.fillStyle = gilt;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const letters = [...name.toUpperCase()].join('\u200a');
  let size = 66;
  do {
    g.font = `700 ${size}px Georgia, "Times New Roman", serif`;
    size -= 2;
  } while (g.measureText(letters).width > W * 0.9 && size > 12);
  g.fillText(letters, W / 2, H / 2 + 4);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** A strip that follows the curve of the counter; plan.board holds its lower and upper edge. */
export function nameBoard(plan, scale, name, gold) {
  const position = [];
  const uv = [];
  const index = [];
  const last = plan.board.length - 1;
  plan.board.forEach((edges, i) => {
    edges.forEach((p, k) => {
      position.push(...toShip(p).multiplyScalar(scale).toArray());
      uv.push(i / last, k);
    });
    if (i < last) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 2, i * 2 + 3, i * 2 + 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  const board = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: paintBoard(name, gold), roughness: 0.6, metalness: 0.1, side: THREE.DoubleSide }));
  board.raycast = () => {};
  return board;
}
