// Minecraft 60-144 FPS Procedural Voxel & Biome Visual Engines
// - Isometric pre-baked pixel voxel cubes (Deepslate, Emerald Ore, Diamond Ore, Oak, Obsidian, Lantern)
// - Enchanting Table floating pixel glyphs in Hero & Footer
// - 3 Distinct Minecraft Biome Curtains (Overworld Lantern / Ocean Prismarine / Nether Crimson)
// - IntersectionObserver + Arena auto-pause (0% idle GPU)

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

// Pre-bake an isometric Minecraft voxel cube sprite ONCE onto an offscreen canvas
function createVoxelSprite(size, topCol, leftCol, rightCol, oreCol = null) {
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const ctx = off.getContext('2d');
  const cx = size * 0.5;
  const r = size * 0.42;
  const h = r * 0.52;

  // Top face
  ctx.beginPath();
  ctx.moveTo(cx, cx - r);
  ctx.lineTo(cx + r * 0.88, cx - h);
  ctx.lineTo(cx, cx);
  ctx.lineTo(cx - r * 0.88, cx - h);
  ctx.closePath();
  ctx.fillStyle = topCol;
  ctx.fill();

  // Left face
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.88, cx - h);
  ctx.lineTo(cx, cx);
  ctx.lineTo(cx, cx + r);
  ctx.lineTo(cx - r * 0.88, cx + h);
  ctx.closePath();
  ctx.fillStyle = leftCol;
  ctx.fill();

  // Right face
  ctx.beginPath();
  ctx.moveTo(cx + r * 0.88, cx - h);
  ctx.lineTo(cx, cx);
  ctx.lineTo(cx, cx + r);
  ctx.lineTo(cx + r * 0.88, cx + h);
  ctx.closePath();
  ctx.fillStyle = rightCol;
  ctx.fill();

  // Pixel ore flecks on cube faces
  if (oreCol) {
    ctx.fillStyle = oreCol;
    const p = Math.max(2, Math.floor(size * 0.08));
    ctx.fillRect(cx - r * 0.48, cx - r * 0.1, p, p);
    ctx.fillRect(cx - r * 0.25, cx + r * 0.22, p, p);
    ctx.fillRect(cx + r * 0.24, cx + r * 0.08, p, p);
    ctx.fillRect(cx + r * 0.46, cx - r * 0.18, p, p);
    ctx.fillRect(cx - p * 0.5, cx - r * 0.56, p, p);
  }

  // Crisp pixel rim highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx, cx - r);
  ctx.lineTo(cx + r * 0.88, cx - h);
  ctx.lineTo(cx, cx);
  ctx.lineTo(cx - r * 0.88, cx - h);
  ctx.closePath();
  ctx.stroke();

  return off;
}

// Hero & Footer Enchanted Deepslate Voxel Chamber
export function initVoxelChamber(canvas, options = {}) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d', { alpha: false });
  let raf = 0;
  let active = false;
  let w = 1;
  let h = 1;
  let mx = 0.5;
  let my = 0.5;
  let tx = 0.5;
  let ty = 0.5;

  const count = options.count || 16;
  const accentRGB = options.accentRGB || '52, 211, 153';

  // Bake 4 authentic Minecraft block types ONCE
  const sprites = [
    createVoxelSprite(72, '#303846', '#1e242e', '#13171e', '#34d399'), // Deepslate Emerald Ore
    createVoxelSprite(64, '#2a313d', '#1b2029', '#11151b', '#4aedd9'), // Deepslate Diamond Ore
    createVoxelSprite(68, '#38304a', '#231d32', '#171222', '#c084fc'), // Crying Obsidian / Amethyst
    createVoxelSprite(60, '#3a342c', '#26211c', '#181411', '#f59e0b'), // Deepslate Gold Ore
  ];

  const runes = ['ᔑ', 'ʖ', 'ᓵ', '↸', 'ᒷ', '⎓', '⊣', '⍑', '╎', '⋮', 'ꖌ', 'ꖎ'];
  let bgGrad = null;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, Math.floor(rect.width));
    h = Math.max(1, Math.floor(rect.height));
    canvas.width = w;
    canvas.height = h;
    bgGrad = ctx.createRadialGradient(w * 0.62, h * 0.36, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
    bgGrad.addColorStop(0, `rgba(${accentRGB}, 0.14)`);
    bgGrad.addColorStop(0.5, 'rgba(20, 26, 36, 0.45)');
    bgGrad.addColorStop(1, '#0b0e12');
  };

  const onMove = (e) => {
    tx = e.clientX / Math.max(1, window.innerWidth);
    ty = e.clientY / Math.max(1, window.innerHeight);
  };

  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', onMove, { passive: true });

  const blocks = Array.from({ length: count }, (_, i) => ({
    x: ((i + 0.5) / count) * 1.15 - 0.08,
    y: 0.14 + ((i * 37) % 76) / 100,
    size: 42 + (i % 4) * 18,
    phase: i * 1.13,
    depth: 0.3 + (i / count) * 0.7,
    sprite: sprites[i % sprites.length],
  }));

  const particles = Array.from({ length: 24 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    vy: 0.00022 + Math.random() * 0.00035,
    rune: runes[i % runes.length],
    isRune: i % 3 === 0,
    phase: i * 0.9,
  }));

  const loop = (now) => {
    if (!active) return;
    const t = now * 0.0009;
    mx += (tx - mx) * 0.06;
    my += (ty - my) * 0.06;

    ctx.fillStyle = '#0b0e12';
    ctx.fillRect(0, 0, w, h);
    if (bgGrad) {
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);
    }

    // Subtle Minecraft chunk-grid floor lines
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1;
    const step = 64;
    for (let x = 0; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    // Floating pixel runes & emerald embers
    ctx.textAlign = 'center';
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.y -= p.vy;
      if (p.y < -0.05) {
        p.y = 1.05;
        p.x = Math.random();
      }
      const px = p.x * w + Math.sin(t + p.phase) * 10;
      const py = p.y * h;
      if (p.isRune) {
        ctx.font = '700 13px monospace';
        ctx.fillStyle = `rgba(${accentRGB}, 0.28)`;
        ctx.fillText(p.rune, px, py);
      } else {
        ctx.fillStyle = i % 2 === 0 ? `rgba(${accentRGB}, 0.32)` : 'rgba(255,255,255,0.16)';
        ctx.fillRect(Math.floor(px), Math.floor(py), 4, 4);
      }
    }

    // Pre-baked isometric floating Minecraft voxel blocks
    const ox = (mx - 0.5) * 48;
    const oy = (my - 0.5) * 32;
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      const bx = b.x * w + ox * b.depth;
      const by = b.y * h + Math.sin(t + b.phase) * 14 * b.depth + oy * b.depth;
      ctx.globalAlpha = 0.42 + b.depth * 0.5;
      ctx.drawImage(b.sprite, bx - b.size * 0.5, by - b.size * 0.5, b.size, b.size);
    }
    ctx.globalAlpha = 1;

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

// 3 Minecraft Biome Curtain Canvases (Overworld Oak/Lantern, Ocean Prismarine, Nether Crimson)
export function initPanelCanvases() {
  const canvases = document.querySelectorAll('.panel-canvas');
  const configs = {
    de: {
      bg: '#100e0b',
      rgb: '245, 158, 11',
      rgb2: '52, 211, 153',
      cube: createVoxelSprite(54, '#7c532d', '#5a3a1e', '#3c2512', '#f59e0b'),
      glyphs: ['Ä', 'Ö', 'Ü', 'ß', 'DER', 'DIE', 'DAS'],
    },
    en: {
      bg: '#091217',
      rgb: '74, 237, 217',
      rgb2: '56, 189, 248',
      cube: createVoxelSprite(54, '#2a6b6f', '#1c4c52', '#123438', '#4aedd9'),
      glyphs: ['A1', 'B2', 'C2', 'PRISM', 'CRAFT', 'LORE'],
    },
    ru: {
      bg: '#14090d',
      rgb: '244, 63, 94',
      rgb2: '168, 85, 247',
      cube: createVoxelSprite(54, '#4c1d2e', '#33121f', '#1f0b13', '#f43f5e'),
      glyphs: ['Ж', 'Д', 'Ф', 'Я', 'Б', 'Щ', 'МИР'],
    },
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
      cachedGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      cachedGrad.addColorStop(0, `rgba(${cfg.rgb}, 0.2)`);
      cachedGrad.addColorStop(0.55, `rgba(${cfg.rgb2}, 0.07)`);
      cachedGrad.addColorStop(1, cfg.bg);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const spores = Array.from({ length: 18 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vy: 0.00025 + Math.random() * 0.0004,
      size: i % 4 === 0 ? 44 : 5 + (i % 3) * 2,
      isCube: i % 4 === 0,
      phase: i * 1.1,
    }));

    const draw = (now) => {
      if (!active) return;
      const t = now * 0.0008;

      ctx.fillStyle = cfg.bg;
      ctx.fillRect(0, 0, w, h);
      if (cachedGrad) {
        ctx.fillStyle = cachedGrad;
        ctx.fillRect(0, 0, w, h);
      }

      // Subtle square voxel grid
      ctx.strokeStyle = 'rgba(255,255,255,0.03)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }

      for (let i = 0; i < spores.length; i++) {
        const s = spores[i];
        s.y -= s.vy;
        if (s.y < -0.08) {
          s.y = 1.08;
          s.x = Math.random();
        }
        const px = s.x * w + Math.sin(t + s.phase) * 14;
        const py = s.y * h;
        if (s.isCube) {
          ctx.globalAlpha = 0.55;
          ctx.drawImage(cfg.cube, px - s.size / 2, py - s.size / 2, s.size, s.size);
          ctx.globalAlpha = 1;
        } else {
          ctx.fillStyle = `rgba(${cfg.rgb}, 0.42)`;
          ctx.fillRect(Math.floor(px), Math.floor(py), s.size, s.size);
        }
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

// Crisp Square Pixel XP Orb Particle Burst FX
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

  spawn(x, y, color = '#34D399', count = 20) {
    if (!this.ctx) return;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = 2.4 + Math.random() * 5.6;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 2.0,
        size: i % 3 === 0 ? 6 : 4,
        life: 1,
        decay: 0.024 + Math.random() * 0.02,
        color: i % 3 === 0 ? '#FEF08A' : color,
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
      p.vy += 0.18;
      p.vx *= 0.98;
      p.life -= p.decay;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      this.ctx.globalAlpha = Math.max(0, p.life);
      this.ctx.fillStyle = p.color;
      this.ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size);
    }
    this.ctx.globalAlpha = 1;
    if (this.particles.length > 0) {
      requestAnimationFrame(() => this._loop());
    } else {
      this.running = false;
    }
  }
}
