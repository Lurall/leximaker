// High-FPS Procedural Visual Engines (60–144 FPS Optimized)
// - Offscreen pre-baked obsidian feather sprites (zero per-frame clip/gradient overhead)
// - IntersectionObserver auto-pause for off-screen canvases
// - Automatic pause when Arena modal is open or tab is hidden
// - Smart DPR capping (1.0x for ambient backgrounds)

let globalPaused = false;
const pauseListeners = new Set();

export function setBackgroundPaused(paused) {
  globalPaused = paused;
  pauseListeners.forEach((fn) => fn(paused));
}

function attachVisibilityGate(el, onStateChange) {
  let inView = true;
  let tabVisible = !document.hidden;

  const notify = () => onStateChange(inView && tabVisible && !globalPaused);

  const io = new IntersectionObserver(
    (entries) => {
      inView = entries[0]?.isIntersecting ?? true;
      notify();
    },
    { rootMargin: '120px 0px' }
  );
  io.observe(el);

  const onVis = () => {
    tabVisible = !document.hidden;
    notify();
  };
  document.addEventListener('visibilitychange', onVis);
  pauseListeners.add(notify);

  notify();
  return () => {
    io.disconnect();
    document.removeEventListener('visibilitychange', onVis);
    pauseListeners.delete(notify);
  };
}

// Pre-bake a single high-detail metallic obsidian feather sprite ONCE onto an offscreen canvas
function createFeatherSprite(spriteW, spriteH, accentRGB, ribs) {
  const off = document.createElement('canvas');
  off.width = spriteW;
  off.height = spriteH;
  const ctx = off.getContext('2d');

  const cx = spriteW * 0.5;
  const halfW = spriteW * 0.44;
  const len = spriteH * 0.94;

  ctx.save();
  ctx.translate(cx, spriteH * 0.97);

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-halfW * 1.15, -len * 0.32, -halfW * 0.85, -len * 0.78, 0, -len);
  ctx.bezierCurveTo(halfW * 0.85, -len * 0.78, halfW * 1.15, -len * 0.32, 0, 0);
  ctx.closePath();

  const grad = ctx.createLinearGradient(-halfW, -len * 0.5, halfW, -len * 0.5);
  grad.addColorStop(0, '#040406');
  grad.addColorStop(0.28, '#171920');
  grad.addColorStop(0.5, '#2e313d');
  grad.addColorStop(0.72, '#111318');
  grad.addColorStop(1, '#030305');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Center rachis spine
  const spineGrad = ctx.createLinearGradient(0, 0, 0, -len);
  spineGrad.addColorStop(0, 'rgba(255,255,255,0.06)');
  spineGrad.addColorStop(0.65, 'rgba(255,255,255,0.34)');
  spineGrad.addColorStop(1, `rgba(${accentRGB}, 0.32)`);
  ctx.strokeStyle = spineGrad;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -len);
  ctx.stroke();

  // Fine metallic barbs (baked once!)
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = 'rgba(255,255,255,0.11)';
  ctx.beginPath();
  for (let r = 1; r <= ribs; r++) {
    const p = r / ribs;
    const y = -len * p;
    const spread = Math.sin(p * Math.PI) * halfW * 1.06;
    ctx.moveTo(0, y);
    ctx.lineTo(-spread, y - spread * 0.42);
    ctx.moveTo(0, y);
    ctx.lineTo(spread, y - spread * 0.42);
  }
  ctx.stroke();
  ctx.restore();

  // Specular rim edge
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
  return off;
}

export function initFeatherCanvas(canvas, options = {}) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d', { alpha: false });
  let raf = 0;
  let active = false;
  let w = 1;
  let h = 1;
  let mouseX = 0.5;
  let mouseY = 0.5;
  let targetX = 0.5;
  let targetY = 0.5;

  const bladesCount = options.blades || 14;
  const speed = options.speed || 0.00055;
  const accentRGB = options.accentRGB || '245, 158, 11';

  // Bake 2 feather sprite variants ONCE (zero per-frame gradient/clip cost!)
  const spriteA = createFeatherSprite(220, 720, accentRGB, 28);
  const spriteB = createFeatherSprite(260, 760, accentRGB, 34);

  let bgGrad = null;
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, Math.floor(rect.width));
    h = Math.max(1, Math.floor(rect.height));
    // 1.0x DPR for ambient backdrop cuts pixel fill-rate by up to 75%
    canvas.width = w;
    canvas.height = h;

    bgGrad = ctx.createRadialGradient(w * 0.55, h * 0.38, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
    bgGrad.addColorStop(0, `rgba(${accentRGB}, 0.12)`);
    bgGrad.addColorStop(0.5, 'rgba(255,255,255,0.025)');
    bgGrad.addColorStop(1, '#060608');
  };

  const onMove = (e) => {
    targetX = e.clientX / Math.max(1, window.innerWidth);
    targetY = e.clientY / Math.max(1, window.innerHeight);
  };

  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', onMove, { passive: true });

  const blades = Array.from({ length: bladesCount }, (_, i) => {
    const ratio = i / Math.max(1, bladesCount - 1);
    return {
      ox: -0.12 + ratio * 1.24,
      oy: 1.06 - (i % 3) * 0.13,
      angle: -0.76 + ratio * 0.5 + (i % 2 === 0 ? -0.05 : 0.05),
      scaleH: 0.72 + (i % 4) * 0.13,
      scaleW: 0.85 + (i % 3) * 0.22,
      phase: i * 0.75,
      depth: 0.35 + (i / bladesCount) * 0.65,
      sprite: i % 2 === 0 ? spriteA : spriteB,
    };
  });

  const loop = (now) => {
    if (!active) return;
    const t = now * speed;
    mouseX += (targetX - mouseX) * 0.06;
    mouseY += (targetY - mouseY) * 0.06;

    ctx.fillStyle = '#060608';
    ctx.fillRect(0, 0, w, h);
    if (bgGrad) {
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);
    }

    const baseDim = Math.max(w, h);
    const mxOff = mouseX - 0.5;
    const myOff = mouseY - 0.5;

    for (let i = 0; i < blades.length; i++) {
      const b = blades[i];
      const sway = Math.sin(t * 1.2 + b.phase) * 0.04;
      const drawH = baseDim * b.scaleH;
      const drawW = (drawH * 0.31) * b.scaleW;

      ctx.save();
      ctx.translate(b.ox * w + mxOff * 58 * b.depth, b.oy * h + myOff * 38 * b.depth);
      ctx.rotate(b.angle + sway + mxOff * 0.07 * b.depth);
      ctx.drawImage(b.sprite, -drawW * 0.5, -drawH, drawW, drawH);
      ctx.restore();
    }

    raf = requestAnimationFrame(loop);
  };

  const stopGate = attachVisibilityGate(canvas, (shouldRun) => {
    if (shouldRun && !active) {
      active = true;
      raf = requestAnimationFrame(loop);
    } else if (!shouldRun && active) {
      active = false;
      cancelAnimationFrame(raf);
    }
  });

  return () => {
    active = false;
    cancelAnimationFrame(raf);
    stopGate();
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', onMove);
  };
}

// Optimized ambient canvases for the 3 stacked Language Curtain Panels
export function initPanelCanvases() {
  const canvases = document.querySelectorAll('.panel-canvas');
  const configs = {
    de: { rgb: '245, 158, 11', rgb2: '239, 68, 68', glyphs: ['Ä', 'Ö', 'Ü', 'ß', 'DER', 'DIE', 'DAS', 'ZEIT'] },
    en: { rgb: '56, 189, 248', rgb2: '129, 140, 248', glyphs: ['A1', 'B2', 'C2', 'FLOW', 'ECHO', 'APEX', 'MIND'] },
    ru: { rgb: '244, 63, 94', rgb2: '168, 85, 247', glyphs: ['Ж', 'Д', 'Ф', 'Я', 'Б', 'Щ', 'МИР', 'СВЕТ'] },
  };

  canvases.forEach((canvas) => {
    const theme = canvas.dataset.theme || 'de';
    const cfg = configs[theme] || configs.de;
    const ctx = canvas.getContext('2d', { alpha: false });
    let w = 1;
    let h = 1;
    let active = false;
    let raf = 0;
    let cachedGrad = null;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(1, Math.floor(rect.width));
      h = Math.max(1, Math.floor(rect.height));
      canvas.width = w;
      canvas.height = h;
      cachedGrad = ctx.createRadialGradient(w * 0.35, h * 0.42, 10, w * 0.45, h * 0.5, Math.max(w, h) * 0.72);
      cachedGrad.addColorStop(0, `rgba(${cfg.rgb}, 0.22)`);
      cachedGrad.addColorStop(0.55, `rgba(${cfg.rgb2}, 0.08)`);
      cachedGrad.addColorStop(1, '#07070A');
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const nodes = Array.from({ length: 12 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00024,
      vy: (Math.random() - 0.5) * 0.00024,
      size: 28 + (i % 4) * 18,
      glyph: cfg.glyphs[i % cfg.glyphs.length],
      phase: i * 1.1,
    }));

    const draw = (now) => {
      if (!active) return;
      const t = now * 0.0006;

      ctx.fillStyle = '#07070A';
      ctx.fillRect(0, 0, w, h);
      if (cachedGrad) {
        ctx.fillStyle = cachedGrad;
        ctx.fillRect(0, 0, w, h);
      }

      // 5 architectural wave ribbons (coarser step = super fast)
      for (let line = 0; line < 5; line++) {
        ctx.beginPath();
        const yBase = h * (0.2 + line * 0.15);
        for (let x = 0; x <= w; x += 56) {
          const y = yBase + Math.sin(x * 0.004 + t * 1.4 + line * 0.65) * 32;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = line % 2 === 0 ? `rgba(${cfg.rgb}, 0.16)` : 'rgba(255,255,255,0.06)';
        ctx.lineWidth = line === 2 ? 1.4 : 0.9;
        ctx.stroke();
      }

      // Floating kinetic glyphs
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x = (n.x + n.vx + 1) % 1;
        n.y = (n.y + n.vy + 1) % 1;
        ctx.font = `700 ${n.size}px "Segoe UI", system-ui, sans-serif`;
        ctx.fillText(n.glyph, n.x * w, n.y * h + Math.sin(t * 2 + n.phase) * 10);
      }

      raf = requestAnimationFrame(draw);
    };

    attachVisibilityGate(canvas.parentElement || canvas, (shouldRun) => {
      if (shouldRun && !active) {
        active = true;
        raf = requestAnimationFrame(draw);
      } else if (!shouldRun && active) {
        active = false;
        cancelAnimationFrame(raf);
      }
    });
  });
}

// High-DPI Particle Burst FX inside Game Arena (sleeps at 0% CPU when idle)
export class FXBurst {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.particles = [];
    this.running = false;
    if (canvas) {
      this._resize();
      window.addEventListener('resize', () => this._resize(), { passive: true });
    }
  }

  _resize() {
    if (!this.canvas) return;
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = this.w;
    this.canvas.height = this.h;
  }

  spawn(x, y, color = '#F59E0B', count = 22) {
    if (!this.ctx) return;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 2.5 + Math.random() * 6;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        size: 2.5 + Math.random() * 3,
        life: 1,
        decay: 0.025 + Math.random() * 0.02,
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
      p.vy += 0.16;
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
