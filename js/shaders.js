// 100% Authentic Minecraft Studio World & Biome Visual Engines (60-144 FPS)
// - Inspired by 3d-trim-forge (320x180 crisp nearest-neighbor pixel-art worlds + real local Minecraft PNGs)
// - Hero: Living Enchanting Sanctuary Overworld (twilight sky, blocky Moon, clouds, mountains, village, lanterns, pedestal + real ef.png)
// - Biome 01 (DE): Overworld Twilight Meadow & Village
// - Biome 02 (EN): True Underwater Ocean Monument (deep ocean gradient, sunbeams, Prismarine temple, Sea Lanterns, kelp, tropical fish, bubbles, coral)
// - Biome 03 (RU): Living Nether Fortress & Crimson Forest (cavern ceiling, glowstone, lava falls, fortress arches, lava sea, crimson trees, soul fire, Ghast)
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

function drawPixelHalo(ctx, cx, cy, r, rgb, alpha) {
  // Stepped circular/diamond pixel-art glow (avoids boxy rectangular halos)
  px(ctx, cx - r, cy - Math.round(r * 0.6), r * 2, Math.round(r * 1.2), `rgba(${rgb}, ${(alpha * 0.45).toFixed(2)})`);
  px(ctx, cx - Math.round(r * 0.6), cy - r, Math.round(r * 1.2), r * 2, `rgba(${rgb}, ${(alpha * 0.45).toFixed(2)})`);
  const r2 = Math.max(2, Math.round(r * 0.62));
  px(ctx, cx - r2, cy - r2, r2 * 2, r2 * 2, `rgba(${rgb}, ${alpha.toFixed(2)})`);
}

// =========================================================================
// 1. LIVING OVERWORLD ENCHANTING SANCTUARY (Hero & Overworld Biome)
// =========================================================================
function renderOverworldWorld(ctx, time, warmSunset = false) {
  const rand = mulberry32(warmSunset ? 204911 : 104729);
  const groundY = 152;
  const skyBands = warmSunset
    ? [
        [0, 26, '#14112b'],
        [26, 26, '#2a1c42'],
        [52, 26, '#52294d'],
        [78, 24, '#873e47'],
        [102, 22, '#bf613b'],
        [124, 16, '#e39342'],
        [140, 14, '#f5c25d'],
      ]
    : [
        [0, 28, '#070c1a'],
        [28, 28, '#0d162c'],
        [56, 26, '#14223e'],
        [82, 24, '#1c3052'],
        [106, 22, '#274266'],
        [128, 26, '#395a78'],
      ];
  skyBands.forEach(([y, h, c]) => px(ctx, 0, y, LOGICAL_W, h, c));

  // Twinkling pixel stars
  const starCount = warmSunset ? 48 : 88;
  for (let i = 0; i < starCount; i++) {
    const sx = Math.floor(rand() * LOGICAL_W);
    const sy = Math.floor(rand() * (warmSunset ? 74 : 108));
    const sp = rand() * Math.PI * 2;
    const sz = rand() > 0.87 ? 2 : 1;
    const bright = (0.36 + 0.6 * Math.sin(time * 1.45 + sp)) * (warmSunset ? 0.68 : 1);
    ctx.fillStyle = `rgba(235, 245, 255, ${bright.toFixed(2)})`;
    ctx.fillRect(sx, sy, sz, sz);
  }

  // Occasional gentle shooting star in the Hero night sky
  if (!warmSunset) {
    const meteorCycle = (time * 0.14) % 1;
    if (meteorCycle < 0.16) {
      const p = meteorCycle / 0.16;
      const mx = Math.round(74 + p * 84);
      const my = Math.round(16 + p * 26);
      px(ctx, mx, my, 2, 2, 'rgba(255, 252, 230, 0.9)');
      px(ctx, mx - 4, my - 1, 4, 1, 'rgba(180, 225, 255, 0.55)');
      px(ctx, mx - 8, my - 2, 4, 1, 'rgba(140, 200, 255, 0.25)');
    }
  }

  // Iconic Blocky Minecraft Moon (Hero) or Warm Sunset Sun (Overworld Biome) with stepped halo
  if (warmSunset) {
    const sx = 242;
    const sy = 64;
    drawPixelHalo(ctx, sx + 9, sy + 9, 24, '255, 198, 92', 0.22);
    px(ctx, sx, sy, 18, 18, '#ffcf56');
    px(ctx, sx + 2, sy + 2, 14, 14, '#fff2ad');
    px(ctx, sx + 4, sy + 4, 10, 10, '#fffbe0');
  } else {
    const mx = 248;
    const my = 20;
    drawPixelHalo(ctx, mx + 9, my + 9, 22, '185, 225, 255', 0.16);
    px(ctx, mx, my, 18, 18, '#e3eefc');
    px(ctx, mx + 2, my + 2, 14, 14, '#f7faff');
    px(ctx, mx + 3, my + 4, 4, 3, '#c0d0e6');
    px(ctx, mx + 10, my + 3, 3, 4, '#cad8ec');
    px(ctx, mx + 6, my + 10, 5, 4, '#b5c6de');
  }

  // Drifting Minecraft blocky clouds
  const cloudDrift = (time * 1.45) % (LOGICAL_W + 70);
  const clouds = [
    { x: 26, y: 20, w: 44, h: 6 },
    { x: 138, y: 34, w: 50, h: 7 },
    { x: 254, y: 46, w: 36, h: 5 },
    { x: 84, y: 58, w: 32, h: 5 },
  ];
  clouds.forEach((c) => {
    const cx = Math.floor(((c.x + cloudDrift) % (LOGICAL_W + 70)) - 48);
    px(ctx, cx, c.y, c.w, c.h, warmSunset ? 'rgba(255, 206, 165, 0.22)' : 'rgba(210, 230, 255, 0.15)');
    px(ctx, cx + 4, c.y - 2, c.w - 10, 2, warmSunset ? 'rgba(255, 234, 198, 0.2)' : 'rgba(240, 248, 255, 0.13)');
  });

  // Cached 3-layer voxel mountains, village architecture, framing trees & textured ground
  const bgKey = warmSunset ? 'overworld_de_scene_v3' : 'overworld_hero_scene_v3';
  drawCachedLayer(ctx, bgKey, (sc) => {
    const sRand = mulberry32(warmSunset ? 204919 : 104743);

    // 3-layer voxel mountains
    drawMountainRange(sc, sRand, 142, 22, 56, 20, warmSunset ? '#3b243c' : '#152238');
    drawMountainRange(sc, sRand, 148, 14, 38, 16, warmSunset ? '#291b2e' : '#101a2c');
    drawMountainRange(sc, sRand, 152, 8, 24, 14, warmSunset ? '#1b1420' : '#0b1220');

    // Mid-distance silhouetted spruce pines
    const midTrees = [58, 72, 236, 250];
    midTrees.forEach((tx, idx) => {
      const ty = 136 + (idx % 2) * 3;
      px(sc, tx + 2, ty + 6, 2, 10, '#181218');
      px(sc, tx, ty + 1, 6, 6, warmSunset ? '#1e3322' : '#122923');
      px(sc, tx + 1, ty - 2, 4, 3, warmSunset ? '#29452d' : '#193b31');
      px(sc, tx + 2, ty - 4, 2, 2, warmSunset ? '#345738' : '#214d40');
    });

    // Cozy Minecraft Village & Stone Watchtower along the horizon
    const houses = [
      { x: 86, w: 18, h: 15, roof: 5, stone: false },
      { x: 108, w: 15, h: 12, roof: 4, stone: false },
      { x: 127, w: 22, h: 17, roof: 6, stone: false },
      { x: 153, w: 16, h: 28, roof: 0, stone: true }, // Stone Watchtower with battlements
      { x: 174, w: 20, h: 15, roof: 5, stone: false },
      { x: 199, w: 18, h: 13, roof: 4, stone: false },
    ];
    houses.forEach((h) => {
      const hy = groundY - h.h;
      px(sc, h.x, hy, h.w, h.h, h.stone ? '#232836' : '#1c1824');
      px(sc, h.x, hy, 2, h.h, h.stone ? '#343b4f' : '#2a2333');
      px(sc, h.x + h.w - 2, hy, 2, h.h, '#110f17');
      if (h.stone) {
        // Watchtower stone battlements
        px(sc, h.x - 2, hy - 3, h.w + 4, 3, '#2d3345');
        for (let bx = h.x - 2; bx < h.x + h.w + 2; bx += 5) {
          px(sc, bx, hy - 6, 3, 3, '#3c455c');
        }
      } else {
        // Pitched Minecraft oak/spruce roof
        for (let r = 0; r < h.roof; r++) {
          px(sc, h.x - 1 + r, hy - r - 1, h.w + 2 - r * 2, 1, warmSunset ? '#3b242a' : '#252030');
        }
        // Timber corner posts
        px(sc, h.x, hy, 1, h.h, '#3b2a1e');
        px(sc, h.x + h.w - 1, hy, 1, h.h, '#3b2a1e');
      }
    });

    // Foreground Framing Minecraft Oak Trees (inset for 16:10/16:9 safe zone!)
    const drawOak = (tx, baseY, tall) => {
      const trunkH = tall ? 40 : 34;
      const topY = baseY - trunkH;
      // Oak bark trunk
      px(sc, tx + 10, topY, 6, trunkH, '#3d281a');
      px(sc, tx + 11, topY, 2, trunkH, '#543825');
      px(sc, tx + 15, topY, 1, trunkH, '#261810');
      // Blocky lush leaf canopy
      const leafDark = warmSunset ? '#1b3d20' : '#112e21';
      const leafMid = warmSunset ? '#27592c' : '#194530';
      const leafLit = warmSunset ? '#39783b' : '#255e41';
      px(sc, tx, topY - 12, 26, 14, leafDark);
      px(sc, tx + 2, topY - 18, 22, 10, leafMid);
      px(sc, tx + 6, topY - 23, 14, 7, leafLit);
      // Leaf pixel highlights
      px(sc, tx + 3, topY - 10, 5, 4, leafMid);
      px(sc, tx + 17, topY - 11, 5, 4, leafMid);
      px(sc, tx + 8, topY - 20, 6, 3, leafLit);
    };
    drawOak(16, groundY, true);
    drawOak(276, groundY, true);

    // Grass, poppies, dandelions & textured dirt/stone cutaway
    const grassA = warmSunset ? '#2d612d' : '#1e4a2b';
    const grassB = warmSunset ? '#3e7d3a' : '#296338';
    for (let x = 0; x < LOGICAL_W; x += 2) {
      px(sc, x, groundY, 2, 3, (x / 2) % 2 === 0 ? grassA : grassB);
      if (sRand() > 0.62) px(sc, x, groundY - 2, 1, 2, grassB);
      if (sRand() > 0.92) {
        px(sc, x, groundY - 3, 2, 2, sRand() > 0.45 ? '#e03c3c' : '#f7d648');
        px(sc, x, groundY - 1, 1, 1, grassA);
      }
    }
    for (let y = groundY + 3; y < LOGICAL_H; y += 2) {
      for (let x = 0; x < LOGICAL_W; x += 2) {
        const r = sRand();
        const col =
          y > groundY + 13 && r > 0.68
            ? '#2d323e'
            : r > 0.68
              ? '#3f2b1e'
              : r > 0.34
                ? '#2e1f15'
                : '#21160f';
        px(sc, x, y, 2, 2, col);
      }
    }
  });

  // Animated warm village windows & watchtower beacon
  const winSpots = [
    [90, groundY - 10], [98, groundY - 10],
    [113, groundY - 8],
    [132, groundY - 12], [140, groundY - 12],
    [159, groundY - 22], [159, groundY - 14], [159, groundY - 7],
    [179, groundY - 10], [187, groundY - 10],
    [204, groundY - 9], [210, groundY - 9],
  ];
  winSpots.forEach(([wx, wy], idx) => {
    const fl = 0.84 + 0.16 * Math.sin(time * 3.0 + idx * 1.3);
    drawPixelHalo(ctx, wx + 1, wy + 1, 5, '255, 186, 72', 0.24 * fl);
    px(ctx, wx, wy, 3, 3, '#ffd25e');
    px(ctx, wx, wy, 1, 1, '#fff6c4');
  });

  // Gentle chimney smoke puffs rising from the central cottage
  for (let i = 0; i < 4; i++) {
    const cycle = (time * 0.28 + i * 0.25) % 1;
    const sy = Math.round(groundY - 23 - cycle * 24);
    const sx = Math.round(145 + Math.sin(time * 1.2 + i) * 3 + cycle * 6);
    const alpha = (1 - cycle) * 0.24;
    px(ctx, sx, sy, 3, 2, `rgba(220, 226, 238, ${alpha.toFixed(2)})`);
  }

  // Warm flickering torch posts along the village path + hanging tree lanterns
  [80, 150, 224].forEach((tx, idx) => {
    const f = 0.78 + 0.22 * Math.sin(time * 4.8 + idx * 1.7);
    drawPixelHalo(ctx, tx, groundY - 6, 8, '255, 174, 58', 0.26 * f);
    px(ctx, tx, groundY - 5, 1, 5, '#593b25');
    px(ctx, tx, groundY - 7, 1, 2, '#ffd452');
  });
  // Hanging Minecraft Lanterns under left & right foreground Oak Trees
  [
    { x: 37, y: groundY - 36 },
    { x: 280, y: groundY - 36 },
  ].forEach((l, idx) => {
    const f = 0.82 + 0.18 * Math.sin(time * 3.8 + idx * 2.1);
    px(ctx, l.x + 1, l.y - 5, 1, 5, '#3b4252');
    drawPixelHalo(ctx, l.x + 2, l.y + 3, 9, '255, 188, 72', 0.26 * f);
    px(ctx, l.x, l.y, 4, 6, '#262b36');
    px(ctx, l.x + 1, l.y + 1, 2, 4, '#ffcf54');
    px(ctx, l.x + 1, l.y + 2, 2, 2, '#fff7c7');
  });

  // Living drifting Fireflies across the meadow
  for (let i = 0; i < 18; i++) {
    const bx = 24 + ((i * 17 + 11) % 272);
    const by = 116 + ((i * 23) % 34);
    const fx = Math.round(bx + Math.sin(time * (0.7 + (i % 3) * 0.25) + i * 1.9) * 10);
    const fy = Math.round(by + Math.cos(time * (0.9 + (i % 4) * 0.2) + i * 1.3) * 5);
    const pulse = 0.35 + 0.65 * Math.max(0, Math.sin(time * 2.4 + i * 2.1));
    if (pulse > 0.45) {
      px(ctx, fx - 1, fy - 1, 3, 3, warmSunset ? `rgba(255, 224, 110, ${(pulse * 0.28).toFixed(2)})` : `rgba(110, 231, 183, ${(pulse * 0.28).toFixed(2)})`);
    }
    px(ctx, fx, fy, 1, 1, warmSunset ? `rgba(255, 245, 175, ${pulse.toFixed(2)})` : `rgba(220, 255, 235, ${pulse.toFixed(2)})`);
  }
}

// =========================================================================
// 2. TRUE UNDERWATER OCEAN MONUMENT BIOME (English / Biome 02)
// =========================================================================
function renderOceanMonument(ctx, time) {
  const rand = mulberry32(88421);
  const groundY = 152;

  // 1. Rich underwater ocean depth bands
  const bands = [
    [0, 22, '#137596'],
    [22, 28, '#0e5b7a'],
    [50, 32, '#0a4663'],
    [82, 34, '#07334c'],
    [116, 38, '#042236'],
  ];
  bands.forEach(([y, h, c]) => px(ctx, 0, y, LOGICAL_W, h, c));

  // Shimmering ocean water surface ripples at very top
  for (let x = 0; x < LOGICAL_W; x += 6) {
    const wave = Math.sin(x * 0.08 + time * 2.1);
    const col = wave > 0.45 ? '#6ee8fa' : wave > -0.2 ? '#2eb5d4' : '#1888ab';
    px(ctx, x, 0, 6, 3, col);
    if (wave > 0.2) px(ctx, x + 1, 3, 4, 2, 'rgba(130, 245, 255, 0.35)');
  }

  // 2. Swaying diagonal underwater sunbeams (God Rays) from the surface
  [30, 102, 186, 254].forEach((bx, idx) => {
    const sway = Math.round(Math.sin(time * 0.48 + idx * 1.4) * 5);
    const pulse = 0.78 + 0.22 * Math.sin(time * 0.9 + idx);
    const aOuter = (0.055 * pulse).toFixed(3);
    const aInner = (0.065 * pulse).toFixed(3);
    for (let y = 4; y < 140; y += 6) {
      const rx = bx + sway + Math.round(y * 0.22);
      px(ctx, rx, y, 20, 6, `rgba(115, 238, 255, ${aOuter})`);
      px(ctx, rx + 5, y, 10, 6, `rgba(185, 252, 255, ${aInner})`);
    }
  });

  // 3. Cached Prismarine Ocean Monument, Left Ruin Arch, Coral Reefs & Ocean Floor
  drawCachedLayer(ctx, 'ocean_monument_scene_v3', (oc) => {
    const oRand = mulberry32(88447);

    // Distant dark underwater ridges
    drawMountainRange(oc, oRand, 148, 12, 34, 18, '#06283b');

    // Left Prismarine Ruin Pillars & Arch (frames left flank cleanly!)
    const lx = 34;
    px(oc, lx, groundY - 34, 8, 34, '#1b585c');
    px(oc, lx, groundY - 34, 2, 34, '#2d7d7e');
    px(oc, lx + 26, groundY - 28, 8, 28, '#1b585c');
    px(oc, lx + 26, groundY - 28, 2, 28, '#2d7d7e');
    px(oc, lx - 2, groundY - 38, 38, 5, '#256f70');
    px(oc, lx, groundY - 38, 34, 2, '#399694');

    // Heroic Prismarine Ocean Monument (Right-mid ground)
    const mx = 178;
    // Base tier & colonnade
    px(oc, mx, groundY - 24, 92, 24, '#1b5759');
    px(oc, mx, groundY - 24, 92, 2, '#2f8280');
    // Colonnade cutouts
    for (let cx = mx + 6; cx < mx + 86; cx += 12) {
      if (cx > mx + 32 && cx < mx + 54) continue;
      px(oc, cx, groundY - 16, 6, 16, '#082633');
    }
    // Second stepped tier
    px(oc, mx + 10, groundY - 39, 72, 15, '#22696a');
    px(oc, mx + 10, groundY - 39, 72, 2, '#389490');
    // Third stepped tier
    px(oc, mx + 22, groundY - 52, 48, 13, '#2b7d7c');
    px(oc, mx + 22, groundY - 52, 48, 2, '#43aba4');
    // Crown shrine
    px(oc, mx + 34, groundY - 62, 24, 10, '#369490');
    px(oc, mx + 38, groundY - 66, 16, 4, '#47b5ad');
    // Grand dark entrance archway
    px(oc, mx + 39, groundY - 19, 14, 19, '#051a24');
    px(oc, mx + 41, groundY - 21, 10, 2, '#051a24');

    // Lush colorful Minecraft Coral Reef clusters
    [
      { x: 64, c1: '#e8488a', c2: '#ff8ec0', h: 10 },
      { x: 104, c1: '#e6b82e', c2: '#ffe875', h: 9 },
      { x: 138, c1: '#9c4ce8', c2: '#d599ff', h: 11 },
      { x: 162, c1: '#2e88e6', c2: '#75c2ff', h: 8 },
      { x: 268, c1: '#eb5746', c2: '#ff968a', h: 10 },
    ].forEach((c) => {
      px(oc, c.x, groundY - 6, 10, 6, c.c1);
      px(oc, c.x + 1, groundY - c.h, 2, c.h - 4, c.c2);
      px(oc, c.x + 4, groundY - c.h + 2, 2, c.h - 6, c.c1);
      px(oc, c.x + 7, groundY - c.h + 1, 2, c.h - 5, c.c2);
    });

    // Textured Sandy & Prismarine Ocean Floor
    for (let y = groundY; y < LOGICAL_H; y += 2) {
      for (let x = 0; x < LOGICAL_W; x += 2) {
        const r = oRand();
        const col =
          y < groundY + 6
            ? r > 0.48 ? '#bfa972' : '#9c8b5a'
            : r > 0.55 ? '#3d696d' : '#23464d';
        px(oc, x, y, 2, 2, col);
      }
    }
    // Glowing Magma Block hydrothermal vent on the ocean floor
    px(oc, 122, groundY, 8, 4, '#591c12');
    px(oc, 123, groundY + 1, 6, 2, '#f06a1a');
    px(oc, 125, groundY + 1, 2, 1, '#ffe066');
  });

  // 4. Glowing Sea Lantern Beacons with stepped pixel halos (Monument + Left Ruin)
  [
    [50, groundY - 36],
    [186, groundY - 18],
    [258, groundY - 18],
    [198, groundY - 33],
    [246, groundY - 33],
    [222, groundY - 46],
    [222, groundY - 58],
  ].forEach(([lx, ly], idx) => {
    const glow = 0.22 + 0.08 * Math.sin(time * 2.2 + idx * 1.1);
    drawPixelHalo(ctx, lx + 2, ly + 2, 8, '125, 255, 245', glow);
    px(ctx, lx, ly, 4, 4, '#8cfaf0');
    px(ctx, lx + 1, ly + 1, 2, 2, '#f0ffff');
  });

  // 5. Patrolling Pixel Minecraft Guardian (iconic Ocean Monument mob!)
  const gX = Math.round(98 + Math.sin(time * 0.32) * 24);
  const gY = Math.round(46 + Math.sin(time * 1.05) * 4);
  const gDir = Math.cos(time * 0.32) >= 0 ? 1 : -1;
  // Guardian spikes (orange)
  px(ctx, gX + 4, gY - 2, 2, 2, '#e88b3a');
  px(ctx, gX + 4, gY + 10, 2, 2, '#e88b3a');
  px(ctx, gX - 2, gY + 4, 2, 2, '#e88b3a');
  px(ctx, gX + 10, gY + 4, 2, 2, '#e88b3a');
  // Guardian boxy prismarine body
  px(ctx, gX, gY, 10, 10, '#3a8c84');
  px(ctx, gX + 1, gY + 1, 8, 8, '#4ea89e');
  // Swishing tail
  const tailSway = Math.round(Math.sin(time * 5.2) * 1.5);
  px(ctx, gDir > 0 ? gX - 6 : gX + 10, gY + 3 + tailSway, 6, 4, '#2d736e');
  px(ctx, gDir > 0 ? gX - 9 : gX + 15, gY + 2 + tailSway, 3, 6, '#e88b3a');
  // Iconic single glowing Guardian eye
  const eyeX = gDir > 0 ? gX + 5 : gX + 2;
  px(ctx, eyeX, gY + 3, 3, 3, '#f2f7f7');
  px(ctx, eyeX + 1, gY + 4, 1, 1, '#e83a2e');

  // 6. Swaying Underwater Kelp Forests framing both flanks (16:10 safe!)
  [18, 28, 42, 82, 274, 288, 300].forEach((kx, idx) => {
    const kh = 38 + (idx % 3) * 18;
    for (let y = 0; y < kh; y += 4) {
      const sway = Math.round(Math.sin(time * 1.2 + y * 0.09 + idx) * 1.6);
      px(ctx, kx + sway, groundY - y - 4, 3, 4, y % 8 === 0 ? '#329c4e' : '#1f7038');
    }
  });

  // 7. Tropical Fish swimming across the reef
  [
    { baseX: 60, y: 74, speed: 5.4, col: '#ff8c38', fin: '#ffffff' },
    { baseX: 215, y: 58, speed: -4.4, col: '#ffe04d', fin: '#48e8dc' },
    { baseX: 132, y: 98, speed: 3.8, col: '#ff66a3', fin: '#ffe8f0' },
    { baseX: 264, y: 112, speed: -5.0, col: '#4ac8ff', fin: '#ffe04d' },
    { baseX: 40, y: 118, speed: 4.1, col: '#ff5e4d', fin: '#fff2b8' },
  ].forEach((f) => {
    const fx = Math.floor((((f.baseX + time * f.speed) % LOGICAL_W) + LOGICAL_W) % LOGICAL_W);
    const dir = f.speed >= 0 ? 1 : -1;
    px(ctx, fx, f.y, 5, 3, f.col);
    px(ctx, dir > 0 ? fx - 2 : fx + 5, f.y, 2, 3, f.fin);
    px(ctx, dir > 0 ? fx + 3 : fx + 1, f.y + 1, 1, 1, '#061621');
  });

  // 8. Rising Underwater Bubble Columns + Magma Vent Bubble Stream
  for (let i = 0; i < 42; i++) {
    const isVent = i < 10;
    const bx = isVent
      ? 123 + (i % 5) + Math.round(Math.sin(time * 2.5 + i) * 2)
      : Math.floor(rand() * LOGICAL_W);
    const by = Math.floor(150 - ((rand() * 145 + time * (isVent ? 14 : 6 + rand() * 5)) % 148));
    const sz = i % 4 === 0 ? 2 : 1;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(200, 252, 255, 0.68)' : 'rgba(115, 232, 250, 0.44)';
    ctx.fillRect(bx, by, sz, sz);
  }
}

// =========================================================================
// 3. LIVING NETHER FORTRESS & CRIMSON FOREST BIOME (Russian / Biome 03)
// =========================================================================
function renderNetherWorld(ctx, time) {
  const rand = mulberry32(66613);
  const lavaY = 152;

  // 1. Deep crimson-burgundy Nether cavern fog gradient
  const fogBands = [
    [0, 24, '#14060a'],
    [24, 26, '#220810'],
    [50, 28, '#320b15'],
    [78, 28, '#45111a'],
    [106, 26, '#5c171c'],
    [132, 22, '#80241b'],
  ];
  fogBands.forEach(([y, h, c]) => px(ctx, 0, y, LOGICAL_W, h, c));

  // Warm pulsing lava-horizon mist glow
  const mistPulse = 0.14 + 0.05 * Math.sin(time * 1.5);
  px(ctx, 0, 134, LOGICAL_W, 18, `rgba(255, 118, 28, ${mistPulse.toFixed(2)})`);
  px(ctx, 0, 144, LOGICAL_W, 8, `rgba(255, 172, 48, ${(mistPulse + 0.07).toFixed(2)})`);

  // 2. Cached static cavern ceiling, basalt pillars & distant netherrack silhouettes
  drawCachedLayer(ctx, 'nether_cavern_bg_v2', (bg) => {
    const bRand = mulberry32(66629);
    // Distant cavern basalt pillars
    [
      { x: 56, w: 14 },
      { x: 148, w: 10 },
      { x: 246, w: 16 },
    ].forEach((p) => {
      px(bg, p.x, 8, p.w, lavaY - 8, '#1d070c');
      px(bg, p.x + 2, 8, 3, lavaY - 8, '#290b12');
      px(bg, p.x + p.w - 3, 8, 2, lavaY - 8, '#140408');
    });

    // Jagged Netherrack & Basalt cavern ceiling stalactites
    for (let x = 0; x < LOGICAL_W; x += 4) {
      const edgeBoost = x < 68 || x > 252 ? 12 : x < 104 || x > 216 ? 5 : 0;
      const drop = 8 + edgeBoost + Math.floor(bRand() * 14);
      px(bg, x, 0, 4, drop, '#2b0c12');
      for (let y = 0; y < drop; y += 2) {
        const r = bRand();
        const col = r > 0.72 ? '#4a161f' : r > 0.42 ? '#361016' : '#1f080d';
        px(bg, x, y, 2, 2, col);
        px(bg, x + 2, y, 2, 2, bRand() > 0.5 ? '#260b10' : '#3a1218');
      }
      if (bRand() > 0.56) {
        px(bg, x + 1, drop, 2, 4 + Math.floor(bRand() * 6), '#21090e');
      }
    }
  });

  // Organic hanging Glowstone stalactite clusters in the cavern ceiling
  [
    { x: 42, y: 18 },
    { x: 104, y: 11 },
    { x: 210, y: 12 },
    { x: 270, y: 19 },
  ].forEach((g, idx) => {
    const pulse = 0.14 + 0.05 * Math.sin(time * 2.1 + idx * 1.4);
    drawPixelHalo(ctx, g.x + 5, g.y + 4, 11, '255, 198, 72', pulse);
    // Irregular Minecraft glowstone cluster shape
    px(ctx, g.x, g.y, 10, 4, '#c77c1a');
    px(ctx, g.x + 2, g.y + 4, 6, 4, '#d98e22');
    px(ctx, g.x + 4, g.y + 8, 3, 2, '#b86e14');
    // Bright amber/cream inner pixels
    px(ctx, g.x + 1, g.y + 1, 8, 2, '#ffcf4d');
    px(ctx, g.x + 3, g.y + 3, 4, 4, '#ffd966');
    px(ctx, g.x + 2, g.y + 1, 2, 2, '#fff5bd');
    px(ctx, g.x + 5, g.y + 4, 2, 2, '#fff5bd');
  });

  // 3. Animated Lava Waterfalls cascading slowly & viscously from ceiling into the lava sea
  const lavaFallScroll = Math.floor(time * 4.5);
  [
    { x: 80, y0: 15, w: 5 },
    { x: 256, y0: 19, w: 6 },
  ].forEach((lf, idx) => {
    // Soft vertical molten glow column
    px(ctx, lf.x - 3, lf.y0, lf.w + 6, lavaY - lf.y0, 'rgba(255, 92, 18, 0.1)');
    // Continuous molten base stream
    px(ctx, lf.x, lf.y0, lf.w, lavaY - lf.y0, '#d63e0d');
    px(ctx, lf.x + 1, lf.y0, lf.w - 2, lavaY - lf.y0, '#f26a16');
    // Flowing molten ripples & vertical bright core streaks
    for (let y = lf.y0; y < lavaY; y += 4) {
      const p1 = (y - lavaFallScroll + idx * 13) & 15;
      const p2 = (y - Math.floor(lavaFallScroll * 1.25) + idx * 7) & 15;
      if (p1 < 7) {
        px(ctx, lf.x + 1, y, lf.w - 2, 3, '#ff9c24');
      }
      if (p2 < 4) {
        px(ctx, lf.x + 2, y, Math.max(1, lf.w - 4), 4, '#ffe478');
      }
      if (p1 >= 12) {
        px(ctx, lf.x, y, 1, 3, '#a82308');
        px(ctx, lf.x + lf.w - 1, y + 1, 1, 2, '#a82308');
      }
    }
    // Molten splash & steam sparks where waterfall hits lava sea
    const sp = Math.round(Math.sin(time * 1.8 + idx) * 2);
    drawPixelHalo(ctx, lf.x + Math.floor(lf.w / 2), lavaY, 9, '255, 148, 36', 0.24);
    px(ctx, lf.x - 3, lavaY - 2, lf.w + 6, 3, '#ff9d24');
    px(ctx, lf.x - 1, lavaY - 3, lf.w + 2, 2, '#ffe478');
    px(ctx, lf.x - 2 + sp, lavaY - 6, 2, 2, '#ffd966');
    px(ctx, lf.x + lf.w - sp, lavaY - 7, 1, 2, '#ff9d24');
  });

  // 4. Distant floating pixel Ghast silhouette (drifting + gentle blink/sigh)
  const gx = Math.round(198 + Math.sin(time * 0.22) * 22);
  const gy = Math.round(36 + Math.sin(time * 0.85) * 4);
  drawPixelHalo(ctx, gx + 6, gy + 6, 10, '235, 210, 220', 0.08);
  px(ctx, gx, gy, 12, 12, '#cfc3ca');
  px(ctx, gx + 1, gy + 1, 10, 9, '#ebe2e8');
  px(ctx, gx, gy + 10, 12, 2, '#a3929d');
  px(ctx, gx + 2, gy + 6, 1, 4, '#b5a3ae');
  px(ctx, gx + 9, gy + 6, 1, 4, '#b5a3ae');
  const ghastAwake = Math.sin(time * 0.55) > 0.82;
  px(ctx, gx + 2, gy + 4, 2, ghastAwake ? 2 : 1, ghastAwake ? '#d93829' : '#3a2c35');
  px(ctx, gx + 8, gy + 4, 2, ghastAwake ? 2 : 1, ghastAwake ? '#d93829' : '#3a2c35');
  if (ghastAwake) {
    px(ctx, gx + 5, gy + 7, 2, 3, '#b8251e');
  } else {
    px(ctx, gx + 5, gy + 8, 2, 1, '#4f3e48');
  }
  for (let i = 0; i < 5; i++) {
    const sway = Math.round(Math.sin(time * 2.6 + i * 1.1));
    const th = 5 + (i % 2) * 3;
    px(ctx, gx + 1 + i * 2 + sway, gy + 12, 1, th, '#b8a8b2');
  }

  // 5. Midground — Iconic Nether Fortress (cached brickwork + live Blaze braziers)
  drawCachedLayer(ctx, 'nether_fortress_v2', (fc) => {
    const brickDark = '#1b0a0f';
    const brickMain = '#2c121a';
    const brickMid = '#3d1924';
    const brickLit = '#522230';

    // Long Nether Brick Bridge spanning the lava sea
    const bridgeY = 128;
    px(fc, 44, bridgeY, 232, 8, brickMain);
    px(fc, 44, bridgeY, 232, 2, brickLit);
    px(fc, 44, bridgeY + 6, 232, 2, brickDark);
    for (let x = 46; x < 274; x += 6) {
      px(fc, x, bridgeY - 3, 4, 3, brickMid);
      px(fc, x, bridgeY - 3, 4, 1, brickLit);
    }
    // Bridge pillars & arched supports descending into the lava sea
    for (let x = 56; x <= 262; x += 34) {
      px(fc, x, bridgeY + 8, 8, lavaY - bridgeY - 6, brickMain);
      px(fc, x, bridgeY + 8, 2, lavaY - bridgeY - 6, brickLit);
      px(fc, x + 6, bridgeY + 8, 2, lavaY - bridgeY - 6, brickDark);
      px(fc, x - 4, bridgeY + 8, 4, 4, brickMid);
      px(fc, x + 8, bridgeY + 8, 4, 4, brickMid);
      px(fc, x - 2, bridgeY + 12, 2, 3, brickDark);
      px(fc, x + 8, bridgeY + 12, 2, 3, brickDark);
    }

    // Left Fortress Bastion Tower
    const lx = 52;
    const ly = 86;
    px(fc, lx, ly, 24, bridgeY - ly, brickMain);
    px(fc, lx, ly, 3, bridgeY - ly, brickLit);
    px(fc, lx + 21, ly, 3, bridgeY - ly, brickDark);
    px(fc, lx - 2, ly - 4, 28, 4, brickMid);
    for (let bx = lx - 2; bx < lx + 26; bx += 6) {
      px(fc, bx, ly - 8, 4, 4, brickLit);
    }
    px(fc, lx + 6, ly + 8, 4, 10, '#100408');
    px(fc, lx + 14, ly + 8, 4, 10, '#100408');
    px(fc, lx + 8, ly + 8, 1, 10, brickMid);
    px(fc, lx + 16, ly + 8, 1, 10, brickMid);

    // Subtle low mid-left guard turret (keeps center open for РУССКИЙ)
    px(fc, 106, 114, 16, 14, brickMain);
    px(fc, 104, 111, 20, 3, brickMid);
    px(fc, 111, 117, 6, 8, '#100408');

    // Right Main Nether Fortress Keep / Blaze Spawner Tower
    const rx = 216;
    const ry = 68;
    px(fc, rx, ry, 36, bridgeY - ry, brickMain);
    px(fc, rx, ry, 4, bridgeY - ry, brickLit);
    px(fc, rx + 32, ry, 4, bridgeY - ry, brickDark);
    for (let by = ry + 6; by < bridgeY; by += 6) {
      px(fc, rx + 2, by, 32, 1, brickDark);
    }
    px(fc, rx - 3, ry - 4, 42, 5, brickMid);
    for (let bx = rx - 3; bx < rx + 39; bx += 7) {
      px(fc, bx, ry - 9, 4, 5, brickLit);
    }
    px(fc, rx + 7, ry + 10, 6, 16, '#0e0407');
    px(fc, rx + 23, ry + 10, 6, 16, '#0e0407');
    px(fc, rx + 10, ry + 10, 1, 16, brickMid);
    px(fc, rx + 26, ry + 10, 1, 16, brickMid);
    px(fc, rx + 13, bridgeY - 18, 10, 18, '#0e0407');
    px(fc, rx + 15, bridgeY - 20, 6, 2, '#0e0407');
  });

  // Animated Blaze / Fire Braziers atop the Fortress Towers
  [
    { x: 64, y: 78 },
    { x: 234, y: 59 },
  ].forEach((b, idx) => {
    const fl = 0.78 + 0.22 * Math.sin(time * 7.2 + idx * 2.1);
    const lift = Math.round(Math.sin(time * 9 + idx) * 1.4);
    drawPixelHalo(ctx, b.x, b.y - 2, 11, '255, 138, 32', 0.24 * fl);
    px(ctx, b.x - 3, b.y - 2, 6, 4, '#eb4e10');
    px(ctx, b.x - 2, b.y - 4 + lift, 4, 5, '#ff9d24');
    px(ctx, b.x - 1, b.y - 5 + lift, 2, 3, '#fff29c');
  });

  // 6. Lower Plane — Slow, Viscous Living Molten Lava Sea
  px(ctx, 0, lavaY, LOGICAL_W, LOGICAL_H - lavaY, '#c9340c');
  // Bright molten rim glow along horizon
  px(ctx, 48, lavaY, 224, 2, '#ff8e1f');
  for (let y = lavaY + 2; y < LOGICAL_H; y += 4) {
    const rowShift = ((y - lavaY) >> 2) * 19;
    for (let x = 44; x < 276; x += 4) {
      // Multi-frequency cellular lava pockets moving slowly like thick Minecraft lava
      const h1 = Math.sin(x * 0.11 + rowShift + time * 0.32);
      const h2 = Math.cos(x * 0.07 - y * 0.18 - time * 0.24);
      const h3 = Math.sin((x + y) * 0.06 + time * 0.16);
      const v = h1 + h2 * 0.8 + h3 * 0.5;
      if (v > 1.2) {
        px(ctx, x, y, 4, 4, '#ffe066');
      } else if (v > 0.55) {
        px(ctx, x, y, 4, 4, '#ff981f');
      } else if (v > -0.15) {
        px(ctx, x, y, 4, 4, '#e85412');
      } else if (v < -1.1) {
        px(ctx, x, y, 4, 4, '#8f1d0a');
      }
    }
  }
  // Slowly rising & popping lava bubbles
  for (let i = 0; i < 6; i++) {
    const bx = 66 + i * 36 + Math.floor(Math.sin(i * 3.1) * 10);
    const cycle = (time * (0.22 + (i % 3) * 0.07) + i * 0.43) % 1;
    const by = lavaY + 4 + (i % 3) * 7;
    if (cycle < 0.65) {
      const r = cycle < 0.35 ? 2 : 4;
      px(ctx, bx, by, r, 2, '#ffae2b');
      px(ctx, bx + 1, by - 1, Math.max(1, r - 2), 1, '#fff3a1');
    } else {
      const pop = Math.floor((cycle - 0.65) * 26);
      px(ctx, bx - 1, by - pop, 2, 2, '#ffd966');
      px(ctx, bx + 3, by - Math.floor(pop * 0.7), 1, 1, '#ff851a');
    }
  }

  // 7. Foreground Flanks — Crimson Forest Trees (inset for 16:10/16:9 framing) & Soul Fire Contrast
  drawCachedLayer(ctx, 'nether_crimson_flanks_v2', (fg) => {
    // Left Netherrack + Crimson Nylium ledge
    px(fg, 0, 144, 58, 36, '#381017');
    px(fg, 48, 152, 14, 28, '#290b10');
    px(fg, 0, 141, 56, 4, '#8c1a30');
    px(fg, 0, 140, 52, 2, '#b82542');
    // Left Giant Crimson Fungus Tree (fully visible inside 16:10 safe zone!)
    px(fg, 26, 92, 8, 50, '#521a32');
    px(fg, 28, 92, 3, 50, '#78284a');
    px(fg, 32, 92, 2, 50, '#361020');
    // Crimson Wart Cap
    px(fg, 10, 74, 42, 18, '#82142b');
    px(fg, 14, 66, 34, 10, '#a31c38');
    px(fg, 20, 60, 22, 8, '#bf2646');
    px(fg, 12, 88, 38, 5, '#590d1d');
    // Embedded Shroomlights
    px(fg, 16, 86, 5, 5, '#eb9520');
    px(fg, 17, 87, 3, 3, '#ffe478');
    px(fg, 38, 84, 5, 5, '#eb9520');
    px(fg, 39, 85, 3, 3, '#ffe478');
    // Small crimson fungus mushroom on ground
    px(fg, 42, 136, 4, 4, '#bf2646');
    px(fg, 43, 139, 2, 2, '#d9d0c7');

    // Right Netherrack + Soul Soil + Crimson Nylium ledge
    px(fg, 262, 144, 58, 36, '#381017');
    px(fg, 256, 152, 14, 28, '#290b10');
    // Soul Soil patch on inner-right ledge for Soul Fire
    px(fg, 260, 141, 18, 5, '#3d2c24');
    px(fg, 262, 142, 14, 3, '#523c32');
    // Crimson Nylium on outer-right
    px(fg, 278, 141, 42, 4, '#8c1a30');
    px(fg, 280, 140, 40, 2, '#b82542');
    // Right Giant Crimson Fungus Tree (fully visible inside 16:10 safe zone!)
    px(fg, 286, 86, 8, 56, '#521a32');
    px(fg, 288, 86, 3, 56, '#78284a');
    px(fg, 292, 86, 2, 56, '#361020');
    // Crimson Wart Cap
    px(fg, 268, 68, 42, 18, '#82142b');
    px(fg, 272, 60, 34, 10, '#a31c38');
    px(fg, 278, 54, 22, 8, '#bf2646');
    px(fg, 270, 82, 38, 5, '#590d1d');
    // Embedded Shroomlights
    px(fg, 274, 80, 5, 5, '#eb9520');
    px(fg, 275, 81, 3, 3, '#ffe478');
    px(fg, 296, 78, 5, 5, '#eb9520');
    px(fg, 297, 79, 3, 3, '#ffe478');
  });

  // Swaying Crimson Weeping Vines hanging from both Crimson Trees
  [
    { x: 14, y: 92, len: 26 },
    { x: 46, y: 92, len: 22 },
    { x: 272, y: 86, len: 24 },
    { x: 304, y: 86, len: 28 },
  ].forEach((v, idx) => {
    for (let dy = 0; dy < v.len; dy += 4) {
      const sway = Math.round(Math.sin(time * 1.4 + dy * 0.12 + idx) * 1.1);
      px(ctx, v.x + sway, v.y + dy, 2, 4, dy % 8 === 0 ? '#bf2646' : '#85162d');
    }
  });

  // Soul Fire Campfire (Right Soul Soil) + Hanging Soul Lantern (Left Tree) — Cool Turquoise Contrast!
  const soulFlicker = 0.8 + 0.2 * Math.sin(time * 6.4);
  const sLift = Math.round(Math.sin(time * 8.5) * 1.2);
  const sfx = 268;
  const sfy = 136;
  drawPixelHalo(ctx, sfx + 1, sfy - 1, 13, '45, 235, 225', 0.22 * soulFlicker);
  px(ctx, sfx - 3, sfy + 2, 8, 3, '#2b1e18');
  px(ctx, sfx - 2, sfy - 2, 6, 5, '#0fb8ad');
  px(ctx, sfx - 1, sfy - 5 + sLift, 4, 6, '#3ff5e8');
  px(ctx, sfx, sfy - 6 + sLift, 2, 3, '#d4fffb');

  // Left Hanging Soul Lantern under Crimson Tree cap
  const slx = 40;
  const sly = 98;
  px(ctx, slx + 1, 91, 1, 7, '#485260');
  drawPixelHalo(ctx, slx + 2, sly + 3, 9, '45, 235, 225', 0.22 * soulFlicker);
  px(ctx, slx, sly, 4, 6, '#2b323d');
  px(ctx, slx + 1, sly + 1, 2, 4, '#42f5e9');
  px(ctx, slx + 1, sly + 2, 2, 2, '#d9fffc');

  // 8. Rising Embers, Ash & Crimson Forest Spores
  for (let i = 0; i < 40; i++) {
    const baseX = rand() * LOGICAL_W;
    const speed = 7 + rand() * 9;
    const drift = Math.sin(time * (0.9 + (i % 4) * 0.25) + i * 1.7) * 5;
    const pxX = Math.floor((((baseX + drift) % LOGICAL_W) + LOGICAL_W) % LOGICAL_W);
    const pxY = Math.floor(156 - ((rand() * 150 + time * speed) % 154));
    const sz = i % 5 === 0 ? 2 : 1;
    if (i % 3 === 0) {
      ctx.fillStyle = 'rgba(255, 178, 56, 0.78)';
    } else if (i % 3 === 1) {
      ctx.fillStyle = 'rgba(232, 62, 104, 0.58)';
    } else {
      ctx.fillStyle = 'rgba(255, 108, 38, 0.62)';
    }
    ctx.fillRect(pxX, pxY, sz, sz);
  }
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
      } else if (theme === 'de') {
        // BİYOM 01: OVERWORLD GOLDEN TWILIGHT VILLAGE
        renderOverworldWorld(bCtx, t, true);
        const scale = Math.max(w / LOGICAL_W, h / LOGICAL_H);
        const dw = Math.ceil(LOGICAL_W * scale);
        const dh = Math.ceil(LOGICAL_H * scale);
        ctx.drawImage(buf, Math.round((w - dw) * 0.5), Math.round((h - dh) * 0.5), dw, dh);
      } else {
        // BİYOM 03: LIVING NETHER FORTRESS & CRIMSON FOREST
        renderNetherWorld(bCtx, t);
        const scale = Math.max(w / LOGICAL_W, h / LOGICAL_H);
        const dw = Math.ceil(LOGICAL_W * scale);
        const dh = Math.ceil(LOGICAL_H * scale);
        ctx.drawImage(buf, Math.round((w - dw) * 0.5), Math.round((h - dh) * 0.5), dw, dh);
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
