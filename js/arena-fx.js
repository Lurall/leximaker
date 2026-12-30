// Creative-Coding Visual Engines (Zero-Dependency, 60-144 FPS)
// 1. ArenaReactiveField: Lusion/Codrops-style cursor-warping energy grid + shockwave rings behind games
// 2. WordGlobe3D: Interactive 3D orbital constellation of all 360 words (drag to spin, click to hear Neural MP3)

export class ArenaReactiveField {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.active = false;
    this.raf = 0;
    this.w = 1;
    this.h = 1;
    this.mx = -999;
    this.my = -999;
    this.accent = '245, 158, 11';
    this.waves = [];
    this.nodes = [];

    if (canvas) {
      this._resize();
      window.addEventListener('resize', () => this._resize(), { passive: true });
      window.addEventListener('pointermove', (e) => {
        if (!this.active) return;
        this.mx = e.clientX;
        this.my = e.clientY;
      }, { passive: true });
    }
  }

  setAccentHex(hex) {
    const map = {
      '#F59E0B': '245, 158, 11',
      '#38BDF8': '56, 189, 248',
      '#F43F5E': '244, 63, 94',
    };
    this.accent = map[hex] || '245, 158, 11';
  }

  _resize() {
    if (!this.canvas) return;
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = this.w;
    this.canvas.height = this.h;

    // Seed sparse interactive constellation nodes
    const cols = Math.max(8, Math.floor(this.w / 140));
    const rows = Math.max(5, Math.floor(this.h / 140));
    this.nodes = [];
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        const bx = (c / cols) * this.w;
        const by = (r / rows) * this.h;
        this.nodes.push({ bx, by, x: bx, y: by, vx: 0, vy: 0 });
      }
    }
  }

  pulse(x, y, isError = false) {
    this.waves.push({
      x: x || this.w * 0.5,
      y: y || this.h * 0.5,
      r: 12,
      maxR: isError ? 260 : 440,
      alpha: 0.72,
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

    const t = now * 0.001;
    // Update spring-warped grid nodes
    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      const dx = n.x - this.mx;
      const dy = n.y - this.my;
      const d2 = dx * dx + dy * dy;
      if (d2 < 34000 && d2 > 1) {
        const d = Math.sqrt(d2);
        const force = (185 - d) * 0.045;
        n.vx += (dx / d) * force;
        n.vy += (dy / d) * force;
      }
      // Gentle breathing + spring return
      const tx = n.bx + Math.sin(t + n.by * 0.01) * 5;
      const ty = n.by + Math.cos(t + n.bx * 0.01) * 5;
      n.vx = (n.vx + (tx - n.x) * 0.07) * 0.84;
      n.vy = (n.vy + (ty - n.y) * 0.07) * 0.84;
      n.x += n.vx;
      n.y += n.vy;

      const distM = Math.hypot(n.x - this.mx, n.y - this.my);
      const glow = distM < 210 ? 0.55 - distM / 420 : 0.14;
      ctx.fillStyle = distM < 210 ? `rgba(${this.accent}, ${glow.toFixed(2)})` : 'rgba(255,255,255,0.12)';
      ctx.fillRect(n.x - 1.2, n.y - 1.2, 2.4, 2.4);
    }

    // Expanding shockwave rings
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const wv = this.waves[i];
      wv.r += 11;
      wv.alpha *= 0.93;
      if (wv.alpha < 0.02 || wv.r > wv.maxR) {
        this.waves.splice(i, 1);
        continue;
      }
      ctx.beginPath();
      ctx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${wv.rgb}, ${wv.alpha.toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    this.raf = requestAnimationFrame((ts) => this._loop(ts));
  }
}

// Interactive 3D Spinning Word Universe (Pure-code 3D perspective sphere of words)
export class WordGlobe3D {
  constructor(canvas, tooltipEl, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.tooltip = tooltipEl;
    this.cb = callbacks; // { onSelect(item), onSpeak(item) }
    this.active = false;
    this.raf = 0;
    this.points = [];
    this.rotY = 0;
    this.rotX = 0.2;
    this.velY = 0.0035;
    this.velX = 0;
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;
    this.hovered = null;
    this.w = 1;
    this.h = 1;

    if (canvas) {
      this._bindEvents();
    }
  }

  setWords(items) {
    // Fibonacci sphere distribution for even 3D spacing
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

      // Hit test front-facing points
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
            <span class="micro-tag" style="color:${best.accent}">${best.langCode.toUpperCase()} · ${best.level}</span>
            <strong>${best.word}</strong>
            <span>${best.tr}</span>
            <small>Tıkla: Dinle & Kartı Aç</small>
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
    ctx.fillStyle = '#050508';
    ctx.fillRect(0, 0, this.w, this.h);

    if (!this.dragging) {
      this.velY = this.velY * 0.96 + 0.0024 * 0.04;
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

    // Subtle orbital wireframe rings
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();

    // Project 3D points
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

    // Painter's algorithm sort (back to front)
    const sorted = [...this.points].sort((a, b) => a.sz - b.sz);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of sorted) {
      const depthAlpha = Math.max(0.12, Math.min(1, (p.sz + 1.15) / 2.0));
      const isHov = this.hovered === p;
      const dotR = isHov ? 5.5 : 2.2 * p.scale;

      ctx.beginPath();
      ctx.arc(p.sx, p.sy, dotR, 0, Math.PI * 2);
      ctx.fillStyle = isHov ? '#FFFFFF' : p.accent;
      ctx.globalAlpha = depthAlpha;
      ctx.fill();

      // Render word text for front-hemisphere stars
      if (p.sz > 0.15 || isHov) {
        ctx.font = `${isHov ? 800 : 600} ${Math.round(11 * p.scale)}px "Segoe UI", sans-serif`;
        ctx.fillStyle = isHov ? '#FFFFFF' : 'rgba(247,247,249,0.88)';
        ctx.fillText(p.bare || p.word, p.sx, p.sy - 11 * p.scale);
      }
    }
    ctx.globalAlpha = 1;

    this.raf = requestAnimationFrame(() => this._loop());
  }
}
