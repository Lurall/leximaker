// Offline-First Service Worker for LEXIMAKER Minecraft Edition (GitHub Pages PWA)
const CACHE_NAME = 'leximaker-mc-v23-shell';
const SHELL_ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './fonts/Minecraft.ttf',
  './js/advancements.js',
  './js/app.js',
  './js/arena-fx.js',
  './js/audio.js',
  './js/book-engine.js',
  './js/games.js',
  './js/grammar.js',
  './js/mc-sprites.js',
  './js/shaders.js',
  './js/srs.js',
  './data/de.js',
  './data/de-extra.js',
  './data/en.js',
  './data/en-extra.js',
  './data/ru.js',
  './data/ru-extra.js',
  './manifest.json',
  './assets/minecraft/textures/gui/options_background.png',
  './assets/minecraft/textures/gui/sprites/widget/button.png',
  './assets/minecraft/textures/gui/sprites/widget/button_highlighted.png',
  './assets/minecraft/textures/gui/sprites/toast/advancement.png',
  './assets/minecraft/textures/gui/sprites/hud/hotbar_selection.png',
  './assets/minecraft/textures/gui/sprites/hud/experience_bar_background.png',
  './assets/minecraft/textures/gui/sprites/hud/experience_bar_progress.png',
  './assets/minecraft/textures/gui/sprites/hud/heart/full.png',
  './assets/minecraft/textures/gui/sprites/hud/heart/container.png',
  './assets/minecraft/textures/gui/sprites/boss_bar/pink_background.png',
  './assets/minecraft/textures/gui/sprites/boss_bar/pink_progress.png',
  './assets/minecraft/textures/gui/sprites/boss_bar/red_background.png',
  './assets/minecraft/textures/gui/sprites/boss_bar/red_progress.png',
  './assets/minecraft/textures/gui/sprites/advancements/task_frame_obtained.png',
  './assets/minecraft/textures/gui/sprites/advancements/task_frame_unobtained.png',
  './assets/minecraft/textures/gui/sprites/advancements/goal_frame_obtained.png',
  './assets/minecraft/textures/gui/sprites/advancements/challenge_frame_obtained.png',
  './assets/minecraft/textures/gui/advancements/backgrounds/stone.png',
  './assets/minecraft/textures/gui/advancements/backgrounds/nether.png',
  './assets/minecraft/textures/gui/advancements/backgrounds/end.png',
  './assets/minecraft/textures/block/dark_oak_planks.png',
  './assets/minecraft/textures/block/barrel_top.png',
  './assets/minecraft/textures/block/cartography_table_top.png',
  './assets/minecraft/textures/item/wooden_sword.png',
  './assets/minecraft/textures/item/stone_sword.png',
  './assets/minecraft/textures/item/iron_sword.png',
  './assets/minecraft/textures/item/golden_sword.png',
  './assets/minecraft/textures/item/diamond_sword.png',
  './assets/minecraft/textures/item/netherite_sword.png',
  './assets/minecraft/textures/item/compass_00.png',
  './assets/minecraft/textures/item/experience_bottle.png',
  './assets/minecraft/textures/item/netherite_ingot.png',
  './assets/minecraft/textures/item/trident.png',
  './assets/minecraft/textures/item/spectral_arrow.png',
  './assets/minecraft/sounds/ambient/weather/rain1.ogg',
  './assets/minecraft/sounds/random/click.ogg',
  './assets/minecraft/sounds/block/open.ogg',
  './assets/minecraft/sounds/block/close.ogg',
  './assets/minecraft/sounds/tile/piston/out.ogg',
  './assets/minecraft/sounds/mob/endermen/portal.ogg',
  './assets/minecraft/sounds/mob/villager/idle1.ogg',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(SHELL_ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || e.request.headers.has('range')) return;
  // Let external avatar APIs pass through cleanly without bloating SW cache
  if (!e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(
    caches.match(e.request).then((cached) => {
      if (cached) return cached;
      return fetch(e.request).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, clone));
        }
        return res;
      });
    })
  );
});
