// Viewport Renderer - Gaya C: First-Person 3D Dungeon Crawler (High-Fidelity)
class FirstPersonViewport {
  constructor(container, engine) {
    this.container = container;
    this.engine = engine;
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.animFrame = null;
    this.time = 0;

    // Load High-Res Masterpiece POV Asset
    this.bgImage = new Image();
    this.bgImage.src = 'assets/firstperson.jpg';
    this.bgLoaded = false;
    this.bgImage.onload = () => {
      this.bgLoaded = true;
    };

    // Camera Navigation State
    this.viewPan = { current: 0, target: 0 };
    this.zoomStep = { current: 1.0, target: 1.0 };
    this.mouse = { x: -1, y: -1, hoveredObj: null };

    this.init();
  }

  init() {
    this.container.innerHTML = '';
    this.container.appendChild(this.canvas);
    this.resize();

    window.addEventListener('resize', () => this.resize());
    this.canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
    this.canvas.addEventListener('click', (e) => this.onClick(e));

    // Compass Overlay HUD
    this.buildCompassHUD();

    const hint = document.getElementById('viewport-controls-hint');
    if (hint) hint.innerHTML = '🧭 <em>First-Person POV: Click compass arrows or press W/A/S/D to move</em>';

    // Keyboard bindings
    this.onKeyDownBound = (e) => this.onKeyDown(e);
    window.addEventListener('keydown', this.onKeyDownBound);

    this.start();
  }

  buildCompassHUD() {
    this.compassHud = document.createElement('div');
    this.compassHud.className = 'fp-controls-overlay';
    this.compassHud.innerHTML = `
      <button class="fp-btn" id="fp-look-left" title="Look Left (A)">↺</button>
      <button class="fp-btn" id="fp-forward" title="Step Forward (W)">↑</button>
      <button class="fp-btn" id="fp-look-right" title="Look Right (D)">↻</button>
      <button class="fp-btn" id="fp-strafe-l" title="Pan Left">←</button>
      <button class="fp-btn" id="fp-back" title="Step Back (S)">↓</button>
      <button class="fp-btn" id="fp-strafe-r" title="Pan Right">→</button>
    `;
    this.container.appendChild(this.compassHud);

    document.getElementById('fp-forward').addEventListener('click', () => this.stepForward());
    document.getElementById('fp-back').addEventListener('click', () => this.stepBack());
    document.getElementById('fp-look-left').addEventListener('click', () => { this.viewPan.target -= 40; });
    document.getElementById('fp-look-right').addEventListener('click', () => { this.viewPan.target += 40; });
    document.getElementById('fp-strafe-l').addEventListener('click', () => { this.viewPan.target -= 20; });
    document.getElementById('fp-strafe-r').addEventListener('click', () => { this.viewPan.target += 20; });
  }

  stepForward() {
    this.zoomStep.target = 1.25;
    setTimeout(() => {
      this.zoomStep.target = 1.0;
      if (this.engine.currentRoom === 'chasm') {
        this.engine.execute('cross bridge');
      } else {
        this.engine.execute('look');
      }
    }, 250);
  }

  stepBack() {
    this.zoomStep.target = 0.9;
    setTimeout(() => {
      this.zoomStep.target = 1.0;
      this.engine.execute('west');
    }, 250);
  }

  onKeyDown(e) {
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
    if (e.key === 'ArrowUp' || e.key === 'w') this.stepForward();
    if (e.key === 'ArrowDown' || e.key === 's') this.stepBack();
    if (e.key === 'ArrowLeft' || e.key === 'a') this.viewPan.target -= 30;
    if (e.key === 'ArrowRight' || e.key === 'd') this.viewPan.target += 30;
  }

  resize() {
    const rect = this.container.getBoundingClientRect();
    this.width = rect.width || 800;
    this.height = rect.height || 400;
    this.canvas.width = this.width * window.devicePixelRatio;
    this.canvas.height = this.height * window.devicePixelRatio;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
  }

  onMouseMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = e.clientX - rect.left;
    this.mouse.y = e.clientY - rect.top;

    // Check hit test for key in first-person
    const hasKey = this.engine.rooms.chasm.items.includes('iron_key') && this.engine.currentRoom === 'chasm';
    const kx = this.width * 0.62 + this.viewPan.current;
    const ky = this.height * 0.88;
    if (hasKey && Math.hypot(this.mouse.x - kx, this.mouse.y - ky) < 40) {
      this.mouse.hoveredObj = 'key';
      this.canvas.style.cursor = 'pointer';
    } else {
      // Check bridge hit test
      const bx = this.width * 0.45 + this.viewPan.current;
      const by = this.height * 0.52;
      if (Math.hypot(this.mouse.x - bx, this.mouse.y - by) < 70) {
        this.mouse.hoveredObj = 'bridge';
        this.canvas.style.cursor = 'pointer';
      } else {
        this.mouse.hoveredObj = null;
        this.canvas.style.cursor = 'default';
      }
    }
  }

  onClick() {
    if (this.mouse.hoveredObj === 'key') {
      this.engine.execute('take key');
    } else if (this.mouse.hoveredObj === 'bridge') {
      this.stepForward();
    }
  }

  start() {
    const loop = () => {
      this.time += 0.03;

      // Smooth pan and zoom interpolation
      this.viewPan.current += (this.viewPan.target - this.viewPan.current) * 0.1;
      this.zoomStep.current += (this.zoomStep.target - this.zoomStep.current) * 0.1;

      this.render();
      this.animFrame = requestAnimationFrame(loop);
    };
    this.animFrame = requestAnimationFrame(loop);
  }

  destroy() {
    if (this.animFrame) cancelAnimationFrame(this.animFrame);
    if (this.onKeyDownBound) window.removeEventListener('keydown', this.onKeyDownBound);
    if (this.compassHud && this.compassHud.parentNode) {
      this.compassHud.parentNode.removeChild(this.compassHud);
    }
    this.container.innerHTML = '';
  }

  render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.clearRect(0, 0, w, h);

    // Natural breathing bob
    const swayX = Math.sin(this.time * 1.5) * 4;
    const swayY = Math.cos(this.time * 2.0) * 3;

    if (this.bgLoaded) {
      const img = this.bgImage;
      const baseScale = Math.max(w / img.width, h / img.height);
      const scale = baseScale * this.zoomStep.current;
      const sw = img.width * scale;
      const sh = img.height * scale;

      const sx = (w - sw) * 0.5 + this.viewPan.current + swayX;
      const sy = (h - sh) * 0.5 + swayY;

      ctx.save();
      ctx.drawImage(img, sx, sy, sw, sh);
      ctx.restore();
    }

    // Dynamic Darkness Overlay
    if (this.engine.isDark()) {
      ctx.fillStyle = 'rgba(2, 4, 8, 0.94)';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#f43f5e';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🌑 Pitch Blackness Envelops You!', w * 0.5, h * 0.5);
      return;
    }

    // Dynamic Candlelight / Lantern Flicker Overlay
    const isLit = this.engine.items.brass_lantern.lit;
    if (isLit) {
      const flicker = Math.sin(this.time * 8) * 8 + Math.cos(this.time * 14) * 4;
      const lx = w * 0.82 + swayX;
      const ly = h * 0.78 + swayY;

      const lanternGlow = ctx.createRadialGradient(lx, ly, 15, lx, ly, 320 + flicker);
      lanternGlow.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
      lanternGlow.addColorStop(0.5, 'rgba(245, 158, 11, 0.08)');
      lanternGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = lanternGlow;
      ctx.fillRect(0, 0, w, h);
    }

    // Interactive Key Pulse Overlay
    const hasKey = this.engine.rooms.chasm.items.includes('iron_key') && this.engine.currentRoom === 'chasm';
    if (hasKey) {
      const kx = w * 0.62 + this.viewPan.current + swayX;
      const ky = h * 0.88 + swayY;
      const isHover = this.mouse.hoveredObj === 'key';

      const pulse = (Math.sin(this.time * 5) + 1) * 0.5;
      ctx.strokeStyle = isHover ? '#fef08a' : `rgba(245, 158, 11, ${0.4 + pulse * 0.5})`;
      ctx.lineWidth = isHover ? 3 : 1.5;
      ctx.beginPath();
      ctx.arc(kx, ky, 16 + (isHover ? 3 : pulse * 4), 0, Math.PI * 2);
      ctx.stroke();

      if (isHover) {
        this.drawTooltip(ctx, '🗝️ Ancient Iron Key [Click to Take]', kx, ky - 30);
      }
    }

    // Bridge Hover Tooltip
    if (this.mouse.hoveredObj === 'bridge') {
      const bx = w * 0.45 + this.viewPan.current + swayX;
      const by = h * 0.52 + swayY;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx, by, 60, 0, Math.PI * 2);
      ctx.stroke();

      this.drawTooltip(ctx, '🌉 Crystal Bridge [Click or Press W to Cross]', bx, by - 45);
    }
  }

  drawTooltip(ctx, text, tx, ty) {
    ctx.font = 'bold 12px sans-serif';
    const tw = ctx.measureText(text).width;
    const boxX = Math.min(this.width - tw - 20, Math.max(10, tx - tw * 0.5));
    const boxY = Math.max(25, ty);

    ctx.fillStyle = 'rgba(10, 15, 24, 0.92)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(boxX - 8, boxY - 14, tw + 16, 24, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, boxX, boxY - 2);
  }
}

window.FirstPersonViewport = FirstPersonViewport;
