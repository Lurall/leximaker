// LEXIMAKER — Minecraft Edition Orchestrator
import { DE_DATA } from '../data/de.js';
import { EN_DATA } from '../data/en.js';
import { RU_DATA } from '../data/ru.js';
import { DE_EXTRA } from '../data/de-extra.js';
import { EN_EXTRA } from '../data/en-extra.js';
import { RU_EXTRA } from '../data/ru-extra.js';
import { sfx } from './audio.js';
import { initVoxelChamber, initPanelCanvases, FXBurst, setBackgroundPaused } from './shaders.js';
import { ArenaReactiveField, WordGlobe3D } from './arena-fx.js';
import { GameController } from './games.js';
import { sprite, loadMinecraftAvatar } from './mc-sprites.js';
import {
  normalizeState,
  reviewSM2,
  getDueWords,
  getWordStatus,
  evaluateQuests,
  formatWordHTML,
  createDefaultState,
  recordDailyXp,
  getLast7DaysHeatmap,
} from './srs.js';
import { GRAMMAR_GUIDES } from './grammar.js';
import { ADVANCEMENTS, evaluateAdvancements } from './advancements.js';

const LANGS = { de: DE_DATA, en: EN_DATA, ru: RU_DATA };
const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

// Merge +180 extra words (30 per CEFR tier -> 540 total unique words across DE/EN/RU)
for (const [langObj, extraObj] of [[DE_DATA, DE_EXTRA], [EN_DATA, EN_EXTRA], [RU_DATA, RU_EXTRA]]) {
  for (const lv of LEVELS) {
    const existing = new Set((langObj.levels[lv] || []).map((w) => w.id));
    for (const w of extraObj[lv] || []) {
      if (!existing.has(w.id)) langObj.levels[lv].push(w);
    }
  }
}

const LEVEL_META = {
  A1: { title: 'A1 · TAHTA KATMANI', desc: 'İlk kazma ve temel çekirdek kelimeler. Günlük hayatta en sık kullanılan yapı taşları.' },
  A2: { title: 'A2 · TAŞ KATMANI', desc: 'Seyahat, günlük rutinler ve akıcı sohbete geçişin sağlam taş bloğu.' },
  B1: { title: 'B1 · DEMİR KATMANI', desc: 'Fikir ifade etme, iş hayatı, bağlaçlar ve duygusal derinlik.' },
  B2: { title: 'B2 · ALTIN KATMANI', desc: 'Soyut kavramlar, tartışma dili ve profesyonel ifade gücü.' },
  C1: { title: 'C1 · ELMAS KATMANI', desc: 'Akademik, nüanslı ve ana dil seviyesine yaklaşan nadir elmas kelimeler.' },
  C2: { title: 'C2 · NETHERITE KATMANI', desc: 'Edebi, felsefi ve en yüksek kültür düzeyinde sarsılmaz ustalık.' },
};

// Minecraft Ore & Boss Progression Ladder
const RANKS = [
  { name: 'TAHTA', xp: 0, color: '#b8834b' },
  { name: 'TAŞ', xp: 150, color: '#9ca3af' },
  { name: 'DEMİR', xp: 350, color: '#e2e8f0' },
  { name: 'ALTIN', xp: 650, color: '#facc15' },
  { name: 'KIZILTAŞ', xp: 1100, color: '#f43f5e' },
  { name: 'ELMAS', xp: 1700, color: '#4aedd9' },
  { name: 'ZÜMRÜT', xp: 2500, color: '#34d399' },
  { name: 'NETHERITE', xp: 3600, color: '#c084fc' },
  { name: 'EJDERHA', xp: 5000, color: '#fef08a' },
];

const MODE_CARDS = [
  { mode: 'book', icon: 'book', tag: 'MOD 01 · KÜRSÜ & SM-2', title: 'BÜYÜLÜ KİTAP', desc: 'Gerçek 3D sayfa çevirme fiziği, sürükle-kıvır, 5 yapraklı karıştırma ve SM-2 aralıklı tekrar.' },
  { mode: 'match', icon: 'crafting', tag: 'MOD 02 · ENVANTER', title: 'ÇALIŞMA MASASI', desc: 'Türkçe ve hedef dil bloklarını süreli envanter matrisinde eşleştir, büyü bağıyla birleştir.' },
  { mode: 'blitz', icon: 'sword', tag: 'MOD 03 · BOSSBAR PVP', title: 'ARENA DÜELLOSU', desc: '7.5 sn geri sayım barına karşı 1–4 hotbar slotlarıyla refleks testi. Çift yönlü DİL / TR.' },
  { mode: 'cipher', icon: 'anvil', tag: 'MOD 04 · ÖRS TEZGAHI', title: 'ÖRS ŞİFRESİ', desc: 'Taş harf bloklarını dizip kelimeyi örste döv; Kiril ve Almanca umlaut klavyesi gerekmez.' },
  { mode: 'sentence', icon: 'sign', tag: 'MOD 05 · MEŞE TABELA', title: 'TABELA MİMARI', desc: 'Asılı meşe tabeladaki boşluğu gerçek cümle bağlamında doldur, tam cümleyi sesli dinle.' },
  { mode: 'rain', icon: 'bow', tag: 'MOD 06 · SURVIVAL ARENA', title: 'MOB KUŞATMASI', desc: 'Etrafından yaklaşan Zombi, Creeper, İskelet ve Enderman’leri büyülü yayla vur; Trident, TNT ve Yemek ganimeti topla.' },
  { mode: 'listen', icon: 'jukebox', tag: 'MOD 07 · KULAK EĞİTİMİ', title: 'MÜZİK KUTUSU', desc: 'Yazı yok — müzik kutusundan çıkan notalar eşliğinde Neural ana dil telaffuzunu yakala.' },
  { mode: 'boss', icon: 'dragon', tag: 'MOD 08 · CEFR SINAVI', title: 'EJDERHA SINAVI', desc: '12 soruluk karma sınavda Ender Ejderhası’nın canını %80+ isabetle erit, CEFR mührünü kap.' },
  { mode: 'type', icon: 'quill', tag: 'MOD 09 · AKTİF HATIRLAMA', title: 'TÜY & MÜREKKEP', desc: 'Kelimeyi ezberden konsola yaz; 1 harf yazım toleransı ve sanal Kiril/Umlaut tuşları dahil.' },
  { mode: 'memory', icon: 'chest', tag: 'MOD 10 · 3D KART OYUNU', title: 'SANDIK HAFIZASI', desc: '12 kapalı 3D sandığı açarak Türkçe ve hedef dil çiftlerini en az hamlede bul, 3 YILDIZ al.' },
];

const STORAGE_KEY = 'leximaker_state_v1';
const NICK_KEY = 'leximaker_mc_nick';

const state = loadState();
let mcNick = localStorage.getItem(NICK_KEY) || 'Lurall';
let currentLang = 'de';
let currentLevel = 'A1';
let currentMode = 'book';
let currentDirection = 'target-to-tr';
let deckFilter = 'level';
let sessionStreak = 0;
let sessionXp = 0;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return normalizeState(JSON.parse(raw));
  } catch (_) {}
  return createDefaultState();
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

function getRankInfo(xp) {
  let current = RANKS[0];
  let next = RANKS[1];
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].xp) {
      current = RANKS[i];
      next = RANKS[i + 1] || null;
    }
  }
  return { current, next };
}

function runPreloader() {
  const pre = document.getElementById('preloader');
  const bar = document.getElementById('preloader-bar');
  const pct = document.getElementById('preloader-pct');
  let val = 0;
  const step = () => {
    val = Math.min(100, val + Math.floor(18 + Math.random() * 20));
    if (bar) bar.style.width = `${val}%`;
    if (pct) pct.textContent = `${String(val).padStart(2, '0')}%`;
    if (val < 100) setTimeout(step, 45);
    else {
      setTimeout(() => {
        pre?.classList.add('is-done');
        document.body.classList.add('is-ready');
      }, 180);
    }
  };
  step();
}

function initMagneticCursor() {
  const cursor = document.getElementById('magnetic-cursor');
  const pillText = document.getElementById('cursor-pill-text');
  if (!cursor || window.matchMedia('(pointer: coarse)').matches) return;

  let mx = -100;
  let my = -100;
  let cx = mx;
  let cy = my;
  let raf = 0;

  const tick = () => {
    const dx = mx - cx;
    const dy = my - cy;
    cx += dx * 0.24;
    cy += dy * 0.24;
    cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    if (Math.abs(dx) > 0.25 || Math.abs(dy) > 0.25) raf = requestAnimationFrame(tick);
    else raf = 0;
  };

  window.addEventListener(
    'pointermove',
    (e) => {
      mx = e.clientX;
      my = e.clientY;
      const target = e.target.closest('[data-cursor]');
      if (target) {
        cursor.classList.add('is-pill');
        pillText.textContent = target.dataset.cursor;
      } else {
        cursor.classList.remove('is-pill');
      }
      if (!raf) raf = requestAnimationFrame(tick);
    },
    { passive: true }
  );
}

function initFPSMeter() {
  const el = document.getElementById('fps-meter');
  if (!el) return;
  let frames = 0;
  let last = 0;
  const step = (now) => {
    if (!last) last = now;
    frames++;
    if (now - last >= 600) {
      if (frames >= 5) {
        const fps = Math.round((frames * 1000) / (now - last));
        el.textContent = `${fps} FPS`;
        el.style.color = fps >= 55 ? '#34d399' : fps >= 35 ? '#f59e0b' : '#ef4444';
      }
      frames = 0;
      last = now;
    }
    requestAnimationFrame(step);
  };
  setTimeout(() => requestAnimationFrame(step), 900);
}

function playMaskTransition(label, onMidpoint) {
  const mask = document.getElementById('mask-transition');
  const labelEl = document.getElementById('mask-label');
  if (!mask) {
    onMidpoint?.();
    return;
  }
  sfx.whoosh();
  if (labelEl) labelEl.textContent = label;
  mask.classList.remove('is-leaving');
  mask.classList.add('is-entering');
  setTimeout(() => {
    onMidpoint?.();
    mask.classList.remove('is-entering');
    mask.classList.add('is-leaving');
    setTimeout(() => mask.classList.remove('is-leaving'), 420);
  }, 320);
}

function renderModeBentoGrid() {
  const grid = document.getElementById('modes-bento-grid');
  if (!grid) return;
  grid.innerHTML = MODE_CARDS.map(
    (m) => `
    <article class="bento-card" data-launch-mode="${m.mode}" data-cursor="BAŞLAT">
      <div class="bento-sprite-pedestal">
        <div class="pedestal-frame">${sprite(m.icon, 'px-xl')}</div>
      </div>
      <div class="bento-info">
        <span class="mc-tag">${m.tag}</span>
        <h4>${m.title}</h4>
        <p>${m.desc}</p>
      </div>
    </article>
  `
  ).join('');

  grid.addEventListener('click', (e) => {
    const card = e.target.closest('[data-launch-mode]');
    if (!card) return;
    openArena(currentLang, currentLevel, card.dataset.launchMode);
  });
}

function renderHotbarSlots() {
  const dock = document.getElementById('arena-mode-tabs');
  if (!dock) return;
  dock.innerHTML = MODE_CARDS.map(
    (m, i) => `
    <button class="hotbar-slot mode-tab ${m.mode === currentMode ? 'active' : ''}" data-mode="${m.mode}" title="${m.title}">
      <span class="hb-key">${i === 9 ? '0' : i + 1}</span>
      ${sprite(m.icon, 'px-md')}
      <span class="hb-label">${m.title.split(' ')[0]}</span>
    </button>
  `
  ).join('');
}

let advTimer = 0;
function showAdvancementToast(adv) {
  const el = document.getElementById('mc-adv-toast');
  if (!el || !adv) return;
  document.getElementById('adv-toast-icon').innerHTML = sprite(adv.icon, 'px-md');
  document.getElementById('adv-toast-kicker').textContent =
    adv.tier === 'challenge' ? 'MEYDAN OKUMA TAMAMLANDI!' : adv.tier === 'goal' ? 'HEDEF TAMAMLANDI!' : 'BAŞARIM KAZANILDI!';
  document.getElementById('adv-toast-title').textContent = adv.title;
  el.className = `mc-adv-toast tier-${adv.tier} show`;
  sfx.fanfare();
  clearTimeout(advTimer);
  advTimer = setTimeout(() => el.classList.remove('show'), 3600);
}

// 3D Vertical Enchanting Tier Drum (starts at B1 so top & bottom arcs are balanced!)
let drumLang = 'de';
let drumIndex = 2;

function initDrumSelector() {
  const stage = document.getElementById('drum-stage');
  const viewport = document.getElementById('drum-viewport');
  const heading = document.getElementById('drum-active-heading');
  const desc = document.getElementById('drum-active-desc');

  const items = LEVELS.map((lvl) => ({
    level: lvl,
    label: LEVEL_META[lvl].title,
    tag: `${lvl} CEFR`,
  }));

  const updateDrumTransforms = () => {
    const nodes = stage.querySelectorAll('.drum-item');
    nodes.forEach((node, i) => {
      const offset = i - drumIndex;
      const abs = Math.abs(offset);
      const angle = offset * -24;
      const y = offset * 66;
      const z = -abs * 52;
      const opacity = Math.max(0.14, 1 - abs * 0.28);
      const scale = Math.max(0.76, 1 - abs * 0.08);
      node.style.transform = `translate3d(0, ${y}px, ${z}px) rotateX(${angle}deg) scale(${scale})`;
      node.style.opacity = opacity.toFixed(2);
      node.classList.toggle('is-active', offset === 0);
    });
    const activeLvl = LEVELS[drumIndex];
    if (heading) heading.textContent = LEVEL_META[activeLvl].title;
    if (desc) desc.textContent = LEVEL_META[activeLvl].desc;
    document.querySelectorAll('.wmap-node').forEach((n, idx) => n.classList.toggle('is-current', idx === drumIndex));
  };

  const renderDrum = () => {
    const langObj = LANGS[drumLang];
    stage.innerHTML = items
      .map((it, i) => {
        const words = langObj.levels[it.level] || [];
        const learnedCount = words.filter((w) => state.learned.includes(w.id)).length;
        return `
          <button class="drum-item" data-didx="${i}">
            <span class="drum-tag">${it.tag} · ${learnedCount}/${words.length}</span>
            <span class="drum-name">${it.label}</span>
          </button>
        `;
      })
      .join('');
    updateDrumTransforms();
    renderWorldMapPath();
  };

  const renderWorldMapPath = () => {
    const strip = document.getElementById('world-map-strip');
    const tag = document.getElementById('world-map-lang-tag');
    if (!strip) return;
    const langObj = LANGS[drumLang];
    const tiers = { A1: 'TAHTA', A2: 'TAŞ', B1: 'DEMİR', B2: 'ALTIN', C1: 'ELMAS', C2: 'NETHERITE' };
    const tierIcons = { A1: 'woodenSword', A2: 'stoneSword', B1: 'ironSword', B2: 'goldenSword', C1: 'sword', C2: 'netheriteSword' };
    let langLearned = 0;
    let langTotal = 0;
    strip.innerHTML = LEVELS.map((lv, i) => {
      const words = langObj.levels[lv] || [];
      const done = words.filter((w) => state.learned.includes(w.id)).length;
      langLearned += done;
      langTotal += words.length;
      const sealed = Boolean(state.bossSeals?.[`${drumLang}:${lv}`]);
      const pct = words.length ? Math.round((done / words.length) * 100) : 0;
      return `
        <button class="wmap-node ${sealed ? 'is-sealed' : ''} ${i === drumIndex ? 'is-current' : ''}" data-wmap-lvl="${lv}">
          ${sprite(tierIcons[lv], 'px-md')}
          <span class="wmap-lvl">${lv}${sealed ? ' [OK]' : ''}</span>
          <strong class="wmap-tier">${tiers[lv]}</strong>
          <div class="mc-xp-strip wmap-bar"><i style="width:${pct}%"></i></div>
          <span class="wmap-count">${done}/${words.length}</span>
        </button>
      `;
    }).join('<span class="wmap-link" aria-hidden="true"></span>');
    if (tag) tag.textContent = `${langObj.native} · ${langLearned} / ${langTotal}`;
  };

  document.getElementById('world-map-strip')?.addEventListener('click', (e) => {
    const node = e.target.closest('[data-wmap-lvl]');
    if (!node) return;
    openArena(drumLang, node.dataset.wmapLvl, 'book');
  });

  stage.addEventListener('click', (e) => {
    const btn = e.target.closest('.drum-item');
    if (!btn) return;
    const idx = Number(btn.dataset.didx);
    if (idx === drumIndex) openArena(drumLang, LEVELS[drumIndex], 'book');
    else {
      drumIndex = idx;
      sfx.tick(520 + idx * 40);
      updateDrumTransforms();
    }
  });

  viewport.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const dir = e.deltaY > 0 ? 1 : -1;
      const next = Math.max(0, Math.min(LEVELS.length - 1, drumIndex + dir));
      if (next !== drumIndex) {
        drumIndex = next;
        sfx.tick(500 + drumIndex * 45);
        updateDrumTransforms();
      }
    },
    { passive: false }
  );

  document.querySelectorAll('[data-drum-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-drum-lang]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      drumLang = btn.dataset.drumLang;
      sfx.click();
      renderDrum();
    });
  });

  renderDrum();
  return renderDrum;
}

function updateTelemetryUI() {
  const { current, next } = getRankInfo(state.xp);
  const hudRank = document.getElementById('hud-rank-name');
  const hudXp = document.getElementById('hud-xp');

  if (hudRank) {
    hudRank.textContent = current.name;
    hudRank.style.color = current.color;
  }
  if (hudXp) hudXp.textContent = `${state.xp} XP`;

  // Update Minecraft Hotbar XP Level & Progress Bar (100 XP per MC level)
  const mcLvl = Math.floor(state.xp / 100) + 1;
  const lvlPct = state.xp % 100;
  const hbLvl = document.getElementById('hotbar-lvl-num');
  const hbFill = document.getElementById('hotbar-xp-fill');
  if (hbLvl) hbLvl.textContent = String(mcLvl);
  if (hbFill) hbFill.style.width = `${lvlPct}%`;

  // Render 12 Minecraft Advancements Trophy Grid
  const advGrid = document.getElementById('advancements-grid');
  const advCount = document.getElementById('adv-count');
  const unlockedIds = state.advancements || [];
  updateF3Overlay();
  if (advCount) advCount.textContent = `${unlockedIds.length} / ${ADVANCEMENTS.length}`;
  if (advGrid) {
    advGrid.innerHTML = ADVANCEMENTS.map((a) => {
      const done = unlockedIds.includes(a.id);
      return `
        <div class="adv-card tier-${a.tier} ${done ? 'is-unlocked' : 'is-locked'}" title="${a.desc}">
          <div class="adv-card-icon">${sprite(a.icon, 'px-md')}</div>
          <div class="adv-card-body">
            <strong>${a.title}</strong>
            <span>${a.desc}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  const teleRank = document.getElementById('tele-rank');
  const teleNext = document.getElementById('tele-next-rank');
  const teleLearned = document.getElementById('tele-learned');
  const teleDue = document.getElementById('tele-due-info');
  const teleStreak = document.getElementById('tele-best-streak');
  const teleSeals = document.getElementById('tele-seals');
  const teleXp = document.getElementById('tele-xp');
  const teleTodayXp = document.getElementById('tele-today-xp');

  const allWords = Object.values(LANGS).flatMap((l) => LEVELS.flatMap((lv) => l.levels[lv] || []));
  const dueTotal = getDueWords(state, allWords).length;
  const sealsCount = Object.keys(state.bossSeals || {}).length;

  if (teleRank) {
    teleRank.textContent = current.name;
    teleRank.style.color = current.color;
  }
  if (teleNext) {
    teleNext.textContent = next
      ? `Sonraki katman: ${next.name} (${next.xp - state.xp} XP kaldı)`
      : 'Zirvedesin — Ejderha Seviyesi!';
  }
  if (teleLearned) teleLearned.textContent = `${state.learned.length} / ${allWords.length}`;
  if (teleDue) teleDue.textContent = `SM-2 tekrar: ${dueTotal} · Favori: ${(state.favorites || []).length} kelime`;
  if (teleStreak) teleStreak.textContent = `${state.daily.streakDays || 1} GÜN · ${state.bestStreak}x`;
  if (teleSeals) {
    const recTxt = state.records?.bestMatchSec ? ` · Masa: ${state.records.bestMatchSec}s` : '';
    teleSeals.textContent = `Ejderha Mührü: ${sealsCount}/18 · Kuşatma: ${state.records?.bestTowerScore || 0}${recTxt}`;
  }
  if (teleXp) teleXp.textContent = String(state.xp);
  if (teleTodayXp) teleTodayXp.textContent = `Bugün kazanılan: +${state.daily.todayXp || 0} XP`;
  const homeWeakEl = document.getElementById('home-weak-count');
  if (homeWeakEl) homeWeakEl.textContent = String((state.weak || []).length);

  const qGrid = document.getElementById('quests-grid');
  if (qGrid) {
    const { quests } = evaluateQuests(state);
    qGrid.innerHTML = quests
      .map((q) => {
        const done = q.progress >= q.target;
        const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
        return `
          <div class="quest-card ${done ? 'is-done' : ''}">
            <div class="quest-top">
              <strong>${q.title}</strong>
              <span class="quest-reward">${done ? '✓ ALINDI' : `+${q.rewardXp} XP`}</span>
            </div>
            <div class="mc-xp-strip"><i style="width:${pct}%"></i></div>
            <span class="mc-tag">${q.progress} / ${q.target}</span>
          </div>
        `;
      })
      .join('');
  }

  const hStrip = document.getElementById('heatmap-strip');
  if (hStrip) {
    const days = getLast7DaysHeatmap(state);
    hStrip.innerHTML = days
      .map(
        (d) => `
      <div class="hm-cell hm-lvl-${d.level}" title="${d.key}: +${d.xp} XP">
        <span class="hm-day">${d.label}</span>
        <strong class="hm-xp">${d.xp > 0 ? `+${d.xp}` : '0'}</strong>
      </div>
    `
      )
      .join('');
  }

  Object.keys(LANGS).forEach((code) => {
    LEVELS.forEach((lv) => {
      const pill = document.querySelector(`[data-open-game="${code}:${lv}:book"]`);
      if (pill) {
        const sealed = Boolean(state.bossSeals?.[`${code}:${lv}`]);
        pill.classList.toggle('is-sealed', sealed);
        pill.textContent = sealed ? `${lv} +` : lv;
      }
    });
  });

  Object.entries(LANGS).forEach(([code, data]) => {
    const allIds = LEVELS.flatMap((lv) => (data.levels[lv] || []).map((w) => w.id));
    const done = allIds.filter((id) => state.learned.includes(id)).length;
    const pct = allIds.length ? Math.round((done / allIds.length) * 100) : 0;
    const bar = document.getElementById(`bar-${code}`);
    const lbl = document.getElementById(`pct-${code}`);
    if (bar) bar.style.width = `${pct}%`;
    if (lbl) lbl.textContent = `${pct}%`;
  });
}

// Game Arena Controller
const fx = new FXBurst(document.getElementById('fx-canvas'));
const arenaField = new ArenaReactiveField(document.getElementById('arena-bg-canvas'));
const arenaModal = document.getElementById('arena-modal');
const arenaStage = document.getElementById('arena-stage');
let calloutTimer = 0;

function showCallout(msg, duration = 1600) {
  const el = document.getElementById('callout-toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(calloutTimer);
  calloutTimer = setTimeout(() => el.classList.remove('show'), duration);
}

let refreshDrumFn = null;

const gameCtrl = new GameController(arenaStage, {
  isLearned: (id) => state.learned.includes(id),
  isFavorite: (id) => (state.favorites || []).includes(id),
  onToggleFavorite: (id) => {
    if (!state.favorites) state.favorites = [];
    const idx = state.favorites.indexOf(id);
    if (idx === -1) {
      state.favorites.push(id);
      showCallout('FAVORİLERE EKLENDİ!');
    } else {
      state.favorites.splice(idx, 1);
      showCallout('FAVORİLERDEN ÇIKARILDI');
    }
    const unlocked = evaluateAdvancements(state);
    saveState();
    updateDeckBadges();
    updateTelemetryUI();
    if (unlocked.length) showAdvancementToast(unlocked[0]);
    return idx === -1;
  },
  onRecordMatch: (sec) => {
    if (!state.records) state.records = { bestMatchSec: null, bestTowerScore: 0 };
    const prev = state.records.bestMatchSec;
    if (prev == null || sec < prev) {
      state.records.bestMatchSec = Number(sec.toFixed(2));
      const unlocked = evaluateAdvancements(state);
      saveState();
      updateTelemetryUI();
      if (unlocked.length) showAdvancementToast(unlocked[0]);
      return true;
    }
    return false;
  },
  onRecordTower: (score) => {
    if (!state.records) state.records = { bestMatchSec: null, bestTowerScore: 0 };
    if (score > (state.records.bestTowerScore || 0)) {
      state.records.bestTowerScore = score;
      const unlocked = evaluateAdvancements(state);
      saveState();
      updateTelemetryUI();
      if (unlocked.length) showAdvancementToast(unlocked[0]);
      return true;
    }
    return false;
  },
  getDirection: () => currentDirection,
  getState: () => state,
  callout: (msg) => showCallout(msg),
  onReward: (xp, wordId, x, y, quality = 4) => {
    const prevRank = getRankInfo(state.xp).current.name;
    sessionStreak++;
    const bonus = sessionStreak >= 5 ? 15 : sessionStreak >= 3 ? 5 : 0;
    const totalGain = xp + bonus;
    sessionXp += totalGain;
    state.xp += totalGain;
    recordDailyXp(state, totalGain);
    state.daily.todayWords = (state.daily.todayWords || 0) + 1;
    if (sessionStreak > (state.daily.todayBestCombo || 0)) state.daily.todayBestCombo = sessionStreak;
    if (!state.daily.todayModes.includes(currentMode)) state.daily.todayModes.push(currentMode);
    if (sessionStreak > state.bestStreak) state.bestStreak = sessionStreak;

    if (wordId) {
      reviewSM2(state, wordId, quality);
      if (!state.learned.includes(wordId)) state.learned.push(wordId);
      const wIdx = state.weak.indexOf(wordId);
      if (wIdx !== -1) {
        state.weak.splice(wIdx, 1);
        showCallout('ZAYIF KELİME İYİLEŞTİRİLDİ!', 2000);
      }
    }

    const { newlyCompleted } = evaluateQuests(state);
    const unlockedAdvs = evaluateAdvancements(state);
    saveState();
    updateTelemetryUI();
    updateDeckBadges();
    refreshDrumFn?.();

    document.getElementById('arena-streak').textContent = `${sessionStreak}x`;
    document.getElementById('arena-session-xp').textContent = `+${sessionXp}`;

    fx.spawn(x, y, '#34d399', sessionStreak >= 5 ? 36 : 20);
    arenaField.pulse(x, y, false);
    sfx.success(sessionStreak);

    const newRank = getRankInfo(state.xp).current.name;
    if (unlockedAdvs.length) {
      showAdvancementToast(unlockedAdvs[0]);
    } else if (newRank !== prevRank) {
      sfx.fanfare();
      showCallout(`SEVİYE ATLADIN · ${newRank}!`, 2400);
    } else if (newlyCompleted.length) {
      sfx.villager();
      sfx.fanfare();
      showCallout(`GÖREV TAMAMLANDI: ${newlyCompleted[0].title} (+${newlyCompleted[0].rewardXp} XP)`, 2600);
    } else if (sessionStreak === 5) {
      showCallout('BÜYÜLÜ KOMBO · 5x SERİ!');
    } else if (sessionStreak === 10) {
      showCallout('EFSANEVİ · 10x SERİ!');
    }
  },
  onMiss: (wordId) => {
    sessionStreak = 0;
    document.getElementById('arena-streak').textContent = '0x';
    if (wordId) {
      reviewSM2(state, wordId, 1);
      if (!state.weak.includes(wordId)) state.weak.push(wordId);
      saveState();
      updateDeckBadges();
    }
    sfx.error();
    arenaField.pulse(window.innerWidth / 2, window.innerHeight / 2, true);
    arenaStage.classList.add('shake');
    setTimeout(() => arenaStage.classList.remove('shake'), 300);
  },
  onBossPass: (langCode, level, pct) => {
    const key = `${langCode}:${level}`;
    const prev = state.bossSeals[key];
    state.bossSeals[key] = { bestPct: Math.max(prev?.bestPct || 0, pct), passedAt: Date.now() };
    state.xp += 150;
    recordDailyXp(state, 150);
    const unlockedAdvs = evaluateAdvancements(state);
    saveState();
    updateTelemetryUI();
    fx.spawn(window.innerWidth / 2, window.innerHeight / 2, '#c084fc', 56);
    if (unlockedAdvs.length) showAdvancementToast(unlockedAdvs[0]);
  },
  onSelectLevel: (lv) => {
    if (!LEVELS.includes(lv)) return;
    deckFilter = 'level';
    currentLevel = lv;
    document.getElementById('arena-level-select').value = currentLevel;
    document.getElementById('arena-weak-toggle')?.classList.remove('is-active');
    document.getElementById('arena-due-toggle')?.classList.remove('is-active');
    document.getElementById('arena-fav-toggle')?.classList.remove('is-active');
    launchActiveGame();
  },
  onPracticeWeak: () => {
    if (!getWeakWordsForLang(currentLang).length) return;
    deckFilter = 'weak';
    document.getElementById('arena-weak-toggle')?.classList.add('is-active');
    document.getElementById('arena-due-toggle')?.classList.remove('is-active');
    document.getElementById('arena-fav-toggle')?.classList.remove('is-active');
    sfx.click();
    launchActiveGame();
  },
  onNextLevel: () => {
    deckFilter = 'level';
    document.getElementById('arena-weak-toggle')?.classList.remove('is-active');
    document.getElementById('arena-due-toggle')?.classList.remove('is-active');
    document.getElementById('arena-fav-toggle')?.classList.remove('is-active');
    const idx = LEVELS.indexOf(currentLevel);
    currentLevel = LEVELS[(idx + 1) % LEVELS.length];
    document.getElementById('arena-level-select').value = currentLevel;
    playMaskTransition(`${LANGS[currentLang].native} // ${currentLevel}`, () => launchActiveGame());
  },
});

function getAllWordsForLang(langCode) {
  const data = LANGS[langCode];
  if (!data) return [];
  return LEVELS.flatMap((lv) => data.levels[lv] || []);
}
function getWeakWordsForLang(langCode) {
  return getAllWordsForLang(langCode).filter((w) => state.weak.includes(w.id));
}
function getDueWordsForLang(langCode) {
  return getDueWords(state, getAllWordsForLang(langCode));
}
function getFavWordsForLang(langCode) {
  const favs = state.favorites || [];
  return getAllWordsForLang(langCode).filter((w) => favs.includes(w.id));
}
function updateDeckBadges() {
  const wEl = document.getElementById('arena-weak-count');
  const dEl = document.getElementById('arena-due-count');
  const fEl = document.getElementById('arena-fav-count');
  if (wEl) wEl.textContent = String(getWeakWordsForLang(currentLang).length);
  if (dEl) dEl.textContent = String(getDueWordsForLang(currentLang).length);
  if (fEl) fEl.textContent = String(getFavWordsForLang(currentLang).length);
}

function launchActiveGame() {
  updateDeckBadges();
  const modeMeta = MODE_CARDS.find((m) => m.mode === currentMode);
  const titleEl = document.getElementById('arena-mode-title');
  if (titleEl && modeMeta) {
    const num = String(MODE_CARDS.indexOf(modeMeta) + 1).padStart(2, '0');
    titleEl.textContent = `${num} · ${modeMeta.title}`;
  }
  updateF3Overlay();
  let custom = null;
  let label = currentLevel;
  if (currentMode === 'boss') {
    deckFilter = 'level';
    document.getElementById('arena-weak-toggle')?.classList.remove('is-active');
    document.getElementById('arena-due-toggle')?.classList.remove('is-active');
    document.getElementById('arena-fav-toggle')?.classList.remove('is-active');
  } else if (deckFilter === 'fav') {
    custom = getFavWordsForLang(currentLang);
    label = 'FAVORİ';
  } else if (deckFilter === 'weak') {
    custom = getWeakWordsForLang(currentLang);
    label = 'ZAYIF';
  } else if (deckFilter === 'due') {
    custom = getDueWordsForLang(currentLang);
    label = 'SM-2 TEKRAR';
  }
  gameCtrl.launch(currentMode, LANGS[currentLang], label, custom);
}

function setThemeAccent(langCode) {
  const accents = {
    de: ['#f59e0b', 'rgba(245, 158, 11, 0.22)'],
    en: ['#4aedd9', 'rgba(74, 237, 217, 0.2)'],
    ru: ['#f43f5e', 'rgba(244, 63, 94, 0.22)'],
  };
  const [hex, glow] = accents[langCode] || ['#34d399', 'rgba(52, 211, 153, 0.22)'];
  document.documentElement.style.setProperty('--accent-active', hex);
  document.documentElement.style.setProperty('--accent-glow', glow);
  arenaField.setAccentHex(hex);
}

function openArena(langCode, level, mode = 'book', filter = 'level') {
  currentLang = langCode;
  currentLevel = level;
  currentMode = mode;
  deckFilter = filter;
  document.getElementById('arena-weak-toggle')?.classList.toggle('is-active', deckFilter === 'weak');
  document.getElementById('arena-due-toggle')?.classList.toggle('is-active', deckFilter === 'due');
  document.getElementById('arena-fav-toggle')?.classList.toggle('is-active', deckFilter === 'fav');
  setThemeAccent(langCode);

  document.getElementById('arena-lang-select').value = currentLang;
  document.getElementById('arena-level-select').value = currentLevel;
  document.querySelectorAll('.mode-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.mode === currentMode);
  });

  closeMenu();
  closeSearch();
  closeGlobe();
  closeVault();

  playMaskTransition(`${LANGS[currentLang].native} · ${currentLevel}`, () => {
    setBackgroundPaused(true);
    arenaModal.classList.add('is-open');
    arenaModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    arenaField.start();
    launchActiveGame();
  });
}

function closeArena() {
  playMaskTransition('OVERWORLD // LOBİ', () => {
    arenaField.stop();
    gameCtrl.destroy();
    arenaModal.classList.remove('is-open');
    arenaModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    setBackgroundPaused(false);
    updateTelemetryUI();
    refreshDrumFn?.();
  });
}

// Modals: Menu, Search, Vault, Grammar, 3D Atlas
const overlayMenu = document.getElementById('overlay-menu');
const menuTrigger = document.getElementById('menu-trigger');
function toggleMenu() {
  const open = overlayMenu.classList.toggle('is-open');
  menuTrigger.classList.toggle('is-open', open);
  overlayMenu.setAttribute('aria-hidden', String(!open));
  sfx.click();
}
function closeMenu() {
  overlayMenu.classList.remove('is-open');
  menuTrigger.classList.remove('is-open');
  overlayMenu.setAttribute('aria-hidden', 'true');
}

const searchModal = document.getElementById('search-modal');
const searchInput = document.getElementById('search-input');
const searchResults = document.getElementById('search-results');
let searchLangFilter = 'all';

function openSearch() {
  closeMenu();
  closeVault();
  searchModal.classList.add('is-open');
  searchModal.setAttribute('aria-hidden', 'false');
  sfx.click();
  setTimeout(() => searchInput?.focus(), 60);
  renderSearchResults();
}
function closeSearch() {
  searchModal.classList.remove('is-open');
  searchModal.setAttribute('aria-hidden', 'true');
}

function renderSearchResults() {
  const q = (searchInput.value || '').trim().toLowerCase();
  const matches = [];
  for (const [code, data] of Object.entries(LANGS)) {
    if (searchLangFilter !== 'all' && searchLangFilter !== code) continue;
    for (const lvl of LEVELS) {
      for (const w of data.levels[lvl] || []) {
        const hay = `${w.word} ${w.bare} ${w.tr} ${w.translit || ''} ${lvl} ${w.cat || ''}`.toLowerCase();
        if (!q || hay.includes(q)) {
          matches.push({ code, lang: data, lvl, w });
          if (matches.length >= 40) break;
        }
      }
      if (matches.length >= 40) break;
    }
  }
  if (!matches.length) {
    searchResults.innerHTML = `<div class="search-empty">Eşleşen kelime bulunamadı.</div>`;
    return;
  }
  searchResults.innerHTML = matches
    .map(
      ({ code, lang, lvl, w }) => `
      <div class="search-row" data-sjump="${code}:${lvl}">
        <div class="srow-left">
          <span class="srow-badge" style="border-color:${lang.accent};color:${lang.accent}">${code.toUpperCase()} · ${lvl}</span>
          <div>
            <strong>${formatWordHTML(w.word, code)}</strong>
            ${w.translit ? `<small class="srow-translit">(${w.translit})</small>` : ''}
            <span class="srow-tr">— ${w.tr}</span>
          </div>
        </div>
        <div class="srow-actions">
          <button class="srow-speak" data-speak="${encodeURIComponent(w.word)}" data-slang="${lang.speechLang}" data-wid="${w.id}">${sprite('noteblock')}</button>
          <span class="srow-go">AÇ →</span>
        </div>
      </div>
    `
    )
    .join('');
}

const vaultModal = document.getElementById('vault-modal');
const vaultResults = document.getElementById('vault-results');
let vaultLang = 'all';
let vaultStatus = 'all';

function openVault() {
  closeMenu();
  closeSearch();
  vaultModal?.classList.add('is-open');
  vaultModal?.setAttribute('aria-hidden', 'false');
  sfx.click();
  renderVault();
}
function closeVault() {
  vaultModal?.classList.remove('is-open');
  vaultModal?.setAttribute('aria-hidden', 'true');
}
function renderVault() {
  if (!vaultResults) return;
  const rows = [];
  for (const [code, lang] of Object.entries(LANGS)) {
    if (vaultLang !== 'all' && vaultLang !== code) continue;
    for (const lvl of LEVELS) {
      for (const w of lang.levels[lvl] || []) {
        const st = getWordStatus(state, w.id);
        const isFav = (state.favorites || []).includes(w.id);
        if (vaultStatus === 'favorite') {
          if (!isFav) continue;
        } else if (vaultStatus !== 'all' && vaultStatus !== st.key) {
          continue;
        }
        rows.push({ code, lang, lvl, w, st, isFav });
      }
    }
  }
  if (!rows.length) {
    vaultResults.innerHTML = `<div class="search-empty">Bu filtrede kelime yok.</div>`;
    return;
  }
  vaultResults.innerHTML = rows
    .slice(0, 160)
    .map(
      ({ code, lang, lvl, w, st, isFav }) => `
      <div class="search-row" data-sjump="${code}:${lvl}">
        <div class="srow-left">
          <span class="srow-badge" style="border-color:${lang.accent};color:${lang.accent}">${code.toUpperCase()} · ${lvl}</span>
          <span class="status-pill st-${st.key}">${st.label}</span>
          ${isFav ? '<span class="status-pill st-fav">FAV</span>' : ''}
          <div>
            <strong>${formatWordHTML(w.word, code)}</strong>
            ${w.translit ? `<small class="srow-translit">(${w.translit})</small>` : ''}
            <span class="srow-tr">— ${w.tr}</span>
          </div>
        </div>
        <div class="srow-actions">
          <button class="srow-speak" data-speak="${encodeURIComponent(w.word)}" data-slang="${lang.speechLang}" data-wid="${w.id}">${sprite('noteblock')}</button>
          ${w.id.startsWith('custom-') ? `<button class="srow-del" data-del-custom="${w.id}" title="Özel kelimeyi sil">✕</button>` : ''}
        </div>
      </div>
    `
    )
    .join('');
}

const grammarModal = document.getElementById('grammar-modal');
function openGrammar(langCode = currentLang) {
  const g = GRAMMAR_GUIDES[langCode] || GRAMMAR_GUIDES.de;
  const titleEl = document.getElementById('grammar-title');
  const subEl = document.getElementById('grammar-sub');
  const bodyEl = document.getElementById('grammar-body');
  if (titleEl) titleEl.textContent = g.title;
  if (subEl) subEl.textContent = g.subtitle;
  if (bodyEl) {
    let html = '';
    if (g.cyrillic) {
      html += `<div class="cyrillic-grid">${g.cyrillic
        .map(([ch, tr]) => `<button type="button" class="cyr-cell" data-cyr="${ch.split(' ')[0]}" title="Dinlemek için tıkla: ${ch}"><strong>${ch}</strong><span>${tr}</span></button>`)
        .join('')}</div>`;
    }
    html += (g.sections || [])
      .map(
        (sec) => `
      <div class="gram-sec">
        <h4>${sec.heading}</h4>
        ${sec.rows.map(([k, v]) => `<div class="gram-row"><strong>${k}</strong><span>${v}</span></div>`).join('')}
      </div>
    `
      )
      .join('');
    bodyEl.innerHTML = html;
  }
  grammarModal?.classList.add('is-open');
  grammarModal?.setAttribute('aria-hidden', 'false');
  sfx.click();
}
function closeGrammar() {
  grammarModal?.classList.remove('is-open');
  grammarModal?.setAttribute('aria-hidden', 'true');
}

const globeModal = document.getElementById('globe-modal');
const globeEngine = new WordGlobe3D(
  document.getElementById('globe-canvas'),
  document.getElementById('globe-tooltip'),
  {
    onSpeak: (item) => sfx.speak(item.word, item.speechLang, item.id),
    onSelect: (item) => {
      closeGlobe();
      openArena(item.langCode, item.level, 'book');
    },
  }
);
function buildGlobeItems(filterLang = 'all') {
  const out = [];
  for (const [code, data] of Object.entries(LANGS)) {
    if (filterLang !== 'all' && filterLang !== code) continue;
    for (const lv of LEVELS) {
      for (const w of data.levels[lv] || []) {
        out.push({ ...w, langCode: code, level: lv, accent: data.accent, speechLang: data.speechLang });
      }
    }
  }
  return out;
}
function openGlobe(filterLang = 'all') {
  closeMenu();
  closeSearch();
  closeVault();
  setBackgroundPaused(true);
  globeModal?.classList.add('is-open');
  globeModal?.setAttribute('aria-hidden', 'false');
  globeEngine.setWords(buildGlobeItems(filterLang));
  setTimeout(() => globeEngine.start(), 40);
  sfx.whoosh();
}
function closeGlobe() {
  globeEngine.stop();
  globeModal?.classList.remove('is-open');
  globeModal?.setAttribute('aria-hidden', 'true');
  if (!arenaModal.classList.contains('is-open')) setBackgroundPaused(false);
}

function initScrollProgress() {
  const bar = document.getElementById('scroll-progress');
  if (!bar) return;
  window.addEventListener(
    'scroll',
    () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      bar.style.transform = `scaleX(${Math.min(1, window.scrollY / max)})`;
    },
    { passive: true }
  );
}

function promptChangeNick() {
  const next = prompt('Minecraft kullanıcı adını yaz (skin kafan üst barda görünür):', mcNick);
  if (next && next.trim()) {
    mcNick = next.trim().slice(0, 16);
    localStorage.setItem(NICK_KEY, mcNick);
    loadMinecraftAvatar(document.getElementById('mc-avatar-img'), mcNick);
    showCallout(`OYUNCU GÜNCELLENDİ: ${mcNick}`);
  }
}

function injectCustomWordsIntoLangs() {
  for (const cw of state.customWords || []) {
    const lang = LANGS[cw.lang];
    if (!lang || !lang.levels[cw.level]) continue;
    if (!lang.levels[cw.level].some((w) => w.id === cw.id)) {
      lang.levels[cw.level].push(cw);
    }
  }
}

function encodeShareDeck(payload) {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function decodeShareDeck(token) {
  const b64 = token.replaceAll('-', '+').replaceAll('_', '/');
  const pad = b64.length % 4 ? '='.repeat(4 - (b64.length % 4)) : '';
  const bin = atob(b64 + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return JSON.parse(new TextDecoder().decode(bytes));
}

function tryImportSharedDeckFromHash() {
  const h = window.location.hash || '';
  if (!h.startsWith('#deck=')) return;
  const raw = h.slice(6).trim();
  if (!raw) return;
  try {
    const parsed = decodeShareDeck(raw);
    if (!parsed || typeof parsed !== 'object') return;
    let addedFavs = 0;
    let addedCustom = 0;
    if (!Array.isArray(state.favorites)) state.favorites = [];
    if (!Array.isArray(state.customWords)) state.customWords = [];

    const validIds = new Set(Object.values(LANGS).flatMap((l) => Object.values(l.levels).flat().map((w) => w.id)));
    if (Array.isArray(parsed.custom)) {
      for (const cw of parsed.custom.slice(0, 40)) {
        if (!cw || !LANGS[cw.lang] || !LEVELS.includes(cw.level)) continue;
        const word = String(cw.word || '').trim().slice(0, 64);
        const tr = String(cw.tr || '').trim().slice(0, 80);
        if (!word || !tr) continue;
        const id = String(cw.id || `shared-${cw.lang}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`).slice(0, 48);
        if (!state.customWords.some((x) => x.id === id)) {
          state.customWords.push({
            id,
            lang: cw.lang,
            level: cw.level,
            word,
            tr,
            ex: String(cw.ex || `${word} — ${tr}`).trim().slice(0, 140),
            exTr: String(cw.exTr || tr).trim().slice(0, 140),
            hint: String(cw.hint || 'Paylaşılan özel kelime').trim().slice(0, 80),
            cat: 'Paylaşılan',
          });
          validIds.add(id);
          addedCustom++;
        }
      }
    }
    if (Array.isArray(parsed.favs)) {
      for (const fid of parsed.favs.slice(0, 80)) {
        const s = String(fid || '');
        if (validIds.has(s) && !state.favorites.includes(s)) {
          state.favorites.push(s);
          addedFavs++;
        }
      }
    }
    if (addedFavs > 0 || addedCustom > 0) {
      injectCustomWordsIntoLangs();
      saveState();
      updateTelemetryUI();
      updateDeckBadges();
      sfx.fanfare();
      showCallout(`PAYLAŞILAN DESTE EKLENDİ! (+${addedFavs} favori · +${addedCustom} özel)`, 3400);
    } else {
      showCallout('BU PAYLAŞILAN DESTE ZATEN ENVANTERİNDE!', 2400);
    }
  } catch {
    showCallout('GEÇERSİZ PAYLAŞIM LİNKİ', 2200);
  } finally {
    try {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    } catch {}
  }
}

function boot() {
  injectCustomWordsIntoLangs();
  tryImportSharedDeckFromHash();
  window.addEventListener('hashchange', tryImportSharedDeckFromHash);
  // Restore persistent audio & pronunciation speed preferences
  if (state.prefs) {
    sfx.enabled = state.prefs.soundEnabled !== false;
    sfx.rate = state.prefs.speechRate < 0.85 ? 0.75 : 1.0;
    const sLbl = document.getElementById('sound-label');
    if (sLbl) sLbl.textContent = sfx.enabled ? 'SES: AÇIK' : 'SES: KAPALI';
    const rLbl = document.getElementById('arena-rate-label');
    if (rLbl) rLbl.textContent = sfx.rate < 0.85 ? '0.75x' : '1.0x';
    document.getElementById('arena-rate-toggle')?.classList.toggle('is-active', sfx.rate < 0.85);
  }
  runPreloader();
  initMagneticCursor();
  initScrollProgress();
  initFPSMeter();
  renderModeBentoGrid();
  renderHotbarSlots();
  loadMinecraftAvatar(document.getElementById('mc-avatar-img'), mcNick);
  sfx.onVoiceWarning = (msg) => showCallout(msg, 3800);

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  initVoxelChamber(document.getElementById('hero-canvas'), { count: 16, accentRGB: '52, 211, 153' });
  initVoxelChamber(document.getElementById('footer-canvas'), { count: 10, accentRGB: '74, 237, 217' });
  initPanelCanvases();
  refreshDrumFn = initDrumSelector();
  updateTelemetryUI();

  menuTrigger.addEventListener('click', toggleMenu);
  document.getElementById('search-trigger').addEventListener('click', openSearch);
  document.getElementById('search-close').addEventListener('click', closeSearch);
  document.getElementById('vault-trigger')?.addEventListener('click', openVault);
  document.getElementById('open-vault-inline')?.addEventListener('click', openVault);
  document.getElementById('open-weak-hunt')?.addEventListener('click', () => {
    const weakList = state.weak || [];
    if (!weakList.length) {
      sfx.noteBlock(620);
      showCallout('ŞU AN ZAYIF KELİMEN YOK · HARİKA GİDİYORSUN!', 2400);
      return;
    }
    const firstId = weakList[0];
    const targetLang = ['de', 'en', 'ru'].find((c) => firstId.startsWith(c + '-')) || currentLang;
    openArena(targetLang, 'A1', 'blitz', 'weak');
  });
  document.getElementById('vault-close')?.addEventListener('click', closeVault);
  document.getElementById('globe-trigger')?.addEventListener('click', () => openGlobe('all'));
  document.getElementById('hero-open-globe')?.addEventListener('click', () => openGlobe('all'));
  document.getElementById('globe-close')?.addEventListener('click', closeGlobe);
  document.getElementById('player-pill')?.addEventListener('click', promptChangeNick);
  document.getElementById('menu-change-nick')?.addEventListener('click', () => {
    closeMenu();
    promptChangeNick();
  });

  document.querySelectorAll('[data-glang]').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('[data-glang]').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      sfx.tick(640);
      globeEngine.setWords(buildGlobeItems(chip.dataset.glang));
    });
  });

  document.getElementById('ambient-toggle')?.addEventListener('click', () => {
    const mode = sfx.toggleAmbient();
    const lbl = document.getElementById('ambient-label');
    if (lbl) lbl.textContent = mode === 'c418' ? 'MÜZİK: C418' : mode === 'rain' ? 'MÜZİK: YAĞMUR' : 'MÜZİK: KAPALI';
  });

  document.getElementById('sound-toggle').addEventListener('click', () => {
    const on = sfx.toggle();
    document.getElementById('sound-label').textContent = on ? 'SES: AÇIK' : 'SES: KAPALI';
    state.prefs = { ...(state.prefs || {}), soundEnabled: on };
    saveState();
  });

  document.getElementById('hero-quick-play').addEventListener('click', () => openArena('de', 'A1', 'book'));
  document.getElementById('hero-jump-drum').addEventListener('click', () => {
    sfx.click();
    document.getElementById('drum-section').scrollIntoView({ behavior: 'smooth' });
  });

  document.querySelectorAll('.curtain-panel').forEach((panel) => {
    panel.addEventListener('click', (e) => {
      const pill = e.target.closest('[data-open-game]');
      if (pill) {
        const [l, lv, m] = pill.dataset.openGame.split(':');
        openArena(l, lv, m);
        return;
      }
      openArena(panel.dataset.lang, 'A1', 'book');
    });
  });

  document.querySelectorAll('.overlay-menu [data-launch-mode]').forEach((el) => {
    el.addEventListener('click', () => openArena(currentLang, currentLevel, el.dataset.launchMode));
  });
  document.querySelectorAll('[data-jump-lang]').forEach((btn) => {
    btn.addEventListener('click', () => openArena(btn.dataset.jumpLang, 'A1', 'book'));
  });
  document.getElementById('menu-open-search')?.addEventListener('click', () => {
    closeMenu();
    openSearch();
  });
  document.getElementById('menu-open-vault')?.addEventListener('click', () => {
    closeMenu();
    openVault();
  });
  document.getElementById('menu-open-globe')?.addEventListener('click', () => {
    closeMenu();
    openGlobe('all');
  });
  document.getElementById('menu-toggle-ambient')?.addEventListener('click', () => {
    document.getElementById('ambient-toggle')?.click();
  });
  document.getElementById('menu-toggle-sound')?.addEventListener('click', () => {
    document.getElementById('sound-toggle')?.click();
  });
  document.getElementById('menu-open-drum').addEventListener('click', () => {
    closeMenu();
    document.getElementById('drum-section').scrollIntoView({ behavior: 'smooth' });
  });
  document.getElementById('menu-reset-progress').addEventListener('click', () => {
    if (confirm('Tüm XP, maden rütben ve öğrenilen kelime ilerlemeni sıfırlamak istiyor musun?')) {
      Object.assign(state, createDefaultState());
      saveState();
      updateTelemetryUI();
      refreshDrumFn?.();
      closeMenu();
      showCallout('DÜNYA İLERLEMESİ SIFIRLANDI');
    }
  });

  document.getElementById('footer-random-portal').addEventListener('click', () => {
    const rLang = ['de', 'en', 'ru'][Math.floor(Math.random() * 3)];
    const rLvl = LEVELS[Math.floor(Math.random() * LEVELS.length)];
    const rMode = MODE_CARDS[Math.floor(Math.random() * MODE_CARDS.length)].mode;
    openArena(rLang, rLvl, rMode);
  });

  document.getElementById('arena-grammar-btn')?.addEventListener('click', () => openGrammar(currentLang));
  document.getElementById('grammar-body')?.addEventListener('click', (e) => {
    const cell = e.target.closest('.cyr-cell[data-cyr]');
    if (!cell) return;
    sfx.noteBlock(660);
    sfx.speak(cell.dataset.cyr, 'ru-RU');
  });
  document.getElementById('grammar-close')?.addEventListener('click', () => { sfx.chestClose(); closeGrammar(); });
  document.getElementById('arena-close').addEventListener('click', closeArena);
  document.getElementById('arena-lang-select').addEventListener('change', (e) => {
    currentLang = e.target.value;
    setThemeAccent(currentLang);
    sfx.click();
    launchActiveGame();
  });
  document.getElementById('arena-level-select').addEventListener('change', (e) => {
    currentLevel = e.target.value;
    deckFilter = 'level';
    document.getElementById('arena-weak-toggle')?.classList.remove('is-active');
    document.getElementById('arena-due-toggle')?.classList.remove('is-active');
    document.getElementById('arena-fav-toggle')?.classList.remove('is-active');
    sfx.click();
    launchActiveGame();
  });
  document.getElementById('arena-mode-tabs').addEventListener('click', (e) => {
    const tab = e.target.closest('.mode-tab');
    if (!tab) return;
    currentMode = tab.dataset.mode;
    document.querySelectorAll('.mode-tab').forEach((t) => t.classList.toggle('active', t === tab));
    sfx.click();
    launchActiveGame();
  });
  document.getElementById('arena-fav-toggle')?.addEventListener('click', (e) => {
    const btn = e.currentTarget;
    if (deckFilter !== 'fav' && getFavWordsForLang(currentLang).length === 0) {
      showCallout('BU BİYOMDA HENÜZ FAVORİ KELİME YOK (KİTAPTA FAVORİLE)!', 2400);
      return;
    }
    deckFilter = deckFilter === 'fav' ? 'level' : 'fav';
    btn.classList.toggle('is-active', deckFilter === 'fav');
    document.getElementById('arena-weak-toggle')?.classList.remove('is-active');
    document.getElementById('arena-due-toggle')?.classList.remove('is-active');
    sfx.click();
    launchActiveGame();
  });
  document.getElementById('arena-due-toggle').addEventListener('click', (e) => {
    const btn = e.currentTarget;
    if (deckFilter !== 'due' && getDueWordsForLang(currentLang).length === 0) {
      showCallout('BU BİYOMDA TEKRAR ZAMANI GELEN KELİME YOK!', 2200);
      return;
    }
    deckFilter = deckFilter === 'due' ? 'level' : 'due';
    btn.classList.toggle('is-active', deckFilter === 'due');
    document.getElementById('arena-weak-toggle')?.classList.remove('is-active');
    document.getElementById('arena-fav-toggle')?.classList.remove('is-active');
    sfx.click();
    launchActiveGame();
  });
  document.getElementById('arena-weak-toggle').addEventListener('click', (e) => {
    const btn = e.currentTarget;
    if (deckFilter !== 'weak' && getWeakWordsForLang(currentLang).length === 0) {
      showCallout('BU BİYOMDA HENÜZ ZAYIF KELİME YOK!', 2200);
      return;
    }
    deckFilter = deckFilter === 'weak' ? 'level' : 'weak';
    btn.classList.toggle('is-active', deckFilter === 'weak');
    document.getElementById('arena-due-toggle')?.classList.remove('is-active');
    document.getElementById('arena-fav-toggle')?.classList.remove('is-active');
    sfx.click();
    launchActiveGame();
  });
  document.getElementById('arena-dir-toggle').addEventListener('click', () => {
    currentDirection = currentDirection === 'target-to-tr' ? 'tr-to-target' : 'target-to-tr';
    document.getElementById('arena-dir-label').textContent =
      currentDirection === 'target-to-tr' ? 'DİL→TR' : 'TR→DİL';
    sfx.click();
    if (currentMode === 'blitz') launchActiveGame();
  });
  document.getElementById('arena-rate-toggle').addEventListener('click', () => {
    const rate = sfx.toggleRate();
    const slow = rate < 0.85;
    document.getElementById('arena-rate-label').textContent = slow ? '0.75x' : '1.0x';
    document.getElementById('arena-rate-toggle').classList.toggle('is-active', slow);
    state.prefs = { ...(state.prefs || {}), speechRate: rate };
    saveState();
  });
  document.getElementById('arena-fullscreen-btn')?.addEventListener('click', () => {
    sfx.click();
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  });

  searchInput.addEventListener('input', renderSearchResults);
  document.querySelectorAll('[data-sfilter]').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('[data-sfilter]').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      searchLangFilter = chip.dataset.sfilter;
      sfx.tick(600);
      renderSearchResults();
    });
  });
  searchResults.addEventListener('click', (e) => {
    const spk = e.target.closest('.srow-speak');
    if (spk) {
      e.stopPropagation();
      sfx.speak(decodeURIComponent(spk.dataset.speak), spk.dataset.slang, spk.dataset.wid);
      return;
    }
    const row = e.target.closest('.search-row');
    if (row) {
      const [code, lvl] = row.dataset.sjump.split(':');
      openArena(code, lvl, 'book');
    }
  });

  document.getElementById('vault-lang-filters')?.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-vlang]');
    if (!chip) return;
    document.querySelectorAll('[data-vlang]').forEach((c) => c.classList.remove('active'));
    chip.classList.add('active');
    vaultLang = chip.dataset.vlang;
    sfx.tick(600);
    renderVault();
  });
  document.getElementById('vault-status-filters')?.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-vstatus]');
    if (!chip) return;
    document.querySelectorAll('[data-vstatus]').forEach((c) => c.classList.remove('active'));
    chip.classList.add('active');
    vaultStatus = chip.dataset.vstatus;
    sfx.tick(600);
    renderVault();
  });
  vaultResults?.addEventListener('click', (e) => {
    const delBtn = e.target.closest('.srow-del');
    if (delBtn) {
      e.stopPropagation();
      const delId = delBtn.dataset.delCustom;
      state.customWords = (state.customWords || []).filter((c) => c.id !== delId);
      for (const lObj of Object.values(LANGS)) {
        for (const lv of LEVELS) {
          lObj.levels[lv] = (lObj.levels[lv] || []).filter((w) => w.id !== delId);
        }
      }
      saveState();
      sfx.click();
      renderVault();
      updateTelemetryUI();
      refreshDrumFn?.();
      showCallout('ÖZEL KELİME SİLİNDİ');
      return;
    }
    const spk = e.target.closest('.srow-speak');
    if (spk) {
      e.stopPropagation();
      sfx.speak(decodeURIComponent(spk.dataset.speak), spk.dataset.slang, spk.dataset.wid);
      return;
    }
    const row = e.target.closest('.search-row');
    if (row) {
      closeVault();
      const [code, lvl] = row.dataset.sjump.split(':');
      openArena(code, lvl, 'book');
    }
  });
  document.getElementById('vault-add-toggle')?.addEventListener('click', () => {
    const f = document.getElementById('custom-word-form');
    if (f) {
      f.hidden = !f.hidden;
      sfx.click();
      if (!f.hidden) document.getElementById('cw-word')?.focus();
    }
  });
  document.getElementById('custom-word-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const lang = document.getElementById('cw-lang').value;
    const level = document.getElementById('cw-level').value;
    const word = document.getElementById('cw-word').value.trim();
    const tr = document.getElementById('cw-tr').value.trim();
    const ex = document.getElementById('cw-ex').value.trim() || `${word} — ${tr}`;
    if (!word || !tr) return;
    const bare = word.replace(/^(der|die|das)\s+/i, '').trim() || word;
    const entry = {
      id: `custom-${lang}-${Date.now()}`,
      lang,
      level,
      word,
      bare,
      tr,
      hint: 'Özel Eklenen Kelime',
      ex,
      exTr: tr,
      cat: 'Özel',
    };
    state.customWords.push(entry);
    LANGS[lang].levels[level].push(entry);
    const unlocked = evaluateAdvancements(state);
    saveState();
    sfx.anvil();
    e.target.reset();
    e.target.hidden = true;
    renderVault();
    updateTelemetryUI();
    refreshDrumFn?.();
    if (unlocked.length) showAdvancementToast(unlocked[0]);
    else showCallout(`ÖZEL KELİME EKLENDİ: ${word}`, 2200);
  });
  document.getElementById('vault-share-btn')?.addEventListener('click', async () => {
    const favs = (state.favorites || []).slice(0, 80);
    const custom = (state.customWords || []).slice(0, 40).map((c) => ({
      id: c.id,
      lang: c.lang,
      level: c.level,
      word: c.word,
      tr: c.tr,
      ex: c.ex,
    }));
    if (!favs.length && !custom.length) {
      sfx.error();
      showCallout('PAYLAŞMAK İÇİN ÖNCE FAVORİ YILDIZLA VEYA ÖZEL KELİME EKLE!', 2800);
      return;
    }
    const token = encodeShareDeck({ v: 1, favs, custom });
    const url = `${window.location.origin}${window.location.pathname}#deck=${token}`;
    try {
      await navigator.clipboard.writeText(url);
      sfx.success(4);
      showCallout(`DESTE LİNKİ KOPYALANDI! (${favs.length} favori · ${custom.length} özel)`, 3000);
    } catch {
      window.prompt('Paylaşım bağlantısını kopyala:', url);
    }
  });
  document.getElementById('vault-export')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `leximaker-mc-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    showCallout('DÜNYA YEDEĞİ İNDİRİLDİ!', 2000);
  });
  const importInput = document.getElementById('vault-import-file');
  document.getElementById('vault-import-btn')?.addEventListener('click', () => importInput?.click());
  importInput?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        Object.assign(state, normalizeState(parsed));
        injectCustomWordsIntoLangs();
        saveState();
        updateTelemetryUI();
        refreshDrumFn?.();
        renderVault();
        showCallout('DÜNYA YEDEĞİ GERİ YÜKLENDİ!', 2200);
      } catch (_) {
        showCallout('GEÇERSİZ YEDEK DOSYASI', 2200);
      }
    };
    reader.readAsText(file);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (globeModal?.classList.contains('is-open')) closeGlobe();
      else if (grammarModal?.classList.contains('is-open')) closeGrammar();
      else if (vaultModal?.classList.contains('is-open')) closeVault();
      else if (searchModal.classList.contains('is-open')) closeSearch();
      else if (overlayMenu.classList.contains('is-open')) closeMenu();
      else if (arenaModal.classList.contains('is-open')) closeArena();
      return;
    }
    if (e.target?.matches?.('input, select, textarea')) return;

    // '/' quick-opens the 540-word Dictionary outside Arena
    if (e.key === '/' && !arenaModal.classList.contains('is-open')) {
      e.preventDefault();
      openSearch();
      return;
    }

    // F3 or ? toggles authentic Minecraft F3 Debug Telemetry Overlay
    if (e.key === 'F3' || e.key === '?') {
      e.preventDefault();
      const f3 = document.getElementById('f3-overlay');
      if (f3) {
        const vis = f3.classList.toggle('is-visible');
        if (vis) updateF3Overlay();
      }
      return;
    }

    // F toggles fullscreen inside Arena
    if (e.key.toLowerCase() === 'f' && arenaModal.classList.contains('is-open')) {
      document.getElementById('arena-fullscreen-btn')?.click();
      return;
    }

    // Alt + 1..9 / 0 switches Minecraft Hotbar modes instantly inside Arena
    if (e.altKey && arenaModal.classList.contains('is-open')) {
      const idx = e.key === '0' ? 9 : Number(e.key) - 1;
      if (idx >= 0 && idx < MODE_CARDS.length) {
        e.preventDefault();
        currentMode = MODE_CARDS[idx].mode;
        document.querySelectorAll('.mode-tab').forEach((t) => t.classList.toggle('active', t.dataset.mode === currentMode));
        sfx.click();
        launchActiveGame();
      }
    }
  });
}

function updateF3Overlay() {
  const f3 = document.getElementById('f3-overlay');
  if (!f3 || !f3.classList.contains('is-visible')) return;
  const biomes = { de: 'OVERWORLD_LANTERN', en: 'OCEAN_MONUMENT', ru: 'NETHER_FORTRESS' };
  const rank = getRankInfo(state.xp).current.name;
  const totalCount = Object.values(LANGS).reduce(
    (acc, l) => acc + LEVELS.reduce((s, lv) => s + (l.levels[lv]?.length || 0), 0),
    0
  );
  f3.innerHTML = [
    `LEXIMAKER 1.21 (MC Edition) // ${mcNick}`,
    `BIOME: ${biomes[currentLang] || 'OVERWORLD'} · CEFR: ${currentLevel} · MOD: ${currentMode.toUpperCase()}`,
    `XYZ: ${state.learned.length}/${totalCount} · XP: ${state.xp} · RANK: ${rank} · FAV: ${(state.favorites || []).length} · ZAYIF: ${(state.weak || []).length}`,
    `KISAYOL: Alt+1..0 (Hotbar) · 1–4 / 7–0 (2P) · Space (Kitap) · S (Dinle) · P (Kuşatma) · F (Tam Ekran)`,
  ].join('<br/>');
}

boot();
