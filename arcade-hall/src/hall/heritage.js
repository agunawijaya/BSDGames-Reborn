// The back of the arcade: the prize counter and the Hall of Fame wall.
//
//   the title in neon high on the back wall; HALL OF FAME in neon over a
//   fan-fold printout — the programs by year with their original authors
//   (from the manifest) and, below it, the wider story (docs/timeline.md);
//   a notice board of the seven "why BSDGames matters" cards (docs/heritage.md);
//   a long counter across the room — its glass section holds dm (built as that
//   exhibit), a hard-copy terminal sits on the right-hand end.

import * as THREE from 'three';
import { makeCanvas, canvasTexture } from './textures.js';
import { drawVector } from './vectorfont.js';
import { wallSign } from './signs.js';

export function buildHeritage(m, layout, kit) {
  const H = layout.heritage;
  const group = new THREE.Group();
  group.name = 'heritage';
  const hits = [];

  // ── the printout: two strips of green-bar paper, folded every 28 cm ──
  const { x, y, w, h } = H.printout;
  const programs = paintPrograms(m);
  const story = paintStory(m);
  for (const [canvas, cy, ch] of [[programs, y + h * 0.26, h * 0.56], [story, y - h * 0.36, h * 0.38]]) {
    const tex = canvasTexture(canvas, { aniso: 16 });
    const geo = new THREE.PlaneGeometry(w, ch, Math.round(w / 0.14), 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i) + w / 2;
      const tri = Math.abs(((px / 0.28) % 2) - 1); // fan-fold creases
      pos.setZ(i, tri * 0.018);
    }
    geo.computeVertexNormals();
    const paper = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, color: 0xd8d8d8, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.05 }));
    paper.position.set(x, cy, H.wallZ + 0.03);
    group.add(paper);
    hits.push(paper);
  }
  const pinMat = new THREE.MeshStandardMaterial({ color: 0xd8352b, roughness: 0.4 });
  for (let i = 0; i <= 8; i++) {
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), pinMat);
    pin.position.set(x - w / 2 + (i * w) / 8, y + h * 0.53, H.wallZ + 0.06);
    group.add(pin);
  }

  // ── neon: the title high up, HALL OF FAME over the printout ──
  const title = wallSign('BSD Arcade Hall', '#ff4fb4', { width: 4.4, size: 190 });
  title.group.position.set(0, 3.35, H.wallZ + 0.04);
  group.add(title.group);
  const years = m.games.map((g) => g.year).filter(Number.isFinite);
  const fame = wallSign(`Hall of Fame · ${Math.min(...years)}–${Math.max(...years)}`, '#ffb000', { width: 2.8, size: 130 });
  fame.group.position.set(0, 2.8, H.wallZ + 0.04);
  group.add(fame.group);

  // ── notice board: seven cards from heritage.md ──
  const bc = paintBoard(m);
  const bt = canvasTexture(bc);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.2), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.95, emissive: 0xffffff, emissiveMap: bt, emissiveIntensity: 0.12 }));
  board.position.set(H.board[0], H.board[1], H.board[2]);
  group.add(board);
  hits.push(board);

  // ── the counter: laminate, a brass kick rail, a glass section left for dm ──
  const C = H.counter;
  const gapL = -3.05, gapR = -1.75; // where the dm case stands (built as that exhibit)
  const topMat = new THREE.MeshStandardMaterial({ color: 0x2a2b31, roughness: 0.35, metalness: 0.2 });
  for (const [x0, x1] of [[C.x0, gapL], [gapR, C.x1]]) {
    const wd = x1 - x0, cx = (x0 + x1) / 2;
    const body = new THREE.Mesh(new THREE.BoxGeometry(wd, 1.0, C.depth), kit.shared.body);
    body.position.set(cx, 0.5, C.z);
    const topSlab = new THREE.Mesh(new THREE.BoxGeometry(wd + 0.04, 0.04, C.depth + 0.06), topMat);
    topSlab.position.set(cx, 1.02, C.z);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, wd, 10), kit.shared.brass);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(cx, 0.18, C.z + C.depth / 2 + 0.07);
    const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(wd, 0.012, 0.01), new THREE.MeshStandardMaterial({ color: 0xffe0b0, emissive: 0xffd08a, emissiveIntensity: 0.45 }));
    glowStrip.position.set(cx, 0.99, C.z + C.depth / 2 + 0.006);
    group.add(body, topSlab, rail, glowStrip);
  }

  // ── a hard-copy terminal on the counter's right-hand end ──
  const tt = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 0.52), kit.shared.deck);
  base.position.set(0, 1.14, 0.02);
  const platen = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 20), kit.shared.bezel);
  platen.rotation.z = Math.PI / 2;
  platen.position.set(0, 1.26, -0.12);
  const pc = makeCanvas(512, 512);
  paintTeletypePaper(pc, m);
  const paperTex = canvasTexture(pc);
  const roll = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.9, color: 0xcfcfcf, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: paperTex, emissiveIntensity: 0.04 }));
  roll.position.set(0, 1.51, -0.16);
  roll.rotation.x = -0.25;
  tt.add(base, platen, roll);
  tt.position.set(H.console[0], 0, H.console[2]);
  tt.rotation.y = -0.25;
  group.add(tt);
  hits.push(base, roll);

  return { group, hits, lampPos: new THREE.Vector3(H.console[0], 2.2, H.console[2] + 0.4) };
}

// ───────────── the printouts ─────────────

function greenBar(ctx, W, H, band = 34) {
  ctx.fillStyle = '#f2f0e6';
  ctx.fillRect(0, 0, W, H);
  for (let y = 44; y < H - 30; y += band * 2) { ctx.fillStyle = 'rgba(126,196,140,.26)'; ctx.fillRect(40, y, W - 80, band); }
  ctx.fillStyle = '#d8d4c6';
  for (let x = 20; x < W; x += 36) { for (const y of [14, H - 14]) { ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill(); } }
  ctx.strokeStyle = 'rgba(0,0,0,.08)';
  ctx.setLineDash([4, 6]);
  for (const y of [30, H - 30]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.setLineDash([]);
}

function ink(ctx, text, x, y, size, { weight = 500, color = '#262a3a', align = 'left' } = {}) {
  ctx.font = `${weight} ${size}px "IBM Plex Mono", monospace`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 0.8; // ribbon ink bleed
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 0;
  ctx.textAlign = 'left';
}

function paintPrograms(m) {
  const W = 4096, H = 720;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  greenBar(ctx, W, H);
  ink(ctx, 'BSDGAMES -- THE PROGRAMS AND THEIR AUTHORS, BY YEAR OF FIRST RELEASE', 60, 84, 30, { weight: 600 });
  ink(ctx, `${m.games.length} PROGRAMS   ${m.counts.playable} PLAYABLE TONIGHT   SOURCE: EVERY GAME'S README / ABOUT.MD`, W - 60, 84, 22, { align: 'right', color: '#5a5e70' });
  const byYear = new Map();
  for (const g of [...m.games].sort((a, b) => a.year - b.year || a.name.localeCompare(b.name))) {
    if (!byYear.has(g.year)) byYear.set(g.year, []);
    byYear.get(g.year).push(g);
  }
  const years = [...byYear.keys()];
  const colW = (W - 120) / years.length;
  years.forEach((yr, i) => {
    const x = 60 + i * colW;
    ink(ctx, String(yr), x + 4, 150, 34, { weight: 700, color: '#1d2130' });
    ctx.fillStyle = 'rgba(40,44,60,.35)';
    ctx.fillRect(x + 4, 160, colW - 20, 2);
    const list = byYear.get(yr);
    const lh = Math.min(64, (H - 200) / list.length);
    list.forEach((g, k) => {
      const yy = 196 + k * lh;
      ink(ctx, g.name, x + 4, yy, Math.min(24, lh * 0.5), { weight: 700, color: g.state === 'playable' ? '#10301a' : '#262a3a' });
      if (g.state === 'playable') { ctx.fillStyle = '#1e7a3a'; ctx.fillRect(x - 6, yy - 14, 5, 14); }
      const credit = (g.creditLine ?? '').toUpperCase();
      ink(ctx, credit.length > colW / 9.6 ? credit.slice(0, Math.floor(colW / 9.6) - 1) + '.' : credit, x + 4, yy + Math.min(22, lh * 0.42), Math.min(15, lh * 0.3), { color: '#4a4f62' });
    });
  });
  return c;
}

function paintStory(m) {
  const W = 4096, H = 480;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  greenBar(ctx, W, H, 30);
  ink(ctx, 'THE WIDER STORY', 60, 78, 28, { weight: 600, color: '#8a1f16' });
  const ev = [...m.heritage.events].sort((a, b) => a.year - b.year);
  const colW = (W - 120) / ev.length;
  ev.forEach((e, i) => {
    const x = 60 + i * colW;
    ink(ctx, e.yearText, x + 4, 140, 30, { weight: 700, color: '#8a1f16' });
    const words = e.label.toUpperCase().split(' ');
    let line = '', row = 0;
    const put = (t) => { ink(ctx, t, x + 4, 184 + row * 30, 19, { weight: 600 }); row++; };
    for (const wd of words) { if ((line + ' ' + wd).trim().length * 11.4 > colW - 16) { put(line.trim()); line = wd; } else line += ' ' + wd; }
    if (line.trim()) put(line.trim());
    if (e.detail) {
      let l2 = '';
      for (const wd of e.detail.split(' ')) {
        if ((l2 + ' ' + wd).trim().length * 9 > colW - 16) { ink(ctx, l2.trim(), x + 4, 184 + row * 30, 15, { color: '#4a4f62' }); row++; l2 = wd; }
        else l2 += ' ' + wd;
      }
      if (l2.trim()) ink(ctx, l2.trim(), x + 4, 184 + row * 30, 15, { color: '#4a4f62' });
    }
  });
  return c;
}

function paintBoard(m) {
  const W = 1024, H = 820;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5b4631'; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 3000; i++) { ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.25})`; ctx.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
  ctx.strokeStyle = '#2d2116'; ctx.lineWidth = 22; ctx.strokeRect(0, 0, W, H);
  drawVector(ctx, 'WHY BSDGAMES MATTERS', W / 2, 74, { size: 40, color: '#ffb000', align: 'center', glow: 0 });
  const cards = m.heritage.sections;
  cards.forEach((s, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 60 + col * 470 + (row % 2) * 12, y = 110 + row * 170;
    ctx.save();
    ctx.translate(x + 200, y + 70);
    ctx.rotate((i % 3 - 1) * 0.02);
    ctx.fillStyle = '#f4efe2'; ctx.fillRect(-200, -70, 420, 150);
    ctx.fillStyle = '#d8352b'; ctx.beginPath(); ctx.arc(0, -58, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1d2130'; ctx.font = '700 26px "IBM Plex Sans Condensed", sans-serif';
    ctx.fillText(`${i + 1}. ${s.title}`.slice(0, 34), -186, -24);
    ctx.font = '400 19px "IBM Plex Sans Condensed", sans-serif'; ctx.fillStyle = '#3a3e4c';
    const words = s.text.split(' ');
    let line = '', n = 0;
    for (const wd of words) {
      if (ctx.measureText(line + ' ' + wd).width > 390) { ctx.fillText(line.trim(), -186, 6 + n * 24); n++; line = wd; if (n >= 3) break; }
      else line += ' ' + wd;
    }
    if (n < 3 && line.trim()) ctx.fillText(line.trim(), -186, 6 + n * 24);
    ctx.restore();
  });
  return c;
}

function paintTeletypePaper(c, m) {
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#efece0'; ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#2b2e3c';
  ctx.font = '500 20px "IBM Plex Mono", monospace';
  const lines = [
    'login: operator',
    'Password:',
    '% ls /usr/games | wc -l',
    `      ${m.games.length}`,
    '% cat /etc/motd',
    'Arcade open all night.',
    `${m.counts.playable} cabinets powered,`,
    `${m.counts.comingSoon} waiting, ${m.counts.notPlanned} under glass.`,
    '% _',
  ];
  lines.forEach((l, i) => ctx.fillText(l, 22, 44 + i * 30));
}
