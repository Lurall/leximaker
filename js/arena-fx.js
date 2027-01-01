// Minecraft Arena Reactive Canvas + 3D Voxel Star-Atlas (Zero-Dependency, 60-144 FPS)
// 1. ArenaReactiveField: Subtle Deepslate ambient floating XP particles + square pixel shockwaves
// 2. WordGlobe3D: Interactive 3D orbital voxel cube atlas of all 540 words (drag to spin, click to hear)

export class ArenaReactiveField {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.active = false;
    this.raf = 0;
    this.w = 1;
    this.h = 1;
    this.accent = '52, 211, 153';
    this.waves = [];
    this.orbs = [];

    if (canvas) {
      this._resize();
      window.addEventListener('resize', () => this._resize(), { passive: true });
    }
  }

  setAccentHex(hex) {
    const map = {
      '#F59E0B': '245, 158, 11',
      '#4AEDD9': '74, 237, 217',
      '#38BDF8': '74, 237, 217',
      '#F43F5E': '244, 63, 94',
    };
    this.accent = map[String(hex || '').toUpperCase()] || '52, 211, 153';
  }

  _resize() {
    if (!this.canvas) return;
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = this.w;
    this.canvas.height = this.h;
    this.orbs = Array.from({ length: 28 }, (_, i) => ({
      x: Math.random() * this.w,
      y: Math.random() * this.h,
      vy: 0.2 + Math.random() * 0.45,
      size: i % 4 === 0 ? 6 : 3,
      phase: i * 0.7,
    }));
  }

  pulse(x, y, isError = false) {
    this.waves.push({
      x: x || this.w * 0.5,
      y: y || this.h * 0.5,
      r: 14,
      maxR: isError ? 200 : 320,
      alpha: 0.65,
      rgb: isError ? '239, 68, 68' : this.accent,
    });
  }

  start() {
    if (!this.ctx || this.active) return;
    this.active = true;
    this.raf = requestAnimationFrame((t) => this._loop(t));
  }

  stop() {
    this.active = false;
    cancelAnimationFrame(this.raf);
  }

  _loop(now) {
    if (!this.active) return;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    const t = now * 0.0012;

    // Gentle rising Minecraft pixel XP dust
    for (let i = 0; i < this.orbs.length; i++) {
      const o = this.orbs[i];
      o.y -= o.vy;
      if (o.y < -12) {
        o.y = this.h + 12;
        o.x = Math.random() * this.w;
      }
      const px = o.x + Math.sin(t + o.phase) * 8;
      ctx.fillStyle = i % 3 === 0 ? `rgba(${this.accent}, 0.24)` : 'rgba(255,255,255,0.08)';
      ctx.fillRect(Math.floor(px), Math.floor(o.y), o.size, o.size);
    }

    // Crisp pixel square shockwaves on reward/miss
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const wv = this.waves[i];
      wv.r += 10;
      wv.alpha *= 0.92;
      if (wv.alpha < 0.02 || wv.r > wv.maxR) {
        this.waves.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = `rgba(${wv.rgb}, ${wv.alpha.toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(
        Math.floor(wv.x - wv.r),
        Math.floor(wv.y - wv.r),
        Math.floor(wv.r * 2),
        Math.floor(wv.r * 2)
      );
    }

    this.raf = requestAnimationFrame((ts) => this._loop(ts));
  }
}

// Interactive 3D Voxel Block Atlas (All 540 Words in Orbit)
export class WordGlobe3D {
  constructor(canvas, tooltipEl, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.tooltip = tooltipEl;
    this.cb = callbacks;
    this.active = false;
    this.raf = 0;
    this.points = [];
    this.rotY = 0;
    this.rotX = 0.2;
    this.velY = 0.0032;
    this.velX = 0;
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;
    this.hovered = null;
    this.w = 1;
    this.h = 1;
    if (canvas) this._bindEvents();
  }

  setWords(items) {
    const n = items.length;
    const golden = Math.PI * (3 - Math.sqrt(5));
    this.points = items.map((item, i) => {
      const y = 1 - (i / Math.max(1, n - 1)) * 2;
      const radius = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      return {
        ...item,
        ox: Math.cos(theta) * radius,
        oy: y,
        oz: Math.sin(theta) * radius,
        sx: 0,
        sy: 0,
        sz: 0,
      };
    });
  }

  _bindEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });
    window.addEventListener('pointerup', () => {
      this.dragging = false;
    });
    this.canvas.addEventListener('pointermove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      if (this.dragging) {
        const dx = e.clientX - this.lastX;
        const dy = e.clientY - this.lastY;
        this.velY = dx * 0.0045;
        this.velX = dy * 0.0045;
        this.rotY += this.velY;
        this.rotX = Math.max(-1.2, Math.min(1.2, this.rotX + this.velX));
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        return;
      }

      let best = null;
      let bestDist = 42;
      for (const p of this.points) {
        if (p.sz < -0.1) continue;
        const d = Math.hypot(p.sx - mx, p.sy - my);
        if (d < bestDist) {
          bestDist = d;
          best = p;
        }
      }
      this.hovered = best;
      if (this.tooltip) {
        if (best) {
          this.tooltip.innerHTML = `
            <span class="mc-tag" style="color:${best.accent}">${best.langCode.toUpperCase()} · ${best.level}</span>
            <strong>${best.word}</strong>
            <span>${best.tr}</span>
            <small>Tıkla: Dinle & Kitabı Aç</small>
          `;
          this.tooltip.style.opacity = '1';
          this.tooltip.style.transform = `translate3d(${Math.min(this.w - 220, mx + 18)}px, ${Math.max(12, my - 24)}px, 0)`;
        } else {
          this.tooltip.style.opacity = '0';
        }
      }
    });

    this.canvas.addEventListener('click', () => {
      if (this.hovered) {
        this.cb.onSpeak?.(this.hovered);
        this.cb.onSelect?.(this.hovered);
      }
    });
  }

  start() {
    if (!this.ctx) return;
    const rect = this.canvas.getBoundingClientRect();
    this.w = Math.max(300, Math.floor(rect.width));
    this.h = Math.max(300, Math.floor(rect.height));
    this.canvas.width = this.w;
    this.canvas.height = this.h;
    this.active = true;
    this.raf = requestAnimationFrame(() => this._loop());
  }

  stop() {
    this.active = false;
    cancelAnimationFrame(this.raf);
  }

  _loop() {
    if (!this.active) return;
    const ctx = this.ctx;
    ctx.fillStyle = '#0b0e13';
    ctx.fillRect(0, 0, this.w, this.h);

    if (!this.dragging) {
      this.velY = this.velY * 0.96 + 0.0022 * 0.04;
      this.velX *= 0.94;
      this.rotY += this.velY;
      this.rotX = Math.max(-1.2, Math.min(1.2, this.rotX + this.velX));
    }

    const cx = this.w * 0.5;
    const cy = this.h * 0.5;
    const R = Math.min(this.w, this.h) * 0.38;
    const cosY = Math.cos(this.rotY);
    const sinY = Math.sin(this.rotY);
    const cosX = Math.cos(this.rotX);
    const sinX = Math.sin(this.rotX);

    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - R, cy - R, R * 2, R * 2);

    for (const p of this.points) {
      const x1 = p.ox * cosY - p.oz * sinY;
      const z1 = p.oz * cosY + p.ox * sinY;
      const y2 = p.oy * cosX - z1 * sinX;
      const z2 = z1 * cosX + p.oy * sinX;
      const persp = 2.6 / (2.6 - z2);
      p.sx = cx + x1 * R * persp;
      p.sy = cy + y2 * R * persp;
      p.sz = z2;
      p.scale = persp;
    }

    const sorted = [...this.points].sort((a, b) => a.sz - b.sz);
    const labelZ = this.points.length > 250 ? 0.55 : 0.28;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of sorted) {
      const depthAlpha = Math.max(0.16, Math.min(1, (p.sz + 1.15) / 2.0));
      const isHov = this.hovered === p;
      const sz = isHov ? 11 : Math.max(4, Math.round(5.5 * p.scale));

      ctx.globalAlpha = depthAlpha;
      ctx.fillStyle = isHov ? '#FFFFFF' : p.accent;
      ctx.fillRect(Math.floor(p.sx - sz / 2), Math.floor(p.sy - sz / 2), sz, sz);

      if (p.sz > labelZ || isHov) {
        const txtAlpha = isHov ? 1 : Math.min(1, (p.sz - labelZ) / (1 - labelZ) * 1.35 + 0.25);
        ctx.globalAlpha = txtAlpha;
        ctx.font = `${Math.round(11 * p.scale)}px "Minecraft", monospace`;
        ctx.fillStyle = isHov ? '#FFFFFF' : 'rgba(241,245,249,0.92)';
        ctx.fillText(p.bare || p.word, p.sx, p.sy - 12 * p.scale);
      }
    }
    ctx.globalAlpha = 1;
    this.raf = requestAnimationFrame(() => this._loop());
  }
}
