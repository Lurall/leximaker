// Real-time Procedural Visual Engines (Obsidian 3D Feathers, Language Reels, FX Sparks)
// Zero external dependencies — pure GPU-accelerated Canvas 2D compositing.

export function initFeatherCanvas(canvas, options = {}) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  let raf = 0;
  let w = 0;
  let h = 0;
  let mouseX = 0.5;
  let mouseY = 0.5;
  let targetX = 0.5;
  let targetY = 0.5;
  const bladesCount = options.blades || 16;
  const speed = options.speed || 0.00055;
  const accentRGB = options.accentRGB || '245, 158, 11';

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, rect.width);
    h = Math.max(1, rect.height);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const onMove = (e) => {
    targetX = e.clientX / Math.max(1, window.innerWidth);
    targetY = e.clientY / Math.max(1, window.innerHeight);
  };

  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', onMove, { passive: true });

  // Pre-seed obsidian feather blades (Preymaker-inspired metallic overlapping plumes)
  const blades = Array.from({ length: bladesCount }, (_, i) => {
    const ratio = i / (bladesCount - 1);
    return {
      ox: -0.15 + ratio * 1.3,
      oy: 1.05 - (i % 3) * 0.14,
      angle: -0.78 + ratio * 0.52 + (i % 2 === 0 ? -0.06 : 0.06),
      length: 0.72 + (i % 4) * 0.13,
      width: 0.095 + (i % 3) * 0.028,
      phase: i * 0.75,
      depth: 0.35 + (i / bladesCount) * 0.65,
      ribs: 26 + (i % 3) * 6,
    };
  });

  const drawBlade = (b, t) => {
    const sway = Math.sin(t * 1.2 + b.phase) * 0.045;
    const parallaxX = (mouseX - 0.5) * 65 * b.depth;
    const parallaxY = (mouseY - 0.5) * 45 * b.depth;

    const baseX = b.ox * w + parallaxX;
    const baseY = b.oy * h + parallaxY;
    const len = Math.max(w, h) * b.length;
    const halfW = Math.min(w, h) * b.width;

    ctx.save();
    ctx.translate(baseX, baseY);
    ctx.rotate(b.angle + sway + (mouseX - 0.5) * 0.08 * b.depth);

    // Blade silhouette (curved lanceolate feather)
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-halfW * 1.15, -len * 0.32, -halfW * 0.85, -len * 0.78, 0, -len);
    ctx.bezierCurveTo(halfW * 0.85, -len * 0.78, halfW * 1.15, -len * 0.32, 0, 0);
    ctx.closePath();

    // Specular obsidian gradient
    const lightShift = Math.sin(t * 0.9 + b.phase) * 0.2 + (mouseX - 0.5) * 0.35;
    const grad = ctx.createLinearGradient(-halfW, -len * 0.5, halfW, -len * 0.5);
    grad.addColorStop(0, '#040406');
    grad.addColorStop(Math.max(0.15, Math.min(0.45, 0.3 + lightShift * 0.3)), '#17181d');
    grad.addColorStop(0.5, '#2b2d36');
    grad.addColorStop(Math.max(0.55, Math.min(0.85, 0.7 + lightShift * 0.3)), '#111216');
    grad.addColorStop(1, '#030305');

    ctx.fillStyle = grad;
    ctx.fill();

    // Clip inside feather to draw fine metallic barbs (micro-grooves)
    ctx.save();
    ctx.clip();

    // Center rachis spine
    const spineGrad = ctx.createLinearGradient(0, 0, 0, -len);
    spineGrad.addColorStop(0, 'rgba(255,255,255,0.06)');
    spineGrad.addColorStop(0.6, 'rgba(255,255,255,0.28)');
    spineGrad.addColorStop(1, `rgba(${accentRGB}, 0.25)`);
    ctx.strokeStyle = spineGrad;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -len);
    ctx.stroke();

    // Diagonal metallic feather barbs
    ctx.lineWidth = 0.7;
    for (let r = 1; r <= b.ribs; r++) {
      const p = r / b.ribs;
      const y = -len * p;
      const spread = Math.sin(p * Math.PI) * halfW * 1.08;
      const shimmer = 0.05 + 0.14 * Math.pow(Math.sin(t * 1.5 + p * 6 + b.phase) * 0.5 + 0.5, 2);
      ctx.strokeStyle = `rgba(255,255,255,${shimmer.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(-spread, y - spread * 0.42);
      ctx.moveTo(0, y);
      ctx.lineTo(spread, y - spread * 0.42);
      ctx.stroke();
    }
    ctx.restore();

    // Subtle rim highlight along feather edge
    ctx.strokeStyle = `rgba(255,255,255,${(0.08 + b.depth * 0.12).toFixed(3)})`;
    ctx.lineWidth = 0.9;
    ctx.stroke();

    ctx.restore();
  };

  let running = true;
  const loop = (now) => {
    if (!running) return;
    const t = now * speed;
    mouseX += (targetX - mouseX) * 0.06;
    mouseY += (targetY - mouseY) * 0.06;

    ctx.fillStyle = '#060608';
    ctx.fillRect(0, 0, w, h);

    // Subtle volumetric ambient light behind feathers
    const rad = ctx.createRadialGradient(
      w * (0.3 + mouseX * 0.4),
      h * (0.25 + mouseY * 0.35),
      20,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.85
    );
    rad.addColorStop(0, `rgba(${accentRGB}, 0.11)`);
    rad.addColorStop(0.45, 'rgba(255, 255, 255, 0.03)');
    rad.addColorStop(1, 'rgba(6, 6, 8, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < blades.length; i++) {
      drawBlade(blades[i], t);
    }

    raf = requestAnimationFrame(loop);
  };

  raf = requestAnimationFrame(loop);
  return () => {
    running = false;
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', onMove);
  };
}

// Procedural ambient canvas for the 3 stacked Language Curtain Panels
export function initPanelCanvases() {
  const canvases = document.querySelectorAll('.panel-canvas');
  const configs = {
    de: {
      rgb: '245, 158, 11',
      rgb2: '239, 68, 68',
      glyphs: ['Ä', 'Ö', 'Ü', 'ß', 'DER', 'DIE', 'DAS', 'ZEIT'],
    },
    en: {
      rgb: '56, 189, 248',
      rgb2: '129, 140, 248',
      glyphs: ['A1', 'B2', 'C2', 'FLOW', 'ECHO', 'APEX', 'MIND'],
    },
    ru: {
      rgb: '244, 63, 94',
      rgb2: '168, 85, 247',
      glyphs: ['Ж', 'Д', 'Ф', 'Я', 'Б', 'Щ', 'МИР', 'СВЕТ'],
    },
  };

  canvases.forEach((canvas) => {
    const theme = canvas.dataset.theme || 'de';
    const cfg = configs[theme] || configs.de;
    const ctx = canvas.getContext('2d');
    let w = 1;
    let h = 1;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const rect = canvas.getBoundingClientRect();
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const nodes = Array.from({ length: 18 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00025,
      vy: (Math.random() - 0.5) * 0.00025,
      size: 24 + (i % 5) * 18,
      glyph: cfg.glyphs[i % cfg.glyphs.length],
      phase: i * 1.1,
    }));

    const draw = (now) => {
      const t = now * 0.0006;
      ctx.fillStyle = '#07070A';
      ctx.fillRect(0, 0, w, h);

      // Dual sweeping aurora gradients
      const g1 = ctx.createRadialGradient(
        w * (0.3 + Math.sin(t) * 0.2),
        h * (0.4 + Math.cos(t * 0.7) * 0.15),
        10,
        w * 0.4,
        h * 0.5,
        Math.max(w, h) * 0.75
      );
      g1.addColorStop(0, `rgba(${cfg.rgb}, 0.22)`);
      g1.addColorStop(0.55, `rgba(${cfg.rgb2}, 0.08)`);
      g1.addColorStop(1, 'rgba(7,7,10,0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);

      // Architectural sweeping wave ribbons
      ctx.save();
      for (let line = 0; line < 7; line++) {
        ctx.beginPath();
        const yBase = h * (0.18 + line * 0.11);
        for (let x = 0; x <= w; x += 28) {
          const y =
            yBase +
            Math.sin(x * 0.004 + t * 1.4 + line * 0.6) * 34 +
            Math.cos(x * 0.002 - t + line) * 18;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle =
          line % 2 === 0
            ? `rgba(${cfg.rgb}, ${(0.08 + line * 0.02).toFixed(2)})`
            : 'rgba(255,255,255,0.05)';
        ctx.lineWidth = line === 3 ? 1.5 : 0.85;
        ctx.stroke();
      }
      ctx.restore();

      // Floating kinetic glyphs
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const n of nodes) {
        n.x = (n.x + n.vx + 1) % 1;
        n.y = (n.y + n.vy + 1) % 1;
        const px = n.x * w;
        const py = n.y * h + Math.sin(t * 2 + n.phase) * 12;
        ctx.font = `700 ${n.size}px "Segoe UI", system-ui, sans-serif`;
        ctx.fillStyle = `rgba(255,255,255,${(0.035 + 0.025 * Math.sin(t + n.phase)).toFixed(3)})`;
        ctx.fillText(n.glyph, px, py);
      }

      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  });
}

// High-DPI Particle Burst FX inside Game Arena
export class FXBurst {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.particles = [];
    this.running = false;
    if (canvas) {
      this._resize();
      window.addEventListener('resize', () => this._resize());
    }
  }

  _resize() {
    if (!this.canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  spawn(x, y, color = '#F59E0B', count = 26) {
    if (!this.ctx) return;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 2.5 + Math.random() * 6.5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        size: 2 + Math.random() * 3.5,
        life: 1,
        decay: 0.02 + Math.random() * 0.02,
        color: i % 3 === 0 ? '#FFFFFF' : color,
      });
    }
    if (!this.running) {
      this.running = true;
      requestAnimationFrame(() => this._loop());
    }
  }

  _loop() {
    this.ctx.clearRect(0, 0, this.w, this.h);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.14;
      p.vx *= 0.985;
      p.life -= p.decay;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      this.ctx.globalAlpha = Math.max(0, p.life);
      this.ctx.fillStyle = p.color;
      this.ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    this.ctx.globalAlpha = 1;
    if (this.particles.length > 0) {
      requestAnimationFrame(() => this._loop());
    } else {
      this.running = false;
    }
  }
}
