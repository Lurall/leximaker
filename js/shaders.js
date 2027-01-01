// 100% Authentic Local Minecraft PNG Hero Sanctuary & Biome Visual Engines
// - Hero: Real Enchanted Book (ef.png), Cartography Pedestal & orbiting Minecraft item PNGs
// - 3 Distinct Biome Curtains (Overworld / Ocean Monument / Nether Fortress) using real PNGs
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

function loadLocalPng(src) {
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  return img;
}

// Hero & Footer Real-Asset Enchanting Sanctuary Canvas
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

  const isHero = (options.count || 16) >= 14;
  const accentRGB = options.accentRGB || '52, 211, 153';

  // Pre-bake purple enchantment glow once (0 per-frame gradient allocations!)
  const bookAura = document.createElement('canvas');
  bookAura.width = 76;
  bookAura.height = 76;
  const aCtx = bookAura.getContext('2d');
  const auraGrad = aCtx.createRadialGradient(38, 38, 2, 38, 38, 38);
  auraGrad.addColorStop(0, 'rgba(192, 132, 252, 0.55)');
  auraGrad.addColorStop(0.6, 'rgba(52, 211, 153, 0.18)');
  auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
  aCtx.fillStyle = auraGrad;
  aCtx.fillRect(0, 0, 76, 76);

  const runes = ['ᔑ', 'ʖ', 'ᓵ', '↸', 'ᒷ', '⎓', '⊣', '⍑', '╎', '⋮', 'ꖌ', 'ꖎ'];
  let bgGrad = null;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, Math.floor(rect.width));
    h = Math.max(1, Math.floor(rect.height));
    canvas.width = w;
    canvas.height = h;
    bgGrad = ctx.createRadialGradient(w * 0.68, h * 0.42, 20, w * 0.55, h * 0.5, Math.max(w, h) * 0.82);
    bgGrad.addColorStop(0, `rgba(${accentRGB}, 0.16)`);
    bgGrad.addColorStop(0.45, 'rgba(139, 92, 246, 0.08)');
    bgGrad.addColorStop(1, '#0b0e12');
  };

  const onMove = (e) => {
    tx = e.clientX / Math.max(1, window.innerWidth);
    ty = e.clientY / Math.max(1, window.innerHeight);
  };

  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', onMove, { passive: true });

  // 100% Authentic Local Minecraft PNG Assets for Hero Sanctuary & Floating Relics (Zero hand-drawn blocks!)
  const loadPng = (src) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    return img;
  };
  const heroCenterBook = loadPng('./assets/minecraft/optifine/cit/items/43efficiency/ef.png');
  const heroTableTex = loadPng('./assets/minecraft/textures/block/cartography_table_top.png');
  const heroRelics = [
    loadPng('./assets/minecraft/textures/item/diamond_sword.png'),
    loadPng('./assets/minecraft/textures/item/trident.png'),
    loadPng('./assets/minecraft/optifine/cit/items/18fl/bow.png'),
    loadPng('./assets/minecraft/textures/item/experience_bottle.png'),
    loadPng('./assets/minecraft/textures/item/netherite_sword.png'),
    loadPng('./assets/minecraft/textures/item/compass_00.png'),
    loadPng('./assets/minecraft/textures/break/chest.png'),
    loadPng('./assets/minecraft/textures/item/golden_carrot.png'),
    loadPng('./assets/minecraft/textures/item/ender_dragon_spawn_egg.png'),
    loadPng('./assets/minecraft/textures/item/netherite_ingot.png'),
  ];

  // Streaming Galactic Runes flying FROM orbiting relics INTO the central Enchanted Book!
  const runeStreams = Array.from({ length: isHero ? 24 : 10 }, (_, i) => ({
    angle: (i / (isHero ? 24 : 10)) * Math.PI * 2,
    progress: Math.random(),
    speed: 0.004 + Math.random() * 0.005,
    rune: runes[i % runes.length],
    radius: 138 + (i % 4) * 28,
  }));

  const floatBlocks = Array.from({ length: isHero ? 10 : 7 }, (_, i) => ({
    x: 0.08 + ((i * 23) % 86) / 100,
    y: 0.15 + ((i * 31) % 72) / 100,
    size: 36 + (i % 3) * 12,
    phase: i * 1.2,
    depth: 0.35 + (i / 10) * 0.55,
    img: heroRelics[i % heroRelics.length],
  }));

  const loop = (now) => {
    if (!active) return;
    const t = now * 0.001;
    mx += (tx - mx) * 0.06;
    my += (ty - my) * 0.06;

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0b0e12';
    ctx.fillRect(0, 0, w, h);
    if (bgGrad) {
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);
    }

    // Subtle chunk floor grid
    ctx.strokeStyle = 'rgba(255,255,255,0.028)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    const ox = (mx - 0.5) * 38;
    const oy = (my - 0.5) * 26;

    // Drifting real Minecraft item PNGs in outer depth
    for (let i = 0; i < floatBlocks.length; i++) {
      const b = floatBlocks[i];
      if (!b.img.complete || b.img.naturalWidth === 0) continue;
      const bx = b.x * w + ox * b.depth;
      const by = b.y * h + Math.sin(t + b.phase) * 12 * b.depth + oy * b.depth;
      ctx.globalAlpha = 0.24 + b.depth * 0.28;
      ctx.drawImage(b.img, Math.round(bx - b.size * 0.5), Math.round(by - b.size * 0.5), b.size, b.size);
    }
    ctx.globalAlpha = 1;

    // Hero Centerpiece: 100% Real Minecraft PNG Enchanting Sanctuary
    if (isHero) {
      const cx = (w >= 960 ? w * 0.44 : w * 0.72) + ox * 0.55;
      const cy = (w >= 960 ? h * 0.27 : h * 0.46) + oy * 0.45;

      // Orbiting ring of 6 real Minecraft relic PNGs
      for (let i = 0; i < 6; i++) {
        const img = heroRelics[i];
        if (!img.complete || img.naturalWidth === 0) continue;
        const ang = t * 0.35 + (i / 6) * Math.PI * 2;
        const rx = cx + Math.cos(ang) * 124;
        const ry = cy + Math.sin(ang) * 54;
        const bob = Math.sin(t * 1.6 + i) * 5;
        ctx.globalAlpha = 0.72 + Math.sin(ang) * 0.25;
        ctx.drawImage(img, Math.round(rx - 22), Math.round(ry + bob - 22), 44, 44);
      }
      ctx.globalAlpha = 1;

      // Central Enchanting Pedestal using real cartography_table_top.png
      if (heroTableTex.complete && heroTableTex.naturalWidth > 0) {
        ctx.drawImage(heroTableTex, Math.round(cx - 32), Math.round(cy + 14), 64, 64);
      }

      // Levitating REAL Enchanted Book PNG (ef.png) hovering above pedestal!
      const bookBob = Math.sin(t * 2.4) * 8;
      const bkX = cx;
      const bkY = cy - 28 + bookBob;
      ctx.save();
      ctx.translate(Math.round(bkX), Math.round(bkY));
      ctx.rotate(Math.sin(t * 1.2) * 0.08);
      ctx.drawImage(bookAura, -44, -44, 88, 88);
      if (heroCenterBook.complete && heroCenterBook.naturalWidth > 0) {
        ctx.drawImage(heroCenterBook, -32, -32, 64, 64);
      }
      ctx.restore();

      // Galactic Alphabet Runes streaming INTO the hovering Enchanted Book!
      ctx.font = '700 13px monospace';
      ctx.textAlign = 'center';
      for (let i = 0; i < runeStreams.length; i++) {
        const rs = runeStreams[i];
        rs.progress += rs.speed;
        if (rs.progress >= 1) {
          rs.progress = 0;
          rs.angle = Math.random() * Math.PI * 2;
        }
        const inv = 1 - rs.progress;
        const rx = cx + Math.cos(rs.angle) * rs.radius * inv;
        const ry = cy - 24 + Math.sin(rs.angle) * (rs.radius * 0.52) * inv - Math.sin(rs.progress * Math.PI) * 26;
        const alpha = Math.sin(rs.progress * Math.PI) * 0.72;
        ctx.fillStyle = i % 2 === 0 ? `rgba(192, 132, 252, ${alpha.toFixed(2)})` : `rgba(52, 211, 153, ${alpha.toFixed(2)})`;
        ctx.fillText(rs.rune, rx, ry);
      }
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

// 3 Minecraft Biome Curtain Canvases (100% Real Local Minecraft PNGs)
export function initPanelCanvases() {
  const canvases = document.querySelectorAll('.panel-canvas');
  const configs = {
    de: {
      bg: '#100e0b',
      rgb: '245, 158, 11',
      rgb2: '52, 211, 153',
      relics: [
        loadLocalPng('./assets/minecraft/textures/item/golden_carrot.png'),
        loadLocalPng('./assets/minecraft/optifine/cit/items/43efficiency/ef.png'),
      ],
    },
    en: {
      bg: '#091217',
      rgb: '74, 237, 217',
      rgb2: '56, 189, 248',
      relics: [
        loadLocalPng('./assets/minecraft/textures/item/trident.png'),
        loadLocalPng('./assets/minecraft/textures/item/diamond_sword.png'),
      ],
    },
    ru: {
      bg: '#14090d',
      rgb: '244, 63, 94',
      rgb2: '168, 85, 247',
      relics: [
        loadLocalPng('./assets/minecraft/textures/item/netherite_sword.png'),
        loadLocalPng('./assets/minecraft/textures/item/ender_dragon_spawn_egg.png'),
      ],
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
          const img = cfg.relics[i % cfg.relics.length];
          if (img && img.complete && img.naturalWidth > 0) {
            ctx.imageSmoothingEnabled = false;
            ctx.globalAlpha = 0.45;
            ctx.drawImage(img, Math.round(px - s.size / 2), Math.round(py - s.size / 2), s.size, s.size);
            ctx.globalAlpha = 1;
          }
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
    if (this.particles.length > 0) requestAnimationFrame(() => this._loop());
    else this.running = false;
  }
}
