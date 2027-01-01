// Viewport Renderer - Gaya A: 2D Illustrated Point-and-Click (High-Fidelity)
class IllustratedViewport {
  constructor(container, engine) {
    this.container = container;
    this.engine = engine;
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.animFrame = null;
    this.time = 0;
    this.mouse = { x: -1, y: -1, hoveredObj: null };

    // Load High-Res Masterpiece Artwork
    this.bgImage = new Image();
    this.bgImage.src = 'assets/illustrated.jpg';
    this.bgLoaded = false;
    this.bgImage.onload = () => {
      this.bgLoaded = true;
    };

    this.init();
  }

  init() {
    this.container.innerHTML = '';
    this.container.appendChild(this.canvas);
    this.resize();

    window.addEventListener('resize', () => this.resize());
    this.canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
    this.canvas.addEventListener('click', (e) => this.onClick(e));

    const hint = document.getElementById('viewport-controls-hint');
    if (hint) hint.innerHTML = '✨ <em>Point & Click: Hover and click objects or the bridge directly</em>';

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

  start() {
    const loop = () => {
      this.time += 0.025;
      this.render();
      this.animFrame = requestAnimationFrame(loop);
    };
    this.animFrame = requestAnimationFrame(loop);
  }

  destroy() {
    if (this.animFrame) cancelAnimationFrame(this.animFrame);
    this.container.innerHTML = '';
  }

  onMouseMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = e.clientX - rect.left;
    this.mouse.y = e.clientY - rect.top;
    this.mouse.hoveredObj = this.getHitObject(this.mouse.x, this.mouse.y);
    this.canvas.style.cursor = this.mouse.hoveredObj ? 'pointer' : 'default';
  }

  onClick(e) {
    if (this.mouse.hoveredObj) {
      if (this.mouse.hoveredObj === 'key') {
        this.engine.execute('take key');
      } else if (this.mouse.hoveredObj === 'bridge') {
        this.engine.execute('cross bridge');
      }
    }
  }

  getHitObject(mx, my) {
    if (this.engine.isDark()) return null;
    const w = this.width;
    const h = this.height;

    // Hit test for iron key on the lower stone ledge
    if (this.engine.rooms.chasm.items.includes('iron_key') && this.engine.currentRoom === 'chasm') {
      const kx = w * 0.35;
      const ky = h * 0.72;
      if (Math.hypot(mx - kx, my - ky) < 36) return 'key';
    }

    // Hit test for Crystal Bridge
    const bx = w * 0.58;
    const by = h * 0.48;
    if (Math.hypot(mx - bx, my - by) < 80) return 'bridge';

    return null;
  }

  render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.clearRect(0, 0, w, h);

    // 1. Draw High-Res Base Artwork
    if (this.bgLoaded) {
      // Calculate aspect fill
      const img = this.bgImage;
      const scale = Math.max(w / img.width, h / img.height);
      const sw = img.width * scale;
      const sh = img.height * scale;
      const sx = (w - sw) * 0.5;
      const sy = (h - sh) * 0.5;

      ctx.drawImage(img, sx, sy, sw, sh);
    } else {
      ctx.fillStyle = '#06090e';
      ctx.fillRect(0, 0, w, h);
    }

    // 2. Darkness & Dynamic Lighting Engine
    if (this.engine.isDark()) {
      // Complete darkness with only faint crystal luminescence
      ctx.fillStyle = 'rgba(2, 4, 8, 0.94)';
      ctx.fillRect(0, 0, w, h);

      // Warning text
      ctx.fillStyle = '#f43f5e';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🌑 PITCH BLACK! You cannot see without a light source.', w * 0.5, h * 0.5);
      ctx.font = '12px sans-serif';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('(Click "Light Lamp" below to illuminate the cavern)', w * 0.5, h * 0.5 + 25);
      return;
    }

    // 3. Dynamic Ambient Vignette & Warm Lantern Light Aura
    const isLit = this.engine.items.brass_lantern.lit;
    if (isLit) {
      const flicker = Math.sin(this.time * 6) * 6 + Math.cos(this.time * 11) * 3;
      const lx = w * 0.25;
      const ly = h * 0.65;

      const lightGrad = ctx.createRadialGradient(lx, ly, 20, lx, ly, 280 + flicker);
      lightGrad.addColorStop(0, 'rgba(251, 191, 36, 0.25)');
      lightGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.08)');
      lightGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = lightGrad;
      ctx.fillRect(0, 0, w, h);
    }

    // 4. Interactive Hotspots Overlay
    // A. Iron Key
    if (this.engine.rooms.chasm.items.includes('iron_key') && this.engine.currentRoom === 'chasm') {
      const kx = w * 0.35;
      const ky = h * 0.72;
      const isHover = this.mouse.hoveredObj === 'key';

      // Pulse ring
      const pulse = (Math.sin(this.time * 4) + 1) * 0.5;
      ctx.strokeStyle = isHover ? '#fef08a' : `rgba(245, 158, 11, ${0.4 + pulse * 0.4})`;
      ctx.lineWidth = isHover ? 3 : 2;
      ctx.beginPath();
      ctx.arc(kx, ky, 18 + (isHover ? 3 : pulse * 4), 0, Math.PI * 2);
      ctx.stroke();

      // Key icon / glint
      ctx.font = '20px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🗝️', kx, ky);
    }

    // B. Crystal Bridge Hotspot
    const isBridgeHover = this.mouse.hoveredObj === 'bridge';
    const bx = w * 0.58;
    const by = h * 0.48;

    if (isBridgeHover) {
      // Highlight glow around bridge arch
      ctx.strokeStyle = 'rgba(165, 243, 252, 0.8)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(bx, by, 65, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 5. Floating Dust & Sparkle Particles
    ctx.fillStyle = 'rgba(165, 243, 252, 0.6)';
    for (let i = 0; i < 20; i++) {
      const px = (i * 63 + this.time * 15) % w;
      const py = (i * 87 + Math.sin(this.time + i) * 25 + h * 0.3) % (h * 0.85);
      const size = (i % 3 === 0) ? 2.5 : 1.5;
      ctx.fillRect(px, py, size, size);
    }

    // 6. Tooltip Rendering
    if (this.mouse.hoveredObj) {
      this.drawTooltip(ctx, this.mouse.hoveredObj);
    }
  }

  drawTooltip(ctx, obj) {
    const labels = {
      key: '🗝️ Ancient Iron Key [Click to Take]',
      bridge: '🌉 Glowing Crystal Bridge [Click to Cross over Chasm]'
    };
    const text = labels[obj] || obj;

    ctx.font = 'bold 12px sans-serif';
    const tw = ctx.measureText(text).width;
    const tx = Math.min(this.width - tw - 24, Math.max(12, this.mouse.x + 16));
    const ty = Math.max(30, this.mouse.y - 18);

    ctx.fillStyle = 'rgba(10, 15, 24, 0.92)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(tx - 8, ty - 18, tw + 16, 26, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, tx, ty - 4);
  }
}

window.IllustratedViewport = IllustratedViewport;
