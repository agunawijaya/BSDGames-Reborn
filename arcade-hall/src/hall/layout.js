// Floor plan of the arcade, computed from the manifest.
//
//   back wall:  HALL OF FAME (timeline)  ·  prize counter (dm under glass)
//   ─────────────────────────────────────────────────────────────
//   row 4   ▯ ▯ ▯ ▯ ▯   (zone 9)    │    (zone 10)  ▯ ▯ ▯
//   row 3   ▯ ▯ ▯ ▯     (zone 7)    │    (zone 8)   ▯ ▯ ▯ ▯
//   …                            central aisle
//   row 0   ▯ ▯ ▯ ▯     (zone 1)    │    (zone 2)   ▯ ▯ ▯ ▯ ▯
//   ─────────────── entrance landing, three steps down ───────────
//
// Every cabinet faces the entrance (+z). Zones fill half-rows in catalog
// order — left half, right half, next row — so the floor reads like a page.
// Administration (dm) is the museum piece in the prize counter.
//
// Navigation order is left to right on screen: the camera always looks down
// -z at a row, so screen-right is +x everywhere, and → runs from the left
// half of a row straight on into its right half.

export const DIM = {
  aisleHalf: 1.6,      // half-width of the central aisle
  rowInner: 1.95,      // |x| where a half-row starts
  rowOuter: 7.35,      // |x| where a half-row ends
  wallX: 8.3,          // side walls
  rowPitch: 5.0,       // distance between rows (cabinet depth + a 4 m aisle)
  landing: { z0: 4.4, z1: 8.2, h: 0.45, steps: 3 },
  backGap: 3.4,        // from the last row to the prize counter
  counterDepth: 0.75,
  hallOfFame: 2.1,     // counter to back wall
  height: 3.7,
  maxGap: 0.55,        // widest gap between neighbours in a row
};

// Footprints (half extents in the exhibit's local frame: x = width, z = depth).
const HALF = { cabinet: [0.4, 0.46], desk: [0.45, 0.5], case: [0.6, 0.4], vitrine: [0.34, 0.34] };
// Not planned: a glass case in its zone's row (dm, alone in Administration, sits in the prize counter).
const kindOf = (g) => (g.state === 'not-planned' ? (g.categoryId === 'administration' ? 'case' : 'vitrine') : g.kind === 'bundle' ? 'desk' : 'cabinet');

/** World-space axis-aligned footprint of an exhibit or an obstacle: { x, z, hx, hz }. */
export function footprint(e) {
  const [w, d] = HALF[e.kind];
  const c = Math.abs(Math.cos(e.yaw)), s = Math.abs(Math.sin(e.yaw));
  return { x: e.pos[0], z: e.pos[2], hx: w * c + d * s, hz: w * s + d * c };
}
export const overlaps = (a, b) => Math.abs(a.x - b.x) < a.hx + b.hx && Math.abs(a.z - b.z) < a.hz + b.hz;

export function computeLayout(m) {
  const zones = m.zones;
  const onFloor = zones.filter((z) => z.id !== 'administration');
  const admin = zones.find((z) => z.id === 'administration');
  const rows = Math.ceil(onFloor.length / 2);
  const lastRowZ = -(rows - 1) * DIM.rowPitch;
  const counterZ = lastRowZ - DIM.backGap;
  const backZ = counterZ - DIM.hallOfFame;
  const room = { minX: -DIM.wallX, maxX: DIM.wallX, minZ: backZ, maxZ: DIM.landing.z1, height: DIM.height, rows, counterZ, backZ };

  const bays = [];
  const exhibits = [];
  onFloor.forEach((z, i) => {
    const row = Math.floor(i / 2);
    const side = i % 2 === 0 ? -1 : 1;
    const rz = -row * DIM.rowPitch;
    const cx = side * (DIM.rowInner + DIM.rowOuter) / 2;
    const bay = {
      zone: z, row, side, cz: rz, cx,
      center: [cx, 0, rz],
      signPos: [cx, 2.95, rz - 0.15],
      stop: { pos: [cx, 1.72, rz + 3.95], look: [cx, 1.25, rz] },
    };
    bays.push(bay);
    // Pack the half-row: evenly spaced, centred, never wider than the half-row.
    const widths = z.games.map((g) => HALF[kindOf(g)][0] * 2);
    const span = DIM.rowOuter - DIM.rowInner;
    const free = span - widths.reduce((a, b) => a + b, 0);
    const gap = z.games.length > 1 ? Math.min(DIM.maxGap, free / (z.games.length - 1)) : 0;
    const total = widths.reduce((a, b) => a + b, 0) + gap * (z.games.length - 1);
    let x = cx - total / 2;
    const placed = z.games.map((g, k) => {
      const xc = x + widths[k] / 2;
      x += widths[k] + gap;
      return exhibitAt(g, [xc, 0, rz], 0, bay);
    });
    placed.sort((a, b) => a.pos[0] - b.pos[0]); // left to right on screen
    exhibits.push(...placed);
  });

  // The prize counter at the back: dm in its glass case, left of centre.
  if (admin) {
    const bay = {
      zone: admin, row: rows, side: -1, cz: counterZ, cx: -2.4,
      center: [-2.4, 0, counterZ],
      signPos: [-2.4, 2.62, counterZ + 0.2],
      stop: { pos: [-2.1, 1.62, counterZ + 2.9], look: [-2.4, 1.05, counterZ] },
    };
    bays.push(bay);
    admin.games.forEach((g, k) => exhibits.push(exhibitAt(g, [-2.4 + k * 1.4, 0, counterZ], 0, bay)));
  }

  const heritage = {
    wallZ: backZ + 0.02,
    printout: { x: 0, y: 1.8, w: 10.5, h: 1.35 },
    console: [2.6, 0, counterZ],
    board: [-6.4, 1.55, backZ + 0.03],
    signPos: [0, 3.12, backZ + 0.05],
    counter: { x0: -4.2, x1: 4.2, z: counterZ, depth: DIM.counterDepth },
    stop: { pos: [0.6, 1.7, counterZ + 3.6], look: [0.4, 1.75, backZ] },
  };
  const entrance = {
    board: [0, 3.0, DIM.landing.z0 - 1.0],
    stop: { pos: [0, DIM.landing.h + 1.72, DIM.landing.z1 - 1.0], look: [0, 1.0, lastRowZ - 2] },
  };
  exhibits.forEach((e, i) => { e.index = i; });

  // Solid things exhibits must not touch (tests check footprints against these).
  const obstacles = [
    { name: 'landing', x: 0, z: (DIM.landing.z0 + DIM.landing.z1) / 2, hx: DIM.wallX, hz: (DIM.landing.z1 - DIM.landing.z0) / 2 },
    { name: 'counter-right', x: (0.2 + heritage.counter.x1) / 2, z: counterZ, hx: (heritage.counter.x1 - 0.2) / 2, hz: DIM.counterDepth / 2 },
  ];
  return { room, bays, exhibits, heritage, entrance, obstacles, racks: [] };
}

function exhibitAt(g, pos, yaw, bay) {
  const kind = kindOf(g);
  const fx = Math.sin(yaw), fz = Math.cos(yaw); // local +z (front) in world
  const dist = kind === 'case' ? 2.1 : kind === 'desk' ? 1.45 : kind === 'vitrine' ? 1.55 : 1.95;
  const eye = kind === 'desk' ? 1.55 : kind === 'vitrine' ? 1.5 : 1.52;
  const lookY = kind === 'case' ? 1.0 : kind === 'desk' ? 0.72 : kind === 'vitrine' ? 1.05 : 1.34;
  // a few centimetres off-axis so the cabinet reads as an object, not a flat screen
  const sideX = Math.cos(yaw) * 0.2, sideZ = -Math.sin(yaw) * 0.2;
  return {
    game: g, kind, bay, pos, yaw,
    front: [fx, 0, fz],
    stop: {
      pos: [pos[0] + fx * dist + sideX, eye, pos[2] + fz * dist + sideZ],
      look: [pos[0] + fx * 0.05, lookY, pos[2] + fz * 0.05],
    },
  };
}
