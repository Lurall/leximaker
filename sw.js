// Offline-First Service Worker for LEXIMAKER Minecraft Edition (GitHub Pages PWA)
const CACHE_NAME = 'leximaker-mc-v30-shell';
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
  './assets/minecraft/optifine/cit/creeper/rocket1.png',
  './assets/minecraft/optifine/cit/items/18fl/bow.png',
  './assets/minecraft/optifine/cit/items/18fl/bow_pulling_0.png',
  './assets/minecraft/optifine/cit/items/18fl/bow_pulling_1.png',
  './assets/minecraft/optifine/cit/items/18fl/bow_pulling_2.png',
  './assets/minecraft/optifine/cit/items/43efficiency/ef.png',
  './assets/minecraft/optifine/cit/items/mg/mg.png',
  './assets/minecraft/textures/break/oak_sign.png',
  './assets/minecraft/textures/break/chest.png',
  './assets/minecraft/textures/gui/book.png',
  './assets/minecraft/textures/gui/options_background.png',
  './assets/minecraft/textures/gui/sprites/widget/button.png',
  './assets/minecraft/textures/gui/sprites/widget/button_highlighted.png',
  './assets/minecraft/textures/gui/sprites/toast/advancement.png',
  './assets/minecraft/textures/gui/sprites/hud/hotbar_selection.png',
  './assets/minecraft/textures/gui/sprites/hud/experience_bar_background.png',
  './assets/minecraft/textures/gui/sprites/hud/experience_bar_progress.png',
  './assets/minecraft/textures/gui/sprites/hud/heart/full.png',
  './assets/minecraft/textures/gui/sprites/hud/heart/container.png',
  './assets/minecraft/textures/gui/sprites/hud/heart/absorbing_full.png',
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
  './assets/minecraft/textures/block/respawn_anchor_bottom_4.png',
  './assets/minecraft/textures/item/wooden_sword.png',
  './assets/minecraft/textures/item/stone_sword.png',
  './assets/minecraft/textures/item/iron_sword.png',
  './assets/minecraft/textures/item/iron_pickaxe.png',
  './assets/minecraft/textures/item/golden_sword.png',
  './assets/minecraft/textures/item/diamond_sword.png',
  './assets/minecraft/textures/item/diamond_axe.png',
  './assets/minecraft/textures/item/netherite_sword.png',
  './assets/minecraft/textures/item/compass_00.png',
  './assets/minecraft/textures/item/experience_bottle.png',
  './assets/minecraft/textures/item/netherite_ingot.png',
  './assets/minecraft/textures/item/trident.png',
  './assets/minecraft/textures/item/spectral_arrow.png',
  './assets/minecraft/textures/item/debug_stick.png',
  './assets/minecraft/textures/item/lantern_e.png',
  './assets/minecraft/textures/item/glow_item_frame.png',
  './assets/minecraft/textures/item/golden_carrot.png',
  './assets/minecraft/textures/item/beetroot_soup.png',
  './assets/minecraft/textures/item/ender_dragon_spawn_egg.png',
  './assets/minecraft/textures/item/zombie_spawn_egg.png',
  './assets/minecraft/textures/item/creeper_spawn_egg.png',
  './assets/minecraft/textures/item/skeleton_spawn_egg.png',
  './assets/minecraft/textures/item/spider_spawn_egg.png',
  './assets/minecraft/textures/item/enderman_spawn_egg.png',
  './assets/minecraft/textures/item/blaze_spawn_egg.png',
  './assets/minecraft/textures/item/pillager_spawn_egg.png',
  './assets/minecraft/textures/item/villager_spawn_egg.png',
  './assets/minecraft/textures/item/wither_spawn_egg.png',
  './assets/minecraft/sounds/ambient/weather/rain1.ogg',
  './assets/minecraft/sounds/random/click.ogg',
  './assets/minecraft/sounds/block/open.ogg',
  './assets/minecraft/sounds/block/close.ogg',
  './assets/minecraft/sounds/tile/piston/out.ogg',
  './assets/minecraft/sounds/mob/endermen/portal.ogg',
  './assets/minecraft/sounds/mob/endermen/hit1.ogg',
  './assets/minecraft/sounds/mob/endermen/death.ogg',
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
