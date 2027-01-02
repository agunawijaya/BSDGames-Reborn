/* The cave's art, drawn when the page opens: no image files. Every function returns a canvas. */
(function () {
  'use strict';

  const TAU = Math.PI * 2;

  function sheet(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return [canvas, canvas.getContext('2d')];
  }

  function dice(seed) {
    let s = (seed * 7919) % 2147483647 || 1;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }

  // ---- noise, for the rock

  function hash(x, y) {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function noise(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const top = hash(ix, iy) + (hash(ix + 1, iy) - hash(ix, iy)) * u;
    const low = hash(ix, iy + 1) + (hash(ix + 1, iy + 1) - hash(ix, iy + 1)) * u;
    return top + (low - top) * v;
  }

  /** How far a point of the cave's wall stands out: broad bulges, broken beds of rock, then grit. */
  function relief(x, y) {
    const lean = y + x * 0.22 + noise(x * 0.9, y * 0.9) * 1.1;
    const bed = lean * 2.1;
    const step = bed - Math.floor(bed);
    const wx = x + noise(x * 3 + 70, y * 3) * 0.3;
    const wy = y + noise(x * 3, y * 3 + 70) * 0.3;
    const crag = Math.abs(noise(wx * 5.2 + 9, wy * 3.4) * 2 - 1);
    const crack = Math.abs(noise(wx * 2.2, wy * 3.1 + 20) * 2 - 1);
    return (
      noise(x * 0.8, y * 0.8 + 40) * 1.5 +
      step * step * 0.42 * noise(x * 1.4 + 3, Math.floor(bed) * 7.3) +
      crag * 0.2 +
      Math.min(crack, 0.035) * 2.4 +
      noise(wx * 12, wy * 12) * 0.12 +
      noise(x * 27, y * 27) * 0.05
    );
  }

  /**
   * The cave's wall behind the gates. Lit from the gates' own cold light below and a little daylight above,
   * and worked out at a modest size: it is dark, and it is scaled up once.
   */
  function wall(width, height, seed) {
    const w = Math.min(880, Math.max(320, Math.round(width * 0.6)));
    const h = Math.round((w * height) / width);
    const [canvas, pen] = sheet(w, h);
    const image = pen.createImageData(w, h);
    const unit = 3.4 / h;
    const ox = (seed % 97) * 5.3;
    const row = new Float32Array(w + 1);
    for (let x = 0; x <= w; x++) row[x] = relief(x * unit + ox, 0);
    let p = 0;
    for (let y = 0; y < h; y++) {
      const fall = y / h;
      let here = row[0];
      for (let x = 0; x < w; x++) {
        const right = row[x + 1];
        const below = relief(x * unit + ox, (y + 1) * unit);
        const dx = (right - here) / unit;
        const dy = (below - here) / unit;
        const long = Math.sqrt(dx * dx * 0.05 + dy * dy * 0.05 + 1);
        const side = (dx * 0.2236) / long;
        const up = (dy * 0.2236) / long;
        const face = 1 / long;
        const glow = gateLight((x / w) * width, y * (height / h), width, height);
        const cold = Math.max(0, face * 0.5 - up * 0.75) * glow;
        const sky = Math.max(0, face * 0.35 + up * 0.8 + side * 0.35) * (1 - fall) * (1 - fall) * 0.55;
        const deep = 0.35 + 0.65 * Math.min(1, Math.max(0, (here - 0.2) * 0.85));
        const tone = (0.75 + 0.5 * noise(x * unit * 2 + 60, y * unit * 2)) * deep;
        image.data[p++] = (8 + 46 * cold + 84 * sky) * tone;
        image.data[p++] = (12 + 124 * cold + 102 * sky) * tone;
        image.data[p++] = (18 + 150 * cold + 118 * sky) * tone;
        image.data[p++] = 255;
        row[x] = below;
        here = right;
      }
      row[w] = relief(w * unit + ox, (y + 1) * unit);
    }
    pen.putImageData(image, 0, 0);
    return canvas;
  }

  /** What the three gates throw on the rock around them. */
  function gateLight(x, y, width, height) {
    let sum = 0;
    for (const [at, rx, top] of [
      [0.21, 165, 250],
      [0.5, 205, 275],
      [0.79, 165, 250],
    ]) {
      const dx = (x - width * at) / rx;
      const dy = (y - (height - 85 - top)) / 255;
      const d = dx * dx + dy * dy;
      sum += 1 / (1 + d * d * 1.5);
    }
    return Math.min(1.15, sum);
  }

  // ---- the gates

  const GATE = { w: 680, h: 920 };
  const SPRING = 330; // where the arch begins
  const OUT = 300; // half-width of the arch, outside and inside
  const IN = 218;
  const MID = GATE.w / 2;

  /** The signs of whoever cut these doors: a staff, and strokes that lean on it. Nobody can read them. */
  function sign(pen, size, random) {
    pen.beginPath();
    pen.moveTo(0, -size);
    pen.lineTo(0, size);
    const strokes = 1 + Math.floor(random() * 3);
    for (let k = 0; k < strokes; k++) {
      const y = -size + size * 2 * random();
      const side = random() < 0.5 ? -1 : 1;
      const lean = (random() - 0.5) * size * 1.3;
      pen.moveTo(0, y);
      pen.lineTo(side * size * 0.62, y + lean);
      if (random() < 0.35) pen.lineTo(0, Math.max(-size, Math.min(size, y + lean * 2)));
    }
    if (random() < 0.3) {
      const y = (random() - 0.5) * size;
      pen.moveTo(size * 0.72, y - 3);
      pen.lineTo(size * 0.72, y + 3);
    }
    pen.stroke();
  }

  /** The stone itself: two piers and an arch of eleven wedges. */
  function gateStone() {
    const [canvas, pen] = sheet(GATE.w, GATE.h);
    const random = dice(31);
    const slab = (path, tone) => {
      pen.save();
      pen.beginPath();
      path();
      pen.closePath();
      pen.fillStyle = `rgb(${24 * tone},${33 * tone},${42 * tone})`;
      pen.fill();
      pen.clip();
      for (let k = 0; k < 160; k++) {
        pen.fillStyle = random() < 0.5 ? 'rgba(0,0,0,.10)' : 'rgba(150,190,205,.045)';
        pen.beginPath();
        pen.ellipse(random() * GATE.w, random() * GATE.h, 4 + random() * 26, 2 + random() * 9, random() * 3, 0, TAU);
        pen.fill();
      }
      pen.lineWidth = 7;
      pen.strokeStyle = 'rgba(0,0,0,.55)';
      pen.stroke();
      pen.restore();
      pen.save();
      pen.translate(1.5, 2);
      pen.lineWidth = 1.4;
      pen.strokeStyle = 'rgba(150,200,215,.20)';
      pen.beginPath();
      path();
      pen.closePath();
      pen.stroke();
      pen.restore();
    };
    const wedges = 11;
    for (let k = 0; k < wedges; k++) {
      const a = Math.PI + (k / wedges) * Math.PI;
      const b = Math.PI + ((k + 1) / wedges) * Math.PI;
      const key = k === 5;
      slab(
        () => {
          pen.arc(MID, SPRING, OUT, a, b);
          pen.arc(MID, SPRING, IN, b, a, true);
        },
        0.85 + random() * 0.35 + (key ? 0.2 : 0),
      );
    }
    for (const s of [-1, 1]) {
      const x = MID + s * (OUT + IN) * 0.5;
      const block = (y, h, half, tone) => slab(() => pen.rect(x - half, y, half * 2, h), tone);
      block(SPRING, 30, 56, 1.25);
      block(SPRING + 30, 16, 48, 0.9);
      for (let k = 0; k < 4; k++) block(SPRING + 46 + k * 115, 115, 39, 0.85 + random() * 0.3);
      block(SPRING + 506, 24, 48, 1.0);
      block(SPRING + 530, 60, 58, 1.2);
    }
    return canvas;
  }

  /** What shines in the stone: signs round the arch, knotwork down the piers, a lamp over the keystone. */
  function gateGlow() {
    const [canvas, pen] = sheet(GATE.w, GATE.h);
    const [lines, ink] = sheet(GATE.w, GATE.h);
    const random = dice(77);
    ink.strokeStyle = ink.fillStyle = '#c9f7ff';
    ink.lineCap = ink.lineJoin = 'round';
    const line = (width, draw) => {
      ink.lineWidth = width;
      ink.beginPath();
      draw();
      ink.stroke();
    };
    for (const [r, width] of [
      [OUT - 7, 3],
      [OUT - 15, 1.3],
      [IN + 15, 1.3],
      [IN + 7, 3],
    ])
      line(width, () => ink.arc(MID, SPRING, r, Math.PI, TAU));
    const many = 34;
    for (let k = 0; k < many; k++) {
      if (k > 14 && k < 19) continue; // the keystone's place
      const a = Math.PI + ((k + 0.5) / many) * Math.PI;
      ink.save();
      ink.translate(MID + Math.cos(a) * (OUT + IN) * 0.5, SPRING + Math.sin(a) * (OUT + IN) * 0.5);
      ink.rotate(a + Math.PI / 2);
      ink.lineWidth = 3;
      sign(ink, 15, random);
      ink.restore();
    }

    // the lamp: a star of eight points between two crescents
    const top = SPRING - (OUT + IN) * 0.5 - 4;
    line(2.4, () => {
      for (let k = 0; k <= 16; k++) {
        const r = k % 2 ? 10 : k % 4 ? 20 : 31;
        ink.lineTo(MID + Math.sin((k * Math.PI) / 8) * r, top - Math.cos((k * Math.PI) / 8) * r);
      }
    });
    for (const s of [-1, 1]) {
      line(2.2, () => ink.arc(MID + s * 30, top, 24, s > 0 ? -1.15 : Math.PI - 1.15, s > 0 ? 1.15 : Math.PI + 1.15));
      // a flame-shaped leaf on each shoulder of the arch
      for (const t of [0.5, 0.78, 1.06, 1.34]) {
        const x = MID + s * Math.cos(t) * (OUT + 4);
        const y = SPRING - Math.sin(t) * (OUT + 4);
        line(2, () => {
          ink.moveTo(x, y);
          ink.quadraticCurveTo(x + s * 22, y - 2, x + s * 16, y - 24);
          ink.quadraticCurveTo(x + s * 4, y - 16, x, y);
        });
      }
    }

    for (const s of [-1, 1]) {
      const x = MID + s * (OUT + IN) * 0.5;
      line(3, () => ink.rect(x - 50, SPRING + 5, 100, 20));
      line(1.3, () => {
        for (let k = 0; k < 9; k++) {
          ink.moveTo(x - 44 + k * 10, SPRING + 20);
          ink.lineTo(x - 39 + k * 10, SPRING + 10);
          ink.lineTo(x - 34 + k * 10, SPRING + 20);
        }
      });
      line(2.6, () => {
        ink.moveTo(x - 33, SPRING + 50);
        ink.lineTo(x - 33, SPRING + 502);
        ink.moveTo(x + 33, SPRING + 50);
        ink.lineTo(x + 33, SPRING + 502);
      });
      knot(ink, x, SPRING + 62, 426, 21);
      line(3, () => ink.rect(x - 52, SPRING + 536, 104, 46));
      ink.save();
      ink.lineWidth = 2.6;
      for (const d of [-30, 0, 30]) {
        ink.setTransform(1, 0, 0, 1, x + d, SPRING + 559);
        sign(ink, 13, random);
      }
      ink.restore();
    }

    pen.globalCompositeOperation = 'lighter';
    for (const [blur, alpha] of [
      [22, 0.75],
      [8, 0.7],
      [0, 0.9],
    ]) {
      pen.filter = blur ? `blur(${blur}px) hue-rotate(6deg) saturate(3)` : 'none';
      pen.globalAlpha = alpha;
      pen.drawImage(lines, 0, 0);
    }
    return canvas;
  }

  /** Two cords that pass over and under each other, with a lozenge in every eye. */
  function knot(ink, x, y, height, half) {
    const turns = 6;
    const step = height / turns;
    const cord = (phase) => {
      for (let k = 0; k <= turns * 24; k++) {
        const t = (k / 24) * Math.PI + phase;
        // where this cord goes under, leave a gap
        const under = Math.abs(Math.cos(t)) < 0.17 && Math.floor(k / 24 + (phase ? 1 : 0)) % 2 === 0;
        const px = x + Math.cos(t) * half;
        const py = y + (k / 24) * step;
        if (under || k === 0) ink.moveTo(px, py);
        else ink.lineTo(px, py);
      }
    };
    for (const phase of [0, Math.PI]) {
      ink.lineWidth = 3;
      ink.beginPath();
      cord(phase);
      ink.stroke();
    }
    for (let k = 0; k <= turns; k++) {
      const cy = y + k * step;
      ink.lineWidth = 2;
      ink.beginPath();
      ink.moveTo(x, cy - 12);
      ink.lineTo(x + 8, cy);
      ink.lineTo(x, cy + 12);
      ink.lineTo(x - 8, cy);
      ink.closePath();
      ink.stroke();
    }
  }

  // ---- what grows here

  function leaf(pen, x, y, size, angle, tone) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(angle);
    pen.scale(size, size);
    const shade = pen.createLinearGradient(-0.5, 0, 0.5, 0.3);
    shade.addColorStop(0, `hsl(${92 + tone * 20} 42% ${30 + tone * 16}%)`);
    shade.addColorStop(0.5, `hsl(${100 + tone * 16} 45% ${20 + tone * 11}%)`);
    shade.addColorStop(1, `hsl(${108 + tone * 16} 48% ${11 + tone * 8}%)`);
    pen.fillStyle = shade;
    // three lobes and a point, as ivy has
    pen.beginPath();
    pen.moveTo(0, 0);
    pen.bezierCurveTo(-0.16, -0.16, -0.46, -0.12, -0.56, 0.1);
    pen.quadraticCurveTo(-0.42, 0.2, -0.34, 0.36);
    pen.bezierCurveTo(-0.32, 0.62, -0.12, 0.82, 0, 1.02);
    pen.bezierCurveTo(0.12, 0.82, 0.32, 0.62, 0.34, 0.36);
    pen.quadraticCurveTo(0.42, 0.2, 0.56, 0.1);
    pen.bezierCurveTo(0.46, -0.12, 0.16, -0.16, 0, 0);
    pen.fill();
    pen.strokeStyle = `hsl(88 40% ${44 + tone * 14}% / .55)`;
    pen.lineWidth = 0.035;
    pen.beginPath();
    for (const [lx, ly] of [
      [0, 0.9],
      [-0.42, 0.12],
      [0.42, 0.12],
      [-0.24, 0.48],
      [0.24, 0.48],
    ]) {
      pen.moveTo(0, ly > 0.3 && ly < 0.8 ? 0.2 : 0);
      pen.lineTo(lx, ly);
    }
    pen.stroke();
    pen.restore();
  }

  /** Ivy let down from a crack in the roof. */
  function vine(seed) {
    const [canvas, pen] = sheet(420, 570);
    const random = dice(seed + 5);
    const strands = 7 + Math.floor(random() * 4);
    for (let k = 0; k < strands; k++) {
      const x0 = 60 + (k / (strands - 1)) * 300 + (random() - 0.5) * 30;
      const middle = 1 - Math.abs(x0 - 210) / 210;
      const long = 110 + middle * 260 + random() * 150;
      const sway = (random() - 0.5) * 50;
      const phase = random() * TAU;
      const depth = random();
      const at = (t) => [x0 + sway * t * t + Math.sin(t * 5 + phase) * 8 * t, t * long];
      pen.strokeStyle = `hsl(70 28% ${12 + depth * 12}%)`;
      pen.lineWidth = 2.6;
      pen.beginPath();
      for (let t = 0; t <= 1.001; t += 0.04) pen.lineTo(...at(t));
      pen.stroke();
      let side = 1;
      for (let d = 4; d < long; d += 11 + random() * 11) {
        const t = d / long;
        const [x, y] = at(t);
        side = -side;
        const size = (30 - 15 * t) * (0.7 + random() * 0.6);
        leaf(pen, x + side * 3, y, size, side * (-0.5 - random() * 0.9), Math.min(1, depth * 0.7 + random() * 0.5 - t * 0.2));
      }
      leaf(pen, ...at(1), 13, 0, 0.9);
    }
    return canvas;
  }

  /** A cushion of moss: thousands of short shoots, darker underneath, paler where they catch the light. */
  function moss(seed) {
    const [canvas, pen] = sheet(260, 180);
    const random = dice(seed + 11);
    const mounds = [];
    for (let k = 0; k < 9; k++) mounds.push([130 + (random() - 0.5) * 150, 98 + (random() - 0.5) * 60, 20 + random() * 34]);
    for (let layer = 0; layer < 4; layer++)
      for (const [x, y, r] of mounds)
        for (let k = 0; k < r * 9; k++) {
          const a = random() * TAU;
          const d = Math.sqrt(random()) * r * (1.08 - layer * 0.14);
          const px = x + Math.cos(a) * d * 1.25;
          const py = y + Math.sin(a) * d * 0.72 - layer * 2.5;
          const light = 9 + layer * 8 + random() * 9 - (py - y) * 0.16;
          pen.strokeStyle = `hsl(${78 + random() * 34} ${38 + random() * 18}% ${light}%)`;
          pen.lineWidth = 1 + random();
          pen.beginPath();
          pen.moveTo(px, py);
          pen.lineTo(px + (random() - 0.5) * 5 + Math.cos(a) * 2, py - 2 - random() * 6);
          pen.stroke();
        }
    return canvas;
  }

  /** A breath of cold air: ribbons that thin out, and curl over at the end. */
  function gust() {
    const [canvas, pen] = sheet(580, 386);
    pen.lineCap = 'round';
    const ribbon = (x0, y0, length, rise, curl, width, alpha) => {
      const path = [];
      for (let k = 0; k <= 60; k++) {
        const t = k / 60;
        path.push([x0 + length * t, y0 - rise * t * t + Math.sin(t * 4.4) * 13]);
      }
      const [ex, ey] = path.at(-1);
      const [bx, by] = path.at(-4);
      const a0 = Math.atan2(ey - by, ex - bx);
      let [x, y] = [ex, ey];
      for (let k = 0; k < 90 && curl; k++) {
        const t = k / 90;
        const a = a0 - t * 6.6;
        const go = ((curl * 6.6) / 90) * (1 - t * 0.72);
        x += Math.cos(a) * go;
        y += Math.sin(a) * go;
        path.push([x, y]);
      }
      for (let k = 1; k < path.length; k++) {
        const t = k / path.length;
        const body = Math.sin(Math.PI * Math.pow(t, 0.7));
        pen.strokeStyle = `rgba(232,250,255,${alpha * Math.min(1, 0.15 + body * 1.2)})`;
        pen.lineWidth = Math.max(0.6, width * body);
        pen.beginPath();
        pen.moveTo(...path[k - 1]);
        pen.lineTo(...path[k]);
        pen.stroke();
      }
    };
    ribbon(20, 236, 372, 46, 52, 11, 0.95);
    ribbon(70, 268, 384, 12, 34, 8, 0.8);
    ribbon(8, 200, 236, 26, 24, 6, 0.65);
    ribbon(120, 300, 250, -8, 0, 5, 0.5);
    ribbon(64, 166, 170, 14, 0, 4, 0.4);
    return canvas;
  }

  window.CaveArt = { wall, gateStone, gateGlow, vine, moss, gust };
})();
