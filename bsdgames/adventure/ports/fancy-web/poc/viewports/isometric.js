// Viewport Renderer - Gaya B: Isometric 2.5D Diorama (High-Fidelity)
class IsometricViewport {
  constructor(container, engine) {
    this.container = container;
    this.engine = engine;
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.animFrame = null;
    this.time = 0;

    // Load High-Res 3D Isometric Masterpiece
    this.bgImage = new Image();
    this.bgImage.src = 'assets/isometric.jpg';
    this.bgLoaded = false;
    this.bgImage.onload = () => {
      this.bgLoaded = true;
    };

    // Parallax & Interactive Tilt
    this.tilt = { x: 0, y: 0, targetX: 0, targetY: 0 };
    this.isDragging = false;
    this.dragStart = { x: 0, y: 0 };
    this.charPos = { current: 0, target: 0 }; // 0 = West ledge, 1 = East ledge across bridge

    this.init();
  }

  init() {
    this.container.innerHTML = '';
    this.container.appendChild(this.canvas);
    this.resize();

    window.addEventListener('resize', () => this.resize());
    this.canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
    window.addEventListener('mousemove', (e) => this.onMouseMove(e));
    window.addEventListener('mouseup', () => this.onMouseUp());

    const hint = document.getElementById('viewport-controls-hint');
    if (hint) hint.innerHTML = '🎮 <em>Drag mouse for 3D depth parallax tilt | Click bridge to cross</em>';

    this.start();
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

  onMouseDown(e) {
    this.isDragging = true;
    this.dragStart.x = e.clientX;
    this.dragStart.y = e.clientY;
  }

  onMouseMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    if (this.isDragging) {
      const dx = e.clientX - this.dragStart.x;
      const dy = e.clientY - this.dragStart.y;
      this.tilt.targetX = Math.max(-40, Math.min(40, this.tilt.targetX + dx * 0.3));
      this.tilt.targetY = Math.max(-25, Math.min(25, this.tilt.targetY + dy * 0.3));
      this.dragStart.x = e.clientX;
      this.dragStart.y = e.clientY;
    }

    // Hit test for bridge in isometric view
    const cx = this.width * 0.5 + this.tilt.x;
    const cy = this.height * 0.45 + this.tilt.y;
    this.isBridgeHover = Math.hypot(mx - cx, my - cy) < 70;
    this.canvas.style.cursor = this.isBridgeHover ? 'pointer' : (this.isDragging ? 'grabbing' : 'grab');
  }

  onMouseUp() {
    if (this.isDragging && Math.abs(this.tilt.x - this.tilt.targetX) < 2 && this.isBridgeHover) {
      this.engine.execute('cross bridge');
    }
    this.isDragging = false;
  }

  start() {
    const loop = () => {
      this.time += 0.03;

      // Smooth tilt dampening
      this.tilt.x += (this.tilt.targetX - this.tilt.x) * 0.1;
      this.tilt.y += (this.tilt.targetY - this.tilt.y) * 0.1;

      // Smooth return to center when not dragging
      if (!this.isDragging) {
        this.tilt.targetX *= 0.95;
        this.tilt.targetY *= 0.95;
      }

      // Sync character position
      this.charPos.target = (this.engine.currentRoom === 'hall_of_mists') ? 1 : 0;
      this.charPos.current += (this.charPos.target - this.charPos.current) * 0.08;

      this.render();
      this.animFrame = requestAnimationFrame(loop);
    };
    this.animFrame = requestAnimationFrame(loop);
  }

  destroy() {
    if (this.animFrame) cancelAnimationFrame(this.animFrame);
    this.container.innerHTML = '';
  }

  render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.clearRect(0, 0, w, h);

    // Deep space/void backdrop
    ctx.fillStyle = '#060a10';
    ctx.fillRect(0, 0, w, h);

    // Render High-Res Isometric Diorama with Parallax
    if (this.bgLoaded) {
      const img = this.bgImage;
      // Extra size for parallax panning margin
      const scale = Math.max((w + 80) / img.width, (h + 80) / img.height);
      const sw = img.width * scale;
      const sh = img.height * scale;
      const sx = (w - sw) * 0.5 + this.tilt.x;
      const sy = (h - sh) * 0.5 + this.tilt.y;

      ctx.save();
      ctx.drawImage(img, sx, sy, sw, sh);
      ctx.restore();
    }

    // Dynamic Darkness Overlay
    if (this.engine.isDark()) {
      ctx.fillStyle = 'rgba(4, 7, 13, 0.92)';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#f43f5e';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🌑 The Diorama is in pitch darkness.', w * 0.5, h * 0.5);
      return;
    }

    // Dynamic Lantern Glow on the Diorama
    const isLit = this.engine.items.brass_lantern.lit;
    if (isLit) {
      const flicker = Math.sin(this.time * 7) * 4;
      // Interpolate adventurer position across bridge
      const p0x = w * 0.43;
      const p0y = h * 0.65;
      const p1x = w * 0.58;
      const p1y = h * 0.48;

      const ax = p0x + (p1x - p0x) * this.charPos.current + this.tilt.x;
      const ay = p0y + (p1y - p0y) * this.charPos.current + this.tilt.y;

      const rad = ctx.createRadialGradient(ax, ay, 10, ax, ay, 180 + flicker);
      rad.addColorStop(0, 'rgba(251, 191, 36, 0.35)');
      rad.addColorStop(0.6, 'rgba(245, 158, 11, 0.08)');
      rad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = rad;
      ctx.beginPath();
      ctx.arc(ax, ay, 180 + flicker, 0, Math.PI * 2);
      ctx.fill();

      // Adventurer active indicator
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ax, ay, 12, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Bridge Hover Aura
    if (this.isBridgeHover) {
      const bx = w * 0.55 + this.tilt.x;
      const by = h * 0.44 + this.tilt.y;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx, by, 45, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(10, 15, 24, 0.9)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx - 80, by - 55, 160, 24, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🌉 Crystal Bridge [Click to Cross]', bx, by - 40);
    }
  }
}

window.IsometricViewport = IsometricViewport;
