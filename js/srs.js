// LEXIMAKER Cognitive Engine:
// - Real SuperMemo SM-2 Spaced Repetition Scheduler (Anki-grade retention)
// - Daily Streak & 3 Daily Quests (Duolingo-grade habit loop, 0 paywalls)
// - CEFR Level Boss Mastery Seals (A1..C2 per language)
// - German Grammatical Gender Colorizer (der=Blue, die=Rose, das=Emerald)

const DAY_MS = 24 * 60 * 60 * 1000;

export function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function createDefaultState() {
  return {
    xp: 0,
    bestStreak: 0,
    learned: [],
    weak: [],
    srs: {}, // wordId -> { ease, interval, reps, due }
    bossSeals: {}, // 'de:A1' -> { bestPct, passedAt }
    advancements: [], // unlocked Minecraft advancement IDs
    customWords: [], // user-crafted custom vocabulary entries
    favorites: [], // bookmarked word IDs
    records: { bestMatchSec: null, bestTowerScore: 0 },
    prefs: { soundEnabled: true, speechRate: 1.0 },
    daily: {
      date: todayKey(),
      streakDays: 1,
      todayXp: 0,
      todayWords: 0,
      todayBestCombo: 0,
      todayModes: [],
      claimedQuests: [],
      history: {}, // 'YYYY-MM-DD' -> xp earned
    },
  };
}

export function normalizeState(raw) {
  const base = createDefaultState();
  if (!raw || typeof raw !== 'object') return base;
  const st = {
    xp: Number(raw.xp) || 0,
    bestStreak: Number(raw.bestStreak) || 0,
    learned: Array.isArray(raw.learned) ? raw.learned : [],
    weak: Array.isArray(raw.weak) ? raw.weak : [],
    srs: raw.srs && typeof raw.srs === 'object' ? raw.srs : {},
    bossSeals: raw.bossSeals && typeof raw.bossSeals === 'object' ? raw.bossSeals : {},
    advancements: Array.isArray(raw.advancements) ? raw.advancements : [],
    customWords: Array.isArray(raw.customWords) ? raw.customWords : [],
    favorites: Array.isArray(raw.favorites) ? raw.favorites : [],
    records: { ...base.records, ...(raw.records || {}) },
    prefs: { ...base.prefs, ...(raw.prefs || {}) },
    daily: { ...base.daily, ...(raw.daily || {}) },
  };
  syncDailyRollover(st);
  return st;
}

export function syncDailyRollover(st) {
  const today = todayKey();
  if (st.daily.date === today) {
    if (!st.daily.history || typeof st.daily.history !== 'object') st.daily.history = {};
    return;
  }

  const prev = new Date(st.daily.date + 'T00:00:00');
  const now = new Date(today + 'T00:00:00');
  const diffDays = Math.round((now - prev) / DAY_MS);

  if (!st.daily.history || typeof st.daily.history !== 'object') st.daily.history = {};
  if (st.daily.todayXp > 0) st.daily.history[st.daily.date] = st.daily.todayXp;

  st.daily.date = today;
  st.daily.streakDays = diffDays === 1 ? (st.daily.streakDays || 0) + 1 : 1;
  st.daily.todayXp = 0;
  st.daily.todayWords = 0;
  st.daily.todayBestCombo = 0;
  st.daily.todayModes = [];
  st.daily.claimedQuests = [];
}

// SuperMemo SM-2 algorithm
// quality: 1 = Again (reset), 3 = Hard, 4 = Good, 5 = Easy
export function reviewSM2(st, wordId, quality = 4) {
  if (!wordId) return null;
  const prev = st.srs[wordId] || { ease: 2.5, interval: 0, reps: 0, due: 0 };
  let { ease, interval, reps } = prev;

  if (quality < 3) {
    reps = 0;
    interval = 0; // due in 10 minutes
    ease = Math.max(1.3, ease - 0.2);
  } else {
    if (reps === 0) interval = quality === 5 ? 4 : 1;
    else if (reps === 1) interval = quality === 5 ? 8 : 6;
    else interval = Math.round(interval * ease * (quality === 3 ? 0.8 : quality === 5 ? 1.3 : 1));

    reps += 1;
    ease = Math.max(1.3, ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
  }

  const due = quality < 3 ? Date.now() + 10 * 60 * 1000 : Date.now() + interval * DAY_MS;
  const next = { ease: Number(ease.toFixed(2)), interval, reps, due };
  st.srs[wordId] = next;
  return next;
}

export function getDueWords(st, allWords) {
  const now = Date.now();
  return allWords.filter((w) => {
    const rec = st.srs[w.id];
    return rec && rec.due <= now;
  });
}

export function getWordStatus(st, wordId) {
  const rec = st.srs[wordId];
  if (st.weak.includes(wordId)) return { key: 'weak', label: 'ZAYIF' };
  if (!rec && !st.learned.includes(wordId)) return { key: 'new', label: 'YENİ' };
  if (rec && rec.reps >= 2 && rec.interval >= 6) return { key: 'mastered', label: 'USTA' };
  return { key: 'learning', label: 'ÖĞRENİLİYOR' };
}

export function getNextIntervalLabel(st, wordId, quality) {
  const prev = st.srs[wordId] || { ease: 2.5, interval: 0, reps: 0 };
  if (quality < 3) return '10 dk';
  let days = 1;
  if (prev.reps === 0) days = quality === 5 ? 4 : 1;
  else if (prev.reps === 1) days = quality === 5 ? 8 : 6;
  else days = Math.round(prev.interval * prev.ease * (quality === 3 ? 0.8 : quality === 5 ? 1.3 : 1));
  return `${Math.max(1, days)} gün`;
}

// 3 Daily Quests
export function evaluateQuests(st) {
  const quests = [
    {
      id: 'q-words',
      title: '5 Kelime Ustalaş',
      progress: Math.min(5, st.daily.todayWords),
      target: 5,
      rewardXp: 60,
    },
    {
      id: 'q-combo',
      title: '5x Seri Kombo Yakala',
      progress: Math.min(5, st.daily.todayBestCombo),
      target: 5,
      rewardXp: 80,
    },
    {
      id: 'q-modes',
      title: '2 Farklı Mini Oyun Oyna',
      progress: Math.min(2, st.daily.todayModes.length),
      target: 2,
      rewardXp: 75,
    },
  ];

  const newlyCompleted = [];
  for (const q of quests) {
    if (q.progress >= q.target && !st.daily.claimedQuests.includes(q.id)) {
      st.daily.claimedQuests.push(q.id);
      st.xp += q.rewardXp;
      st.daily.todayXp += q.rewardXp;
      newlyCompleted.push(q);
    }
  }
  return { quests, newlyCompleted };
}

export function recordDailyXp(st, amount) {
  syncDailyRollover(st);
  st.daily.todayXp = (st.daily.todayXp || 0) + amount;
  if (!st.daily.history || typeof st.daily.history !== 'object') st.daily.history = {};
  st.daily.history[st.daily.date] = st.daily.todayXp;
}

export function getLast7DaysHeatmap(st) {
  const days = [];
  const now = new Date();
  const labels = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * DAY_MS);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const xp = key === st.daily.date ? (st.daily.todayXp || 0) : (st.daily.history?.[key] || 0);
    const level = xp >= 200 ? 4 : xp >= 100 ? 3 : xp >= 40 ? 2 : xp > 0 ? 1 : 0;
    days.push({ key, label: labels[d.getDay()], xp, level });
  }
  return days;
}

// German Grammatical Gender Colorizer (der=Blue, die=Rose, das=Emerald)
export function formatWordHTML(word = '', langCode = '') {
  const safe = String(word)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
  if (langCode !== 'de') return safe;
  return safe
    .replace(/^der\s+/i, '<span class="art-der">der</span> ')
    .replace(/^die\s+/i, '<span class="art-die">die</span> ')
    .replace(/^das\s+/i, '<span class="art-das">das</span> ');
}
