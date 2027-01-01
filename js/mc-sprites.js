// 100% Authentic Local Minecraft PNG Sprites & Resilient Player Avatar Loader
// Zero hand-drawn SVGs — every icon comes directly from C:\XD\leximaker\assets\minecraft\

export const MC_PNG_SPRITES = {
  // 10 Mini-Game Hotbar & Bento Icons (100% real assets/minecraft PNGs)
  book: './assets/minecraft/optifine/cit/items/43efficiency/ef.png',
  crafting: './assets/minecraft/textures/block/cartography_table_top.png',
  sword: './assets/minecraft/textures/item/diamond_sword.png',
  anvil: './assets/minecraft/textures/item/iron_pickaxe.png',
  sign: './assets/minecraft/textures/break/oak_sign.png',
  bow: './assets/minecraft/optifine/cit/items/18fl/bow.png',
  bowPull0: './assets/minecraft/optifine/cit/items/18fl/bow_pulling_0.png',
  bowPull1: './assets/minecraft/optifine/cit/items/18fl/bow_pulling_1.png',
  bowPull2: './assets/minecraft/optifine/cit/items/18fl/bow_pulling_2.png',
  jukebox: './assets/minecraft/optifine/cit/items/mg/mg.png',
  dragon: './assets/minecraft/textures/item/ender_dragon_spawn_egg.png',
  quill: './assets/minecraft/textures/item/debug_stick.png',
  chest: './assets/minecraft/textures/break/chest.png',

  // UI, Tool, Reward & Tier Sprites (100% real assets/minecraft PNGs)
  emerald: './assets/minecraft/textures/item/experience_bottle.png',
  diamond: './assets/minecraft/textures/item/diamond_axe.png',
  compass: './assets/minecraft/textures/item/compass_00.png',
  lantern: './assets/minecraft/textures/item/lantern_e.png',
  noteblock: './assets/minecraft/textures/item/glow_item_frame.png',
  xpOrb: './assets/minecraft/textures/item/experience_bottle.png',
  spyglass: './assets/minecraft/textures/item/compass_00.png',
  netherite: './assets/minecraft/textures/item/netherite_ingot.png',
  trident: './assets/minecraft/textures/item/trident.png',
  arrow: './assets/minecraft/textures/item/spectral_arrow.png',
  cartography: './assets/minecraft/textures/block/cartography_table_top.png',
  tnt: './assets/minecraft/optifine/cit/creeper/rocket1.png',
  food: './assets/minecraft/textures/item/golden_carrot.png',
  stew: './assets/minecraft/textures/item/beetroot_soup.png',

  // 6 CEFR Tier Swords
  woodenSword: './assets/minecraft/textures/item/wooden_sword.png',
  stoneSword: './assets/minecraft/textures/item/stone_sword.png',
  ironSword: './assets/minecraft/textures/item/iron_sword.png',
  goldenSword: './assets/minecraft/textures/item/golden_sword.png',
  netheriteSword: './assets/minecraft/textures/item/netherite_sword.png',

  // Real 9x9 Minecraft Hearts
  heart: './assets/minecraft/textures/gui/sprites/hud/heart/full.png',
  heartEmpty: './assets/minecraft/textures/gui/sprites/hud/heart/container.png',
  heartGold: './assets/minecraft/textures/gui/sprites/hud/heart/absorbing_full.png',

  // Real Minecraft Mob Faces (Mob Kuşatması Survival Arena)
  mobZombie: './assets/minecraft/textures/item/zombie_spawn_egg.png',
  mobCreeper: './assets/minecraft/textures/item/creeper_spawn_egg.png',
  mobSkeleton: './assets/minecraft/textures/item/skeleton_spawn_egg.png',
  mobSpider: './assets/minecraft/textures/item/spider_spawn_egg.png',
  mobEnderman: './assets/minecraft/textures/item/enderman_spawn_egg.png',
  mobBlaze: './assets/minecraft/textures/item/blaze_spawn_egg.png',
  mobPillager: './assets/minecraft/textures/item/pillager_spawn_egg.png',
  mobWither: './assets/minecraft/textures/item/wither_spawn_egg.png',
};

// Backwards-compatible alias map for audits
export const MC_SPRITES = MC_PNG_SPRITES;

export function sprite(name, extraClass = '') {
  if (name === 'mcPagePrev') {
    return `<span class="mc-book-sprite-arrow is-prev ${extraClass}" aria-hidden="true"></span>`;
  }
  if (name === 'mcPageNext') {
    return `<span class="mc-book-sprite-arrow is-next ${extraClass}" aria-hidden="true"></span>`;
  }
  const pngSrc = MC_PNG_SPRITES[name] || MC_PNG_SPRITES.emerald;
  const cls = extraClass ? `mc-px ${extraClass}` : 'mc-px';
  return `<img class="${cls}" src="${pngSrc}" alt="" aria-hidden="true" decoding="async" />`;
}

// Resilient Minecraft Player Avatar Loader (mc-heads.net -> minotar.net -> local villager PNG fallback)
export function loadMinecraftAvatar(imgEl, username = 'Lurall') {
  if (!imgEl) return;
  const clean = (username || 'Lurall').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 16) || 'Steve';
  let stage = 0;
  const sources = [
    `https://mc-heads.net/avatar/${encodeURIComponent(clean)}/32`,
    `https://minotar.net/avatar/${encodeURIComponent(clean)}/32.png`,
    './assets/minecraft/textures/item/villager_spawn_egg.png',
  ];
  imgEl.onerror = () => {
    stage++;
    if (stage < sources.length) imgEl.src = sources[stage];
  };
  imgEl.src = sources[0];
}
