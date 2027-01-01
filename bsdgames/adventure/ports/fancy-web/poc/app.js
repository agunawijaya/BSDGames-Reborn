// Colossal Cave Adventure — POC Application Coordinator
document.addEventListener('DOMContentLoaded', () => {
  const engine = window.engine;
  const renderTarget = document.getElementById('render-target');
  let currentViewport = null;
  let currentMode = 'illustrated';

  // --- Viewport Switching ---
  function setMode(mode) {
    if (currentViewport) {
      currentViewport.destroy();
      currentViewport = null;
    }

    currentMode = mode;

    // Update active button classes
    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });

    // Mount selected viewport
    if (mode === 'illustrated') {
      currentViewport = new window.IllustratedViewport(renderTarget, engine);
    } else if (mode === 'isometric') {
      currentViewport = new window.IsometricViewport(renderTarget, engine);
    } else if (mode === 'firstperson') {
      currentViewport = new window.FirstPersonViewport(renderTarget, engine);
    }

    updateUI();
  }

  // Bind mode buttons
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      setMode(btn.dataset.mode);
    });
  });

  // --- UI Update Sync ---
  function updateUI() {
    // 1. Scene Title & Tags
    const room = engine.rooms[engine.currentRoom];
    document.getElementById('scene-loc-name').textContent = room.name;

    const lightTag = document.getElementById('scene-light-tag');
    if (engine.isDark()) {
      lightTag.className = 'dark-tag';
      lightTag.textContent = '🌑 DARK';
    } else {
      lightTag.className = 'lit-tag';
      lightTag.textContent = '💡 LIT';
    }

    // 2. Header Badges
    document.getElementById('val-score').textContent = engine.score;
    document.getElementById('val-turns').textContent = engine.turns;

    // 3. Inventory Grid
    const invGrid = document.getElementById('inventory-grid');
    invGrid.innerHTML = '';
    document.getElementById('inv-count').textContent = engine.inventory.length;

    for (let i = 0; i < 7; i++) {
      const slot = document.createElement('div');
      slot.className = 'inv-slot';
      if (i < engine.inventory.length) {
        const itemId = engine.inventory[i];
        const item = engine.items[itemId];
        slot.innerHTML = `<span>${item.icon}</span><span class="slot-title">${item.name}</span>`;
        slot.title = `${item.name}: ${item.desc || ''}`;
        slot.addEventListener('click', () => {
          engine.execute(`drop ${itemId}`);
        });
      } else {
        slot.style.opacity = '0.3';
      }
      invGrid.appendChild(slot);
    }

    // 4. Lantern Battery / Oil Meter
    const pct = Math.round((engine.oilTurnsLeft / engine.maxOilTurns) * 100);
    document.getElementById('oil-pct').textContent = `${pct}%`;
    const oilFill = document.getElementById('oil-fill');
    oilFill.style.width = `${pct}%`;
    if (pct < 20) {
      oilFill.style.background = 'var(--accent-red)';
    } else if (pct < 50) {
      oilFill.style.background = 'var(--accent-gold)';
    } else {
      oilFill.style.background = 'linear-gradient(90deg, var(--accent-gold), #fbbf24)';
    }

    // 5. Action Chips State
    const hasKey = engine.rooms[engine.currentRoom].items.includes('iron_key');
    const chipTakeKey = document.getElementById('chip-take-key');
    if (chipTakeKey) chipTakeKey.style.display = hasKey ? 'inline-block' : 'none';

    const chipLamp = document.getElementById('chip-toggle-lamp');
    if (chipLamp) {
      chipLamp.textContent = engine.items.brass_lantern.lit ? '🪔 Extinguish Lamp' : '💡 Light Lamp';
    }

    // 6. Auto-Mapper Node Graph
    updateAutoMap();
  }

  function updateAutoMap() {
    const mapContainer = document.getElementById('map-container');
    mapContainer.innerHTML = '';

    const nodes = [
      { id: 'building', label: 'Building', x: 25, y: 30 },
      { id: 'debris', label: 'Debris Room', x: 25, y: 70 },
      { id: 'chasm', label: 'Crystal Bridge', x: 60, y: 70 },
      { id: 'hall_of_mists', label: 'Hall of Mists', x: 88, y: 70 }
    ];

    // Connectors
    const connections = [
      { from: 'building', to: 'debris', magic: true },
      { from: 'debris', to: 'chasm' },
      { from: 'chasm', to: 'hall_of_mists' }
    ];

    connections.forEach(conn => {
      const n1 = nodes.find(n => n.id === conn.from);
      const n2 = nodes.find(n => n.id === conn.to);
      if (engine.visitedRooms.has(conn.from) && engine.visitedRooms.has(conn.to)) {
        const line = document.createElement('div');
        line.className = 'map-line';
        if (conn.magic) line.style.borderTop = '2px dashed var(--accent-purple)';

        const x1 = (n1.x / 100) * mapContainer.clientWidth;
        const y1 = (n1.y / 100) * mapContainer.clientHeight;
        const x2 = (n2.x / 100) * mapContainer.clientWidth;
        const y2 = (n2.y / 100) * mapContainer.clientHeight;

        const dist = Math.hypot(x2 - x1, y2 - y1);
        const angle = Math.atan2(y2 - y1, x2 - x1) * (180 / Math.PI);

        line.style.width = `${dist}px`;
        line.style.left = `${x1}px`;
        line.style.top = `${y1}px`;
        line.style.transform = `rotate(${angle}deg)`;
        mapContainer.appendChild(line);
      }
    });

    // Render nodes
    nodes.forEach(n => {
      if (engine.visitedRooms.has(n.id)) {
        const nodeDiv = document.createElement('div');
        nodeDiv.className = `map-node ${engine.currentRoom === n.id ? 'active' : ''}`;
        nodeDiv.style.left = `${n.x}%`;
        nodeDiv.style.top = `${n.y}%`;
        nodeDiv.textContent = n.label;
        mapContainer.appendChild(nodeDiv);
      }
    });
  }

  // --- Narrative Log ---
  const narrativeLog = document.getElementById('narrative-log');

  function appendNarrative(className, text) {
    const entry = document.createElement('div');
    entry.className = `narrative-entry ${className}`;
    entry.textContent = text;
    narrativeLog.appendChild(entry);
    narrativeLog.scrollTop = narrativeLog.scrollHeight;
  }

  // Subscribe to engine notifications
  engine.subscribe(event => {
    if (event.type === 'room_desc') {
      appendNarrative('room-desc', event.text);
    } else if (event.type === 'system_msg') {
      appendNarrative('system-msg', event.text);
    } else if (event.type === 'cmd_echo') {
      appendNarrative('cmd-echo', event.text);
    } else if (event.type === 'danger_msg') {
      appendNarrative('danger-msg', event.text);
    } else if (event.type === 'magic_msg') {
      appendNarrative('magic-msg', event.text);
    }
    updateUI();
  });

  // --- Command Input Form ---
  const form = document.getElementById('command-form');
  const input = document.getElementById('command-input');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const cmd = input.value;
    input.value = '';
    engine.execute(cmd);
  });

  // --- Action Chips ---
  document.querySelectorAll('.action-chips .chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const cmd = chip.dataset.cmd;
      engine.execute(cmd);
    });
  });

  // Initial Boot
  setMode('illustrated');
  engine.describeRoom(true);
});
