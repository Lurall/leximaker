// LEXIMAKER — Main Kinetic Application Orchestrator
import { DE_DATA } from '../data/de.js';
import { EN_DATA } from '../data/en.js';
import { RU_DATA } from '../data/ru.js';
import { sfx } from './audio.js';
import { initFeatherCanvas, initPanelCanvases, FXBurst, setBackgroundPaused } from './shaders.js';
import { GameController } from './games.js';

const LANGS = { de: DE_DATA, en: EN_DATA, ru: RU_DATA };
const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

const LEVEL_META = {
  A1: { title: 'A1 · BAŞLANGIÇ', desc: 'Günlük hayatta en sık karşılaşılan çekirdek kelimeler ve temel refleksler.' },
  A2: { title: 'A2 · TEMEL', desc: 'Seyahat, rutinler ve akıcı günlük sohbetin temel yapı taşları.' },
  B1: { title: 'B1 · ORTA', desc: 'Fikir ifade etme, iş hayatı, bağlaçlar ve duygusal derinlik.' },
  B2: { title: 'B2 · İLERİ ORTA', desc: 'Soyut kavramlar, tartışma dili ve profesyonel ifade gücü.' },
  C1: { title: 'C1 · İLERİ', desc: 'Akademik, nüanslı ve ana dil seviyesine yaklaşan seçkin kelimeler.' },
  C2: { title: 'C2 · USTALIK', desc: 'Edebi, felsefi ve yüksek kültür düzeyinde nadir şaheser kelimeler.' },
};

// VALORANT-inspired Competitive Rank Ladder
const RANKS = [
  { name: 'DEMİR I', xp: 0, color: '#71717A' },
  { name: 'BRONZ', xp: 150, color: '#B45309' },
  { name: 'GÜMÜŞ', xp: 350, color: '#CBD5E1' },
  { name: 'ALTIN', xp: 650, color: '#F59E0B' },
  { name: 'PLATİN', xp: 1100, color: '#38BDF8' },
  { name: 'ELMAS', xp: 1700, color: '#C084FC' },
  { name: 'YÜCELİK', xp: 2500, color: '#10B981' },
  { name: 'ÖLÜMSÜZ', xp: 3600, color: '#F43F5E' },
  { name: 'RADYANT', xp: 5000, color: '#FEF08A' },
];

const STORAGE_KEY = 'leximaker_state_v1';

const state = loadState();
let currentLang = 'de';
let currentLevel = 'A1';
let currentMode = 'book';
let currentDirection = 'target-to-tr';
let weakOnlyMode = false;
let sessionStreak = 0;
let sessionXp = 0;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        xp: parsed.xp || 0,
        bestStreak: parsed.bestStreak || 0,
        learned: Array.isArray(parsed.learned) ? parsed.learned : [],
        weak: Array.isArray(parsed.weak) ? parsed.weak : [],
      };
    }
  } catch (_) {}
  return { xp: 0, bestStreak: 0, learned: [], weak: [] };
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

// =========================================================================
// PRELOADER
// =========================================================================
function runPreloader() {
  const pre = document.getElementById('preloader');
  const bar = document.getElementById('preloader-bar');
  const pct = document.getElementById('preloader-pct');
  let val = 0;
  const step = () => {
    val = Math.min(100, val + Math.floor(14 + Math.random() * 18));
    if (bar) bar.style.width = `${val}%`;
    if (pct) pct.textContent = `${String(val).padStart(2, '0')}%`;
    if (val < 100) {
      setTimeout(step, 55);
    } else {
      setTimeout(() => {
        pre?.classList.add('is-done');
        document.body.classList.add('is-ready');
      }, 220);
    }
  };
  step();
}

// =========================================================================
// MAGNETIC CUSTOM CURSOR (Preymaker "View Work" floating pill)
// =========================================================================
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
    cx += dx * 0.22;
    cy += dy * 0.22;
    cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    if (Math.abs(dx) > 0.25 || Math.abs(dy) > 0.25) {
      raf = requestAnimationFrame(tick);
    } else {
      raf = 0;
    }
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

// Live Lightweight FPS Counter in Header
function initFPSMeter() {
  const el = document.getElementById('fps-meter');
  if (!el) return;
  let frames = 0;
  let last = performance.now();
  const step = (now) => {
    frames++;
    if (now - last >= 600) {
      const fps = Math.round((frames * 1000) / (now - last));
      el.textContent = `${fps} FPS`;
      el.style.color = fps >= 55 ? '#34d399' : fps >= 35 ? '#f59e0b' : '#ef4444';
      frames = 0;
      last = now;
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// =========================================================================
// PREYMAKER MASK WIPE TRANSITION
// =========================================================================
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
    setTimeout(() => {
      mask.classList.remove('is-leaving');
    }, 480);
  }, 380);
}

// =========================================================================
// 3D VERTICAL BARREL-ROLL DRUM SELECTOR (Preymaker 00:10 Signature)
// =========================================================================
let drumLang = 'de';
let drumIndex = 0;

function initDrumSelector() {
  const stage = document.getElementById('drum-stage');
  const viewport = document.getElementById('drum-viewport');
  const heading = document.getElementById('drum-active-heading');
  const desc = document.getElementById('drum-active-desc');

  const items = LEVELS.map((lvl) => ({
    level: lvl,
    label: `${lvl} · ${LEVEL_META[lvl].title.split('· ')[1]}`,
    tag: `${lvl} CEFR`,
  }));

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
  };

  const updateDrumTransforms = () => {
    const nodes = stage.querySelectorAll('.drum-item');
    nodes.forEach((node, i) => {
      const offset = i - drumIndex;
      const abs = Math.abs(offset);
      const angle = offset * -24;
      const y = offset * 68;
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
  };

  stage.addEventListener('click', (e) => {
    const btn = e.target.closest('.drum-item');
    if (!btn) return;
    const idx = Number(btn.dataset.didx);
    if (idx === drumIndex) {
      openArena(drumLang, LEVELS[drumIndex], 'book');
    } else {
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

// =========================================================================
// TELEMETRY & HUD UPDATES
// =========================================================================
function updateTelemetryUI() {
  const { current, next } = getRankInfo(state.xp);
  const hudRank = document.getElementById('hud-rank-name');
  const hudDot = document.getElementById('hud-rank-dot');
  const hudXp = document.getElementById('hud-xp');

  if (hudRank) hudRank.textContent = current.name;
  if (hudDot) hudDot.style.background = current.color;
  if (hudXp) hudXp.textContent = `${state.xp} XP`;

  const teleRank = document.getElementById('tele-rank');
  const teleNext = document.getElementById('tele-next-rank');
  const teleLearned = document.getElementById('tele-learned');
  const teleStreak = document.getElementById('tele-best-streak');
  const teleXp = document.getElementById('tele-xp');

  const totalWords = Object.values(LANGS).reduce(
    (sum, l) => sum + LEVELS.reduce((s, lv) => s + (l.levels[lv]?.length || 0), 0),
    0
  );

  if (teleRank) {
    teleRank.textContent = current.name;
    teleRank.style.color = current.color;
  }
  if (teleNext) {
    teleNext.textContent = next
      ? `Sonraki rank: ${next.name} (${next.xp - state.xp} XP kaldı)`
      : 'Zirvedesin — Maksimum Rank!';
  }
  if (teleLearned) teleLearned.textContent = `${state.learned.length} / ${totalWords}`;
  if (teleStreak) teleStreak.textContent = `${state.bestStreak}x`;
  if (teleXp) teleXp.textContent = String(state.xp);

  // Per-language mastery bars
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

// =========================================================================
// GAME ARENA MODAL CONTROLLER
// =========================================================================
const fx = new FXBurst(document.getElementById('fx-canvas'));
const arenaModal = document.getElementById('arena-modal');
const arenaStage = document.getElementById('arena-stage');
let calloutTimer = 0;

function showCallout(msg, duration = 1500) {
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
  getDirection: () => currentDirection,
  callout: (msg) => showCallout(msg),
  onReward: (xp, wordId, x, y) => {
    const prevRank = getRankInfo(state.xp).current.name;
    sessionStreak++;
    const bonus = sessionStreak >= 5 ? 15 : sessionStreak >= 3 ? 5 : 0;
    const totalGain = xp + bonus;
    sessionXp += totalGain;
    state.xp += totalGain;
    if (sessionStreak > state.bestStreak) state.bestStreak = sessionStreak;
    if (wordId) {
      if (!state.learned.includes(wordId)) state.learned.push(wordId);
      const wIdx = state.weak.indexOf(wordId);
      if (wIdx !== -1) state.weak.splice(wIdx, 1);
    }
    saveState();
    updateTelemetryUI();
    updateWeakBadge();
    refreshDrumFn?.();

    document.getElementById('arena-streak').textContent = `${sessionStreak}x`;
    document.getElementById('arena-session-xp').textContent = `+${sessionXp}`;

    const accent = LANGS[currentLang].accent;
    fx.spawn(x, y, accent, sessionStreak >= 5 ? 42 : 24);
    sfx.success(sessionStreak);

    const newRank = getRankInfo(state.xp).current.name;
    if (newRank !== prevRank) {
      sfx.fanfare();
      showCallout(`RANK ATLADIN · ${newRank}!`);
    } else if (sessionStreak === 5) {
      showCallout('ACE KOMBO · 5x SERİ!');
    } else if (sessionStreak === 10) {
      showCallout('DURDURULAMAZ · 10x SERİ!');
    }
  },
  onMiss: (wordId) => {
    sessionStreak = 0;
    document.getElementById('arena-streak').textContent = '0x';
    if (wordId && !state.weak.includes(wordId)) {
      state.weak.push(wordId);
      saveState();
      updateWeakBadge();
    }
    sfx.error();
    arenaStage.classList.add('shake');
    setTimeout(() => arenaStage.classList.remove('shake'), 320);
  },
  onNextLevel: () => {
    weakOnlyMode = false;
    document.getElementById('arena-weak-toggle')?.classList.remove('is-active');
    const idx = LEVELS.indexOf(currentLevel);
    const nextLvl = LEVELS[(idx + 1) % LEVELS.length];
    currentLevel = nextLvl;
    document.getElementById('arena-level-select').value = currentLevel;
    playMaskTransition(`${LANGS[currentLang].native} // ${currentLevel}`, () => {
      launchActiveGame();
    });
  },
});

function getWeakWordsForLang(langCode) {
  const data = LANGS[langCode];
  if (!data) return [];
  const all = LEVELS.flatMap((lv) => data.levels[lv] || []);
  return all.filter((w) => state.weak.includes(w.id));
}

function updateWeakBadge() {
  const el = document.getElementById('arena-weak-count');
  if (el) el.textContent = String(getWeakWordsForLang(currentLang).length);
}

function launchActiveGame() {
  updateWeakBadge();
  const custom = weakOnlyMode ? getWeakWordsForLang(currentLang) : null;
  gameCtrl.launch(currentMode, LANGS[currentLang], weakOnlyMode ? 'ZAYIF' : currentLevel, custom);
}

// 3D Magnetic Spotlight Tilt on Bento & Telemetry Cards (0% idle cost)
function initMagneticCards() {
  if (window.matchMedia('(pointer: coarse)').matches) return;
  document.querySelectorAll('.bento-card, .tele-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      const rx = (0.5 - py) * 6;
      const ry = (px - 0.5) * 6;
      card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    });
    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });
}

function setThemeAccent(langCode) {
  const lang = LANGS[langCode];
  if (!lang) return;
  document.documentElement.style.setProperty('--accent-active', lang.accent);
  document.documentElement.style.setProperty('--accent-glow', lang.accentGlow || 'rgba(245,158,11,0.24)');
}

function openArena(langCode, level, mode = 'book') {
  currentLang = langCode;
  currentLevel = level;
  currentMode = mode;
  setThemeAccent(langCode);

  document.getElementById('arena-lang-select').value = currentLang;
  document.getElementById('arena-level-select').value = currentLevel;
  document.querySelectorAll('.mode-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.mode === currentMode);
  });

  closeMenu();
  closeSearch();

  playMaskTransition(`${LANGS[currentLang].native} · ${currentLevel}`, () => {
    setBackgroundPaused(true);
    arenaModal.classList.add('is-open');
    arenaModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    launchActiveGame();
  });
}

function closeArena() {
  playMaskTransition('LEXIMAKER // LOBBY', () => {
    gameCtrl.destroy();
    arenaModal.classList.remove('is-open');
    arenaModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    setBackgroundPaused(false);
    updateTelemetryUI();
    refreshDrumFn?.();
  });
}

// =========================================================================
// OVERLAY MENU & GLOBAL DICTIONARY SEARCH
// =========================================================================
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
            <strong>${w.word}</strong>
            ${w.translit ? `<small class="srow-translit">(${w.translit})</small>` : ''}
            <span class="srow-tr">— ${w.tr}</span>
          </div>
        </div>
        <div class="srow-actions">
          <button class="srow-speak" data-speak="${encodeURIComponent(w.word)}" data-slang="${lang.speechLang}">🔊</button>
          <span class="srow-go">OYNA →</span>
        </div>
      </div>
    `
    )
    .join('');
}

// =========================================================================
// BOOTSTRAP & EVENT WIRING
// =========================================================================
function boot() {
  runPreloader();
  initMagneticCursor();
  initMagneticCards();
  initFPSMeter();
  sfx.onVoiceWarning = (msg) => showCallout(msg, 3800);
  initFeatherCanvas(document.getElementById('hero-canvas'), { blades: 14, accentRGB: '245, 158, 11' });
  initFeatherCanvas(document.getElementById('footer-canvas'), { blades: 10, accentRGB: '56, 189, 248' });
  initPanelCanvases();
  refreshDrumFn = initDrumSelector();
  updateTelemetryUI();

  // Header controls
  menuTrigger.addEventListener('click', toggleMenu);
  document.getElementById('search-trigger').addEventListener('click', openSearch);
  document.getElementById('search-close').addEventListener('click', closeSearch);
  document.getElementById('rank-pill').addEventListener('click', () => {
    sfx.click();
    document.getElementById('telemetry').scrollIntoView({ behavior: 'smooth' });
  });

  document.getElementById('sound-toggle').addEventListener('click', () => {
    const on = sfx.toggle();
    document.getElementById('sound-label').textContent = on ? 'SFX ON' : 'SFX OFF';
  });

  // Hero actions
  document.getElementById('hero-quick-play').addEventListener('click', () => openArena('de', 'A1', 'book'));
  document.getElementById('hero-jump-drum').addEventListener('click', () => {
    sfx.click();
    document.getElementById('drum-section').scrollIntoView({ behavior: 'smooth' });
  });

  // Language Curtain Panel clicks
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

  // 2x2 Bento Minigame Cards
  document.querySelectorAll('[data-launch-mode]').forEach((el) => {
    el.addEventListener('click', () => {
      openArena(currentLang, currentLevel, el.dataset.launchMode);
    });
  });

  // Overlay Menu Links
  document.querySelectorAll('[data-jump-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openArena(btn.dataset.jumpLang, 'A1', 'book');
    });
  });
  document.getElementById('menu-open-drum').addEventListener('click', () => {
    closeMenu();
    document.getElementById('drum-section').scrollIntoView({ behavior: 'smooth' });
  });
  document.getElementById('menu-reset-progress').addEventListener('click', () => {
    if (confirm('Tüm XP, rank ve öğrenilen kelime ilerlemeni sıfırlamak istiyor musun?')) {
      state.xp = 0;
      state.bestStreak = 0;
      state.learned = [];
      state.weak = [];
      saveState();
      updateTelemetryUI();
      refreshDrumFn?.();
      closeMenu();
      showCallout('İLERLEME SIFIRLANDI');
    }
  });

  // Footer Random Portal
  document.getElementById('footer-random-portal').addEventListener('click', () => {
    const rLang = ['de', 'en', 'ru'][Math.floor(Math.random() * 3)];
    const rLvl = LEVELS[Math.floor(Math.random() * LEVELS.length)];
    const rMode = ['book', 'match', 'blitz', 'cipher', 'sentence', 'rain'][Math.floor(Math.random() * 6)];
    openArena(rLang, rLvl, rMode);
  });

  // Arena Topbar Controls
  document.getElementById('arena-close').addEventListener('click', closeArena);
  document.getElementById('arena-lang-select').addEventListener('change', (e) => {
    currentLang = e.target.value;
    setThemeAccent(currentLang);
    sfx.click();
    launchActiveGame();
  });
  document.getElementById('arena-level-select').addEventListener('change', (e) => {
    currentLevel = e.target.value;
    weakOnlyMode = false;
    document.getElementById('arena-weak-toggle')?.classList.remove('is-active');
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
  document.getElementById('arena-weak-toggle').addEventListener('click', (e) => {
    const btn = e.currentTarget;
    if (!weakOnlyMode && getWeakWordsForLang(currentLang).length === 0) {
      showCallout('BU DİLDE HENÜZ ZAYIF KELİME YOK!', 2200);
      return;
    }
    weakOnlyMode = !weakOnlyMode;
    btn.classList.toggle('is-active', weakOnlyMode);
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
    document.getElementById('arena-rate-label').textContent = rate < 0.8 ? '0.75x' : '1.0x';
  });

  // Search modal wiring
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
      sfx.speak(decodeURIComponent(spk.dataset.speak), spk.dataset.slang);
      return;
    }
    const row = e.target.closest('.search-row');
    if (row) {
      const [code, lvl] = row.dataset.sjump.split(':');
      openArena(code, lvl, 'book');
    }
  });

  // Global ESC key
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (searchModal.classList.contains('is-open')) closeSearch();
      else if (overlayMenu.classList.contains('is-open')) closeMenu();
      else if (arenaModal.classList.contains('is-open')) closeArena();
    }
  });
}

boot();
