// Authentic Minecraft Advancement / Trophy Engine (12 Unlockable Advancements)
// Persists inside state.advancements and triggers classic Minecraft top-right slide-in popups.

export const ADVANCEMENTS = [
  {
    id: 'first-word',
    icon: 'book',
    tier: 'task',
    title: 'İlk Yaprak',
    desc: 'İlk kelimeni ustalık listene kaydettin.',
    check: (st) => st.learned.length >= 1,
  },
  {
    id: 'combo-5',
    icon: 'sword',
    tier: 'goal',
    title: 'Büyülü Kombo (5x)',
    desc: 'Tek oturumda 5 arka arkaya doğru yaptın.',
    check: (st) => st.bestStreak >= 5,
  },
  {
    id: 'combo-10',
    icon: 'diamond',
    tier: 'challenge',
    title: 'Durdurulamaz (10x)',
    desc: 'Hiç hata yapmadan 10x seri yakaladın.',
    check: (st) => st.bestStreak >= 10,
  },
  {
    id: 'words-20',
    icon: 'emerald',
    tier: 'task',
    title: 'Köylü Tüccarı',
    desc: '20 farklı kelimede ustalaştın.',
    check: (st) => st.learned.length >= 20,
  },
  {
    id: 'words-60',
    icon: 'chest',
    tier: 'goal',
    title: 'Kütüphane Bekçisi',
    desc: '60 farklı kelimede ustalaştın.',
    check: (st) => st.learned.length >= 60,
  },
  {
    id: 'words-150',
    icon: 'lantern',
    tier: 'challenge',
    title: 'Büyük Bilge',
    desc: '150 kelimeyi hafızana kazıdın.',
    check: (st) => st.learned.length >= 150,
  },
  {
    id: 'polyglot',
    icon: 'compass',
    tier: 'goal',
    title: 'Üç Biyom Kaşifi',
    desc: 'Almanca, İngilizce ve Rusça’nın üçünden de kelime öğrendin.',
    check: (st) => {
      const hasDe = st.learned.some((id) => id.startsWith('de-'));
      const hasEn = st.learned.some((id) => id.startsWith('en-'));
      const hasRu = st.learned.some((id) => id.startsWith('ru-'));
      return hasDe && hasEn && hasRu;
    },
  },
  {
    id: 'multi-mode',
    icon: 'crafting',
    tier: 'task',
    title: 'Usta Zanaatkar',
    desc: 'Bir günde 3 farklı Minecraft mini oyunu oynadın.',
    check: (st) => (st.daily?.todayModes?.length || 0) >= 3,
  },
  {
    id: 'dragon-slayer',
    icon: 'dragon',
    tier: 'challenge',
    title: 'Ejderha Katili',
    desc: 'İlk CEFR Ejderha Sınavı mührünü kazandın.',
    check: (st) => Object.keys(st.bossSeals || {}).length >= 1,
  },
  {
    id: 'dragon-master',
    icon: 'dragon',
    tier: 'challenge',
    title: 'End Hükümdarı',
    desc: '3 farklı CEFR Ejderha mührü topladın.',
    check: (st) => Object.keys(st.bossSeals || {}).length >= 3,
  },
  {
    id: 'xp-500',
    icon: 'xpOrb',
    tier: 'goal',
    title: 'Büyü Masası Gücü',
    desc: 'Toplam 500 Zümrüt XP sınırını aştın.',
    check: (st) => (st.xp || 0) >= 500,
  },
  {
    id: 'c2-scholar',
    icon: 'quill',
    tier: 'challenge',
    title: 'Netherite Bilgesi',
    desc: 'C2 katmanından en az 5 kelime ustalaştın.',
    check: (st) => st.learned.filter((id) => id.includes('-c2-')).length >= 5,
  },
];

export function evaluateAdvancements(st) {
  if (!Array.isArray(st.advancements)) st.advancements = [];
  const unlockedNow = [];
  for (const adv of ADVANCEMENTS) {
    if (!st.advancements.includes(adv.id) && adv.check(st)) {
      st.advancements.push(adv.id);
      unlockedNow.push(adv);
    }
  }
  return unlockedNow;
}
