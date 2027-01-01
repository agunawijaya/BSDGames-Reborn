// Colossal Cave Adventure — Vector Auto-Mapper
export class AutoMapper {
  constructor(container, engine) {
    this.container = container;
    this.engine = engine;

    // Defined spatial coordinates for key rooms
    this.roomCoordinates = {
      1: { label: 'End of Road', x: 20, y: 15 },
      2: { label: 'Hill', x: 10, y: 15 },
      3: { label: 'Building', x: 20, y: 30 },
      4: { label: 'Valley', x: 20, y: 45 },
      5: { label: 'Forest', x: 32, y: 15 },
      7: { label: 'Slit', x: 20, y: 60 },
      8: { label: 'Grate', x: 20, y: 78 },
      9: { label: 'Below Grate', x: 38, y: 78 },
      10: { label: 'Cobbles', x: 50, y: 78 },
      11: { label: 'Debris Room', x: 62, y: 78 },
      12: { label: 'Sloping Canyon', x: 62, y: 60 },
      13: { label: 'Bird Chamber', x: 62, y: 45 },
      14: { label: 'Mist Pit', x: 74, y: 45 },
      15: { label: 'Hall of Mists', x: 86, y: 45 },
      17: { label: 'East Fissure', x: 86, y: 60 },
      18: { label: 'Nugget Room', x: 86, y: 30 },
      19: { label: 'Mountain King', x: 86, y: 15 },
      27: { label: 'West Fissure', x: 86, y: 78 },
      33: { label: 'Y2 Rock', x: 50, y: 30 },
      41: { label: 'West Mists', x: 74, y: 78 },
      42: { label: 'Maze (1)', x: 74, y: 90 },
      115: { label: 'Dragon Lair', x: 92, y: 90 },
      140: { label: 'Repository', x: 50, y: 10 }
    };
  }

  render() {
    this.container.innerHTML = '';
    const visited = this.engine.visitedLocs;
    const currentLoc = this.engine.currentLoc;

    // Render connecting lines for visited rooms
    const drawnPairs = new Set();

    visited.forEach(locId => {
      const room = this.engine.locations[locId];
      if (!room) return;
      const c1 = this.roomCoordinates[locId];
      if (!c1) return;

      for (const [dir, targetId] of Object.entries(room.exits)) {
        if (typeof targetId === 'number' && visited.has(targetId)) {
          const c2 = this.roomCoordinates[targetId];
          if (!c2) continue;

          const pairKey = [Math.min(locId, targetId), Math.max(locId, targetId)].join('-');
          if (drawnPairs.has(pairKey)) continue;
          drawnPairs.add(pairKey);

          this.drawLine(c1, c2, dir === 'xyzzy' || dir === 'plugh');
        }
      }
    });

    // Render nodes
    visited.forEach(locId => {
      const coord = this.roomCoordinates[locId];
      if (!coord) return;

      const node = document.createElement('div');
      node.className = `map-node ${locId === currentLoc ? 'active' : ''}`;
      node.style.left = `${coord.x}%`;
      node.style.top = `${coord.y}%`;
      node.textContent = coord.label;
      node.title = `${coord.label} (Room ${locId})`;
      this.container.appendChild(node);
    });
  }

  drawLine(c1, c2, isMagic = false) {
    const w = this.container.clientWidth || 300;
    const h = this.container.clientHeight || 180;

    const x1 = (c1.x / 100) * w;
    const y1 = (c1.y / 100) * h;
    const x2 = (c2.x / 100) * w;
    const y2 = (c2.y / 100) * h;

    const dist = Math.hypot(x2 - x1, y2 - y1);
    const angle = Math.atan2(y2 - y1, x2 - x1) * (180 / Math.PI);

    const line = document.createElement('div');
    line.className = 'map-line';
    if (isMagic) {
      line.style.borderTop = '2px dashed var(--accent-purple)';
      line.style.background = 'transparent';
    }
    line.style.width = `${dist}px`;
    line.style.left = `${x1}px`;
    line.style.top = `${y1}px`;
    line.style.transform = `rotate(${angle}deg)`;
    this.container.appendChild(line);
  }
}
