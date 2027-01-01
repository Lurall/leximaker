// 100% Authentic Minecraft Studio World & Biome Visual Engines (60-144 FPS)
// - Inspired by 3d-trim-forge (320x180 crisp nearest-neighbor pixel-art worlds + real local Minecraft PNGs)
// - Hero: Living Enchanting Sanctuary Overworld (twilight sky, blocky Moon, clouds, mountains, village, lanterns, pedestal + real ef.png)
// - Biome 01 (DE): Overworld Twilight Meadow & Village
// - Biome 02 (EN): True Underwater Ocean Monument (deep ocean gradient, sunbeams, Prismarine temple, Sea Lanterns, kelp, tropical fish, bubbles, coral)
// - Biome 03 (RU): Nether Fortress (untouched netherrack + crimson ember relics)
// - IntersectionObserver + Arena auto-pause (0% idle GPU)

const LOGICAL_W = 320;
const LOGICAL_H = 180;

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

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawMountainRange(ctx, rand, baseY, minH, maxH, step, color) {
  ctx.fillStyle = color;
  let curH = minH + rand() * (maxH - minH);
  for (let x = 0; x < LOGICAL_W; x += step) {
    const targetH = minH + rand() * (maxH - minH);
    const steps = Math.max(2, Math.floor(step / 2));
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const h = Math.round(curH + (targetH - curH) * t);
      ctx.fillRect(x + i * 2, baseY - h, 2, h + (LOGICAL_H - baseY));
    }
    curH = targetH;
  }
}

const staticLayerCache = new Map();
function drawCachedLayer(ctx, key, drawFn) {
  let layer = staticLayerCache.get(key);
  if (!layer) {
    layer = document.createElement('canvas');
    layer.width = LOGICAL_W;
    layer.height = LOGICAL_H;
    const lCtx = layer.getContext('2d');
    lCtx.imageSmoothingEnabled = false;
    drawFn(lCtx);
    staticLayerCache.set(key, layer);
  }
  ctx.drawImage(layer, 0, 0);
}

// =========================================================================
// 1. LIVING OVERWORLD ENCHANTING SANCTUARY (Hero & Overworld Biome)
// =========================================================================
function renderOverworldWorld(ctx, time, warmSunset = false) {
  const rand = mulberry32(warmSunset ? 204911 : 104729);
  const skyBands = warmSunset
    ? [
        [0, 32, '#14152e'],
        [32, 32, '#281f42'],
        [64, 30, '#4c2c4a'],
        [94, 24, '#7d4047'],
        [118, 20, '#b5643e'],
        [138, 18, '#d98e46'],
      ]
    : [
        [0, 34, '#080d1a'],
        [34, 34, '#0e172c'],
        [68, 28, '#15223c'],
        [96, 22, '#1d2e4c'],
        [118, 18, '#283d59'],
        [136, 18, '#374d61'],
      ];
  skyBands.forEach(([y, h, c]) => px(ctx, 0, y, LOGICAL_W, h, c));

  // Twinkling pixel stars
  for (let i = 0; i < 85; i++) {
    const sx = Math.floor(rand() * LOGICAL_W);
    const sy = Math.floor(rand() * (warmSunset ? 82 : 110));
    const sp = rand() * Math.PI * 2;
    const sz = rand() > 0.86 ? 2 : 1;
    const bright = (0.38 + 0.58 * Math.sin(time * 1.4 + sp)) * (warmSunset ? 0.65 : 1);
    ctx.fillStyle = `rgba(235, 244, 255, ${bright.toFixed(2)})`;
    ctx.fillRect(sx, sy, sz, sz);
  }

  // Iconic Blocky Minecraft Moon (Hero) or Warm Sunset Sun (Overworld Biome)
  if (warmSunset) {
    const sx = 248;
    const sy = 88;
    px(ctx, sx - 10, sy - 10, 38, 38, 'rgba(255, 198, 92, 0.14)');
    px(ctx, sx - 4, sy - 4, 26, 26, 'rgba(255, 218, 122, 0.25)');
    px(ctx, sx, sy, 18, 18, '#ffcf56');
    px(ctx, sx + 2, sy + 2, 14, 14, '#fff4b8');
  } else {
    const mx = 252;
    const my = 22;
    px(ctx, mx - 10, my - 10, 38, 38, 'rgba(180, 224, 255, 0.06)');
    px(ctx, mx - 4, my - 4, 26, 26, 'rgba(210, 236, 255, 0.14)');
    px(ctx, mx, my, 18, 18, '#e8f0fc');
    px(ctx, mx + 2, my + 2, 14, 14, '#f7faff');
    px(ctx, mx + 3, my + 4, 4, 3, '#c4d2e8');
    px(ctx, mx + 10, my + 3, 3, 4, '#cfdbee');
    px(ctx, mx + 6, my + 10, 5, 4, '#b8c8e0');
  }

  // Drifting Minecraft blocky clouds
  const cloudDrift = (time * 1.4) % (LOGICAL_W + 64);
  const clouds = [
    { x: 30, y: 20, w: 42, h: 6 },
    { x: 140, y: 36, w: 48, h: 7 },
    { x: 256, y: 48, w: 34, h: 5 },
    { x: 88, y: 62, w: 30, h: 5 },
  ];
  clouds.forEach((c) => {
    const cx = Math.floor(((c.x + cloudDrift) % (LOGICAL_W + 64)) - 44);
    px(ctx, cx, c.y, c.w, c.h, warmSunset ? 'rgba(255, 206, 165, 0.18)' : 'rgba(215, 232, 255, 0.14)');
    px(ctx, cx + 4, c.y - 2, c.w - 10, 2, warmSunset ? 'rgba(255, 228, 195, 0.14)' : 'rgba(240, 248, 255, 0.11)');
  });

  // Layered voxel mountains
  drawMountainRange(ctx, rand, 146, 14, 48, 18, warmSunset ? '#271e30' : '#121b2e');
  drawMountainRange(ctx, rand, 152, 8, 28, 14, warmSunset ? '#1b1724' : '#0d1422');

  // Silhouetted Pixel Trees
  const groundY = 152;
  const treeXs = [16, 32, 46, 62, 76, 244, 262, 280, 298];
  treeXs.forEach((tx, idx) => {
    const ty = 136 + (idx % 3) * 3;
    px(ctx, tx + 2, ty + 5, 2, 10, '#1a151c');
    px(ctx, tx, ty, 6, 6, warmSunset ? '#1b2b1e' : '#10241f');
    px(ctx, tx + 1, ty - 2, 4, 2, warmSunset ? '#253c28' : '#17362c');
  });

  // Cozy Minecraft Village & Enchanting Tower along the horizon
  const houses = [
    { x: 90, w: 18, h: 15, roof: 5, wins: [[3, 5], [11, 5]] },
    { x: 112, w: 14, h: 12, roof: 4, wins: [[4, 4]] },
    { x: 130, w: 22, h: 18, roof: 6, wins: [[4, 5], [10, 5], [16, 5], [10, 11]] },
    { x: 156, w: 16, h: 26, roof: 6, wins: [[5, 4], [5, 11], [5, 18]] },
    { x: 178, w: 20, h: 15, roof: 5, wins: [[4, 5], [12, 5]] },
    { x: 204, w: 16, h: 13, roof: 4, wins: [[5, 4], [10, 4]] },
  ];
  houses.forEach((h) => {
    const hy = groundY - h.h;
    px(ctx, h.x, hy, h.w, h.h, '#16141e');
    for (let r = 0; r < h.roof; r++) {
      px(ctx, h.x - 1 + r, hy - r - 1, h.w + 2 - r * 2, 1, '#211c28');
    }
    h.wins.forEach(([wx, wy], idx) => {
      const flicker = 0.85 + 0.15 * Math.sin(time * 3.1 + h.x + idx);
      px(ctx, h.x + wx - 1, hy + wy - 1, 5, 5, `rgba(255, 178, 66, ${(0.22 * flicker).toFixed(2)})`);
      px(ctx, h.x + wx, hy + wy, 3, 3, '#ffcf5c');
      px(ctx, h.x + wx, hy + wy, 1, 1, '#fff3bd');
    });
  });

  // Warm flickering torch posts along the village path
  [84, 152, 226].forEach((tx) => {
    const f = 0.78 + 0.22 * Math.sin(time * 4.8 + tx);
    px(ctx, tx - 5, groundY - 10, 11, 11, `rgba(255, 168, 56, ${(0.24 * f).toFixed(2)})`);
    px(ctx, tx, groundY - 5, 1, 5, '#593b25');
    px(ctx, tx, groundY - 6, 1, 2, '#ffcf4d');
  });

  // Cached grass, poppies & textured dirt/stone ground strip
  drawCachedLayer(ctx, warmSunset ? 'overworld_warm_ground' : 'overworld_night_ground', (gCtx) => {
    const gRand = mulberry32(warmSunset ? 99211 : 99103);
    const grassA = warmSunset ? '#254d26' : '#1b3d24';
    const grassB = warmSunset ? '#316330' : '#23522d';
    for (let x = 0; x < LOGICAL_W; x += 2) {
      px(gCtx, x, groundY, 2, 3, (x / 2) % 2 === 0 ? grassA : grassB);
      if (gRand() > 0.65) px(gCtx, x, groundY - 2, 1, 2, grassB);
      if (gRand() > 0.94) {
        px(gCtx, x, groundY - 3, 2, 2, gRand() > 0.4 ? '#d13636' : '#f2cf3d');
        px(gCtx, x, groundY - 1, 1, 1, grassA);
      }
    }
    for (let y = groundY + 3; y < LOGICAL_H; y += 2) {
      for (let x = 0; x < LOGICAL_W; x += 2) {
        const r = gRand();
        const col =
          y > groundY + 14 && r > 0.72
            ? '#2a2e38'
            : r > 0.7
              ? '#38261b'
              : r > 0.35
                ? '#2a1d14'
                : '#1f150f';
        px(gCtx, x, y, 2, 2, col);
      }
    }
  });
}

// =========================================================================
// 2. TRUE UNDERWATER OCEAN MONUMENT BIOME (English / Biome 02)
// =========================================================================
function renderOceanMonument(ctx, time) {
  const rand = mulberry32(88421);
  const groundY = 152;

  // Deep underwater ocean depth bands
  const bands = [
    [0, 28, '#0f5778'],
    [28, 34, '#0b425e'],
    [62, 36, '#08324a'],
    [98, 34, '#062438'],
    [132, 24, '#041929'],
  ];
  bands.forEach(([y, h, c]) => px(ctx, 0, y, LOGICAL_W, h, c));

  // Swaying diagonal underwater sunbeams from the ocean surface
  [36, 118, 206, 268].forEach((bx, idx) => {
    const sway = Math.round(Math.sin(time * 0.45 + idx) * 5);
    for (let y = 0; y < 136; y += 4) {
      const rx = bx + sway + Math.round(y * 0.24);
      px(ctx, rx, y, 18, 4, 'rgba(120, 238, 255, 0.055)');
      px(ctx, rx + 5, y, 8, 4, 'rgba(175, 250, 255, 0.05)');
    }
  });

  // Distant Prismarine Ocean Monument with glowing Sea Lanterns
  const mx = 176;
  px(ctx, mx, groundY - 22, 88, 22, '#1e5a5c');
  px(ctx, mx + 10, groundY - 36, 68, 14, '#246b6c');
  px(ctx, mx + 22, groundY - 48, 44, 12, '#2d7d7c');
  px(ctx, mx + 34, groundY - 56, 20, 8, '#38918e');
  // Entrance archway + Sea Lantern beacons
  px(ctx, mx + 39, groundY - 16, 10, 16, '#071f29');
  [
    [mx + 6, groundY - 16],
    [mx + 78, groundY - 16],
    [mx + 18, groundY - 30],
    [mx + 66, groundY - 30],
    [mx + 42, groundY - 42],
  ].forEach(([lx, ly], idx) => {
    const glow = 0.2 + 0.08 * Math.sin(time * 2.2 + idx);
    px(ctx, lx - 2, ly - 2, 8, 8, `rgba(140, 255, 245, ${glow.toFixed(2)})`);
    px(ctx, lx, ly, 4, 4, '#9efcf4');
    px(ctx, lx + 1, ly + 1, 2, 2, '#ecffff');
  });

  // Swaying underwater Kelp stalks
  [16, 28, 44, 86, 274, 292, 308].forEach((kx, idx) => {
    const kh = 38 + (idx % 3) * 18;
    for (let y = 0; y < kh; y += 4) {
      const sway = Math.round(Math.sin(time * 1.15 + y * 0.09 + idx) * 1.6);
      px(ctx, kx + sway, groundY - y - 4, 3, 4, y % 8 === 0 ? '#2e8c49' : '#1f6936');
    }
  });

  // Tropical Fish swimming across the reef
  [
    { baseX: 66, y: 74, speed: 5.2, col: '#ff8c38', fin: '#ffffff' },
    { baseX: 215, y: 60, speed: -4.2, col: '#ffe04d', fin: '#48e8dc' },
    { baseX: 132, y: 98, speed: 3.6, col: '#ff66a3', fin: '#ffe8f0' },
  ].forEach((f) => {
    const fx = Math.floor((((f.baseX + time * f.speed) % LOGICAL_W) + LOGICAL_W) % LOGICAL_W);
    const dir = f.speed >= 0 ? 1 : -1;
    px(ctx, fx, f.y, 5, 3, f.col);
    px(ctx, dir > 0 ? fx - 2 : fx + 5, f.y, 2, 3, f.fin);
    px(ctx, dir > 0 ? fx + 3 : fx + 1, f.y + 1, 1, 1, '#081824');
  });

  // Rising Underwater Bubble Columns
  for (let i = 0; i < 44; i++) {
    const bx = Math.floor(rand() * LOGICAL_W);
    const by = Math.floor(150 - ((rand() * 145 + time * (6 + rand() * 5)) % 148));
    const sz = i % 4 === 0 ? 2 : 1;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(190, 250, 255, 0.62)' : 'rgba(110, 228, 248, 0.42)';
    ctx.fillRect(bx, by, sz, sz);
  }

  // Colorful Coral Reef clusters
  [
    { x: 54, c1: '#e84a8a', c2: '#ff85b8' },
    { x: 110, c1: '#e6b82e', c2: '#ffe66d' },
    { x: 144, c1: '#9c4ce8', c2: '#d494ff' },
    { x: 256, c1: '#e8564a', c2: '#ff9085' },
  ].forEach((c) => {
    px(ctx, c.x, groundY - 6, 8, 6, c.c1);
    px(ctx, c.x + 1, groundY - 9, 2, 3, c.c2);
    px(ctx, c.x + 5, groundY - 8, 2, 2, c.c2);
  });

  // Sandy & Prismarine Ocean Floor (cached once!)
  drawCachedLayer(ctx, 'ocean_floor_v2', (gCtx) => {
    const gRand = mulberry32(88429);
    for (let y = groundY; y < LOGICAL_H; y += 2) {
      for (let x = 0; x < LOGICAL_W; x += 2) {
        const r = gRand();
        const col =
          y < groundY + 6
            ? r > 0.45 ? '#b8a874' : '#9c8d5e'
            : r > 0.55 ? '#486c6e' : '#2a4a4f';
        px(gCtx, x, y, 2, 2, col);
      }
    }
  });
}

// =========================================================================
// HERO & FOOTER CANVAS ENGINE
// =========================================================================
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

  // Offscreen 320x180 pixel-art world buffer (blitted nearest-neighbor at 60-144 FPS!)
  const worldBuf = document.createElement('canvas');
  worldBuf.width = LOGICAL_W;
  worldBuf.height = LOGICAL_H;
  const wCtx = worldBuf.getContext('2d');
  wCtx.imageSmoothingEnabled = false;

  // Pre-bake enchantment aura once
  const bookAura = document.createElement('canvas');
  bookAura.width = 96;
  bookAura.height = 96;
  const aCtx = bookAura.getContext('2d');
  const auraGrad = aCtx.createRadialGradient(48, 48, 4, 48, 48, 48);
  auraGrad.addColorStop(0, 'rgba(192, 132, 252, 0.55)');
  auraGrad.addColorStop(0.55, 'rgba(52, 211, 153, 0.22)');
  auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
  aCtx.fillStyle = auraGrad;
  aCtx.fillRect(0, 0, 96, 96);

  const heroCenterBook = loadLocalPng('./assets/minecraft/optifine/cit/items/43efficiency/ef.png');
  const heroTableTex = loadLocalPng('./assets/minecraft/textures/block/respawn_anchor_bottom_4.png');
  const flankRelics = [
    loadLocalPng('./assets/minecraft/textures/item/diamond_sword.png'),
    loadLocalPng('./assets/minecraft/textures/item/trident.png'),
    loadLocalPng('./assets/minecraft/optifine/cit/items/18fl/bow.png'),
    loadLocalPng('./assets/minecraft/textures/item/netherite_sword.png'),
  ];

  let bgGrad = null;
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, Math.floor(rect.width));
    h = Math.max(1, Math.floor(rect.height));
    canvas.width = w;
    canvas.height = h;
    bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    bgGrad.addColorStop(0, `rgba(${accentRGB}, 0.14)`);
    bgGrad.addColorStop(1, '#0b0e12');
  };

  const onMove = (e) => {
    tx = e.clientX / Math.max(1, window.innerWidth);
    ty = e.clientY / Math.max(1, window.innerHeight);
  };

  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', onMove, { passive: true });

  const loop = (now) => {
    if (!active) return;
    const t = now * 0.001;
    mx += (tx - mx) * 0.05;
    my += (ty - my) * 0.05;

    ctx.imageSmoothingEnabled = false;

    if (isHero) {
      // 1. Render crisp 320x180 living Minecraft Overworld Sanctuary
      renderOverworldWorld(wCtx, t, false);
      // Cover-fit draw with subtle parallax pan
      const scale = Math.max(w / LOGICAL_W, h / LOGICAL_H) * 1.04;
      const dw = Math.ceil(LOGICAL_W * scale);
      const dh = Math.ceil(LOGICAL_H * scale);
      const dx = Math.round((w - dw) * 0.5 - (mx - 0.5) * 18);
      const dy = Math.round((h - dh) * 0.5 - (my - 0.5) * 10);
      ctx.drawImage(worldBuf, dx, dy, dw, dh);

      // 2. Grounded Enchanting Sanctuary Pedestal in upper-left visual focal zone (ZERO overlap with headline!)
      const cx = (w >= 960 ? w * 0.24 : w * 0.5) + (mx - 0.5) * 12;
      const cy = (w >= 960 ? h * 0.27 : h * 0.22) + (my - 0.5) * 8;

      // Pedestal shadow + real cartography_table_top.png
      if (heroTableTex.complete && heroTableTex.naturalWidth > 0) {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(Math.round(cx - 34), Math.round(cy + 68), 68, 8);
        ctx.drawImage(heroTableTex, Math.round(cx - 30), Math.round(cy + 14), 60, 60);
      }

      // Levitating real Enchanted Book (ef.png) with soft glow
      const bookBob = Math.sin(t * 2.2) * 7;
      ctx.save();
      ctx.translate(Math.round(cx), Math.round(cy - 22 + bookBob));
      ctx.drawImage(bookAura, -48, -48, 96, 96);
      if (heroCenterBook.complete && heroCenterBook.naturalWidth > 0) {
        ctx.drawImage(heroCenterBook, -32, -32, 64, 64);
      }
      ctx.restore();

      // 4 Symmetrical orbiting Minecraft weapon relics (well-spaced, clean silhouette)
      for (let i = 0; i < flankRelics.length; i++) {
        const img = flankRelics[i];
        if (!img.complete || img.naturalWidth === 0) continue;
        const ang = t * 0.42 + (i / flankRelics.length) * Math.PI * 2;
        const rx = cx + Math.cos(ang) * 96;
        const ry = cy + Math.sin(ang) * 34;
        ctx.globalAlpha = 0.72 + Math.sin(ang) * 0.24;
        ctx.drawImage(img, Math.round(rx - 18), Math.round(ry - 18), 36, 36);
      }
      ctx.globalAlpha = 1;
    } else {
      // Footer portal subtle sanctuary glow
      ctx.fillStyle = '#0b0e12';
      ctx.fillRect(0, 0, w, h);
      if (bgGrad) {
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);
      }
      for (let i = 0; i < flankRelics.length; i++) {
        const img = flankRelics[i];
        if (!img.complete || img.naturalWidth === 0) continue;
        const bx = w * (0.16 + i * 0.22) + (mx - 0.5) * 16;
        const by = h * 0.46 + Math.sin(t * 1.4 + i * 1.5) * 12;
        ctx.globalAlpha = 0.34;
        ctx.drawImage(img, Math.round(bx - 20), Math.round(by - 20), 40, 40);
      }
      ctx.globalAlpha = 1;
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

// =========================================================================
// 3 MINECRAFT BIOME CURTAIN CANVASES (Overworld / True Ocean / Nether)
// =========================================================================
export function initPanelCanvases() {
  const canvases = document.querySelectorAll('.panel-canvas');
  const netherRelics = [
    loadLocalPng('./assets/minecraft/textures/item/netherite_sword.png'),
    loadLocalPng('./assets/minecraft/textures/item/ender_dragon_spawn_egg.png'),
  ];
  const oceanTrident = loadLocalPng('./assets/minecraft/textures/item/trident.png');

  canvases.forEach((canvas) => {
    const theme = canvas.dataset.theme || 'de';
    const ctx = canvas.getContext('2d', { alpha: false });
    let w = 1;
    let h = 1;
    let active = false;
    let raf = 0;

    const buf = document.createElement('canvas');
    buf.width = LOGICAL_W;
    buf.height = LOGICAL_H;
    const bCtx = buf.getContext('2d');
    bCtx.imageSmoothingEnabled = false;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(1, Math.floor(rect.width));
      h = Math.max(1, Math.floor(rect.height));
      canvas.width = w;
      canvas.height = h;
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const spores = Array.from({ length: 16 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vy: 0.00025 + Math.random() * 0.0004,
      size: i % 4 === 0 ? 40 : 5 + (i % 3) * 2,
      isRelic: i % 4 === 0,
      phase: i * 1.1,
    }));

    const draw = (now) => {
      if (!active) return;
      const t = now * 0.001;
      ctx.imageSmoothingEnabled = false;

      if (theme === 'en') {
        // BİYOM 02: TRUE UNDERWATER OCEAN MONUMENT
        renderOceanMonument(bCtx, t);
        const scale = Math.max(w / LOGICAL_W, h / LOGICAL_H);
        const dw = Math.ceil(LOGICAL_W * scale);
        const dh = Math.ceil(LOGICAL_H * scale);
        ctx.drawImage(buf, Math.round((w - dw) * 0.5), Math.round((h - dh) * 0.5), dw, dh);
        if (oceanTrident.complete && oceanTrident.naturalWidth > 0) {
          ctx.globalAlpha = 0.32;
          ctx.drawImage(oceanTrident, Math.round(w * 0.14), Math.round(h * 0.36 + Math.sin(t * 1.4) * 10), 42, 42);
          ctx.globalAlpha = 1;
        }
      } else if (theme === 'de') {
        // BİYOM 01: OVERWORLD GOLDEN TWILIGHT VILLAGE
        renderOverworldWorld(bCtx, t, true);
        const scale = Math.max(w / LOGICAL_W, h / LOGICAL_H);
        const dw = Math.ceil(LOGICAL_W * scale);
        const dh = Math.ceil(LOGICAL_H * scale);
        ctx.drawImage(buf, Math.round((w - dw) * 0.5), Math.round((h - dh) * 0.5), dw, dh);
      } else {
        // BİYOM 03: NETHER (UNTOUCHED — preserves netherrack overlay + crimson embers!)
        ctx.fillStyle = '#14090d';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < spores.length; i++) {
          const s = spores[i];
          s.y -= s.vy;
          if (s.y < -0.08) { s.y = 1.08; s.x = Math.random(); }
          const pxX = s.x * w + Math.sin(t + s.phase) * 14;
          const pxY = s.y * h;
          if (s.isRelic) {
            const img = netherRelics[i % netherRelics.length];
            if (img && img.complete && img.naturalWidth > 0) {
              ctx.globalAlpha = 0.45;
              ctx.drawImage(img, Math.round(pxX - s.size / 2), Math.round(pxY - s.size / 2), s.size, s.size);
              ctx.globalAlpha = 1;
            }
          } else {
            ctx.fillStyle = 'rgba(244, 63, 94, 0.45)';
            ctx.fillRect(Math.floor(pxX), Math.floor(pxY), s.size, s.size);
          }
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
