// 10 Authentic Minecraft Anti-Slop Minigame & Exam Engines
// Every game has a distinct Minecraft mechanical identity, crisp 16x16 pixel sprites,
// unified stone/deepslate HUD, consistent controls, and meaningful audio/visual feedback.

import { sfx } from './audio.js';
import { formatWordHTML } from './srs.js';
import { sprite } from './mc-sprites.js';
import { BookEngine } from './book-engine.js';

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function editDistance(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

function scrambleReveal(el, finalHTML, plainText) {
  if (!el) return;
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜЖДФЯ0123456789';
  let frame = 0;
  const total = 12;
  const step = () => {
    frame++;
    if (frame >= total) {
      el.innerHTML = finalHTML;
      return;
    }
    const revealed = Math.floor((frame / total) * plainText.length);
    let out = '';
    for (let i = 0; i < plainText.length; i++) {
      if (plainText[i] === ' ') out += ' ';
      else if (i < revealed) out += plainText[i];
      else out += glyphs[Math.floor(Math.random() * glyphs.length)];
    }
    el.textContent = out;
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function renderPixelHearts(current, max = 3) {
  return Array.from({ length: max }, (_, i) => (i < current ? sprite('heart', 'px-heart') : sprite('heartEmpty', 'px-heart'))).join('');
}

export class GameController {
  constructor(stageEl, callbacks) {
    this.stage = stageEl;
    this.cb = callbacks;
    this.bookEngine = new BookEngine(stageEl, callbacks);
    this.cleanup = null;
  }

  destroy() {
    this.bookEngine.destroy();
    if (this.cleanup) {
      this.cleanup();
      this.cleanup = null;
    }
    this.stage.innerHTML = '';
  }

  launch(mode, langData, level, customWords = null) {
    this.destroy();
    const words = customWords && customWords.length ? customWords : (langData.levels[level] || []);
    if (!words.length) {
      this.stage.innerHTML = `
        <div class="mc-panel result-panel">
          <div class="result-icon">${sprite('chest', 'px-lg')}</div>
          <span class="mc-tag">SANDIK BOŞ</span>
          <h2>KELİME BULUNAMADI</h2>
          <p>Bu filtrede henüz kelime yok. Başka bir CEFR katmanı seç veya oynadıkça zayıf/SM-2 kelimelerin buraya dolsun.</p>
        </div>`;
      return;
    }
    if (mode === 'book') this.bookEngine.mount(langData, level, words);
    else if (mode === 'match') this._renderCraftMatch(langData, level, words);
    else if (mode === 'blitz') this._startArenaDuelWithBrief(langData, level, words);
    else if (mode === 'cipher') this._renderAnvilCipher(langData, level, words);
    else if (mode === 'sentence') this._renderOakSignSentence(langData, level, words);
    else if (mode === 'rain') this._startArcherTowerWithBrief(langData, level, words);
    else if (mode === 'listen') this._renderJukeboxListen(langData, level, words);
    else if (mode === 'boss') this._startDragonBossWithBrief(langData, level, words);
    else if (mode === 'type') this._renderQuillType(langData, level, words);
    else if (mode === 'memory') this._renderChestMemory(langData, level, words);
  }

  // Unified Start Briefing Screen for timed / high-stakes modes
  _renderBriefing({ icon, tag, title, desc, controls, onStart, secondary }) {
    this.stage.innerHTML = `
      <div class="mc-panel result-panel briefing-panel">
        <div class="result-icon">${sprite(icon, 'px-lg')}</div>
        <span class="mc-tag">${tag}</span>
        <h2>${title}</h2>
        <p>${desc}</p>
        <div class="briefing-keys">${controls}</div>
        <div class="result-actions">
          <button class="mc-btn mc-btn-emerald mc-btn-lg" id="briefing-start">BAŞLAT (ENTER) →</button>
          ${secondary ? `<button class="mc-btn mc-btn-lg" id="briefing-secondary">${secondary.label}</button>` : ''}
        </div>
      </div>
    `;
    const go = () => {
      window.removeEventListener('keydown', onBriefKey);
      sfx.click();
      onStart();
    };
    const onBriefKey = (e) => {
      if (e.target?.matches?.('input, select, textarea')) return;
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        go();
      }
    };
    document.getElementById('briefing-start').addEventListener('click', go);
    if (secondary) {
      document.getElementById('briefing-secondary')?.addEventListener('click', () => {
        window.removeEventListener('keydown', onBriefKey);
        sfx.click();
        secondary.onClick();
      });
    }
    window.addEventListener('keydown', onBriefKey);
    this.cleanup = () => window.removeEventListener('keydown', onBriefKey);
  }

  // =========================================================================
  // 02. ÇALIŞMA MASASI (Crafting Inventory Match Matrix + Enchantment Beam)
  // =========================================================================
  _renderCraftMatch(langData, level, words) {
    let round = 1;
    let timerInt = null;

    const startRound = () => {
      if (timerInt) clearInterval(timerInt);
      const pairCount = Math.min(6, words.length);
      const picked = shuffle(words).slice(0, pairCount);
      const cards = shuffle([
        ...picked.map((w) => ({
          pairId: w.id,
          side: 'src',
          html: formatWordHTML(w.word, langData.code),
          sub: w.translit || langData.native,
        })),
        ...picked.map((w) => ({
          pairId: w.id,
          side: 'tr',
          html: escapeHtml(w.tr),
          sub: 'TÜRKÇE',
        })),
      ]);

      let selected = null;
      let matchedCount = 0;
      let elapsed = 0;
      let locked = false;

      const bestSec = this.cb.getState?.()?.records?.bestMatchSec;
      this.stage.innerHTML = `
        <div class="mc-game-shell mc-match-shell">
          <div class="mc-game-hud">
            <span class="mc-tag">${sprite('crafting')} ÇALIŞMA MASASI · TUR ${round} · ${langData.native} ${level}</span>
            <span class="mc-clock" id="match-timer">00.0s</span>
            <div class="hud-inline-btns">
              ${bestSec ? `<span class="mc-tag">REKOR: ${bestSec.toFixed(1)}s</span>` : ''}
              <span class="mc-tag" id="match-left">${pairCount} TARİF</span>
              <button class="mc-btn mc-btn-sm" id="match-restart">↻ YENİDEN</button>
            </div>
          </div>

          <div class="mc-craft-output" id="craft-output">
            <span class="mc-tag">SON ÜRETİM:</span>
            <strong id="craft-output-text">İki eşleşen bloğu seçip zümrüt bağıyla birleştir</strong>
          </div>

          <div class="mc-inventory-frame">
            <svg class="tether-svg" id="match-tether-svg"></svg>
            <div class="mc-slot-grid" id="match-grid">
              ${cards
                .map(
                  (c, i) => `
                <button class="mc-slot-card side-${c.side}" data-idx="${i}">
                  <span class="slot-kicker">${escapeHtml(c.sub)}</span>
                  <strong class="slot-word">${c.html}</strong>
                </button>`
                )
                .join('')}
            </div>
          </div>
        </div>
      `;

      const startTs = performance.now();
      document.getElementById('match-restart')?.addEventListener('click', () => {
        sfx.click();
        startRound();
      });
      timerInt = setInterval(() => {
        elapsed = (performance.now() - startTs) / 1000;
        const el = document.getElementById('match-timer');
        if (el) el.textContent = elapsed.toFixed(1) + 's';
      }, 100);

      const fireLink = (elA, elB) => {
        const svg = document.getElementById('match-tether-svg');
        if (!svg) return;
        const sr = svg.getBoundingClientRect();
        const a = elA.getBoundingClientRect();
        const b = elB.getBoundingClientRect();
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        const x1 = a.left + a.width / 2 - sr.left;
        const y1 = a.top + a.height / 2 - sr.top;
        const x2 = b.left + b.width / 2 - sr.left;
        const y2 = b.top + b.height / 2 - sr.top;
        line.setAttribute('x1', x1);
        line.setAttribute('y1', y1);
        line.setAttribute('x2', x2);
        line.setAttribute('y2', y2);
        line.setAttribute('class', 'tether-beam');
        svg.appendChild(line);
        setTimeout(() => line.remove(), 400);

        const frame = svg.parentElement;
        if (frame) {
          const pop = document.createElement('div');
          pop.className = 'float-xp';
          pop.textContent = '+30 XP';
          pop.style.left = `${(x1 + x2) / 2}px`;
          pop.style.top = `${(y1 + y2) / 2}px`;
          frame.appendChild(pop);
          setTimeout(() => pop.remove(), 680);
        }
      };

      document.getElementById('match-grid').addEventListener('click', (e) => {
        const btn = e.target.closest('.mc-slot-card');
        if (!btn || locked || btn.classList.contains('is-matched')) return;

        const card = cards[Number(btn.dataset.idx)];
        if (selected && selected.btn === btn) {
          btn.classList.remove('is-selected');
          selected = null;
          sfx.tick(460);
          return;
        }

        sfx.tick(640);
        btn.classList.add('is-selected');
        if (!selected) {
          selected = { btn, card };
          return;
        }

        if (selected.card.pairId === card.pairId && selected.card.side !== card.side) {
          const prevBtn = selected.btn;
          fireLink(prevBtn, btn);
          const outEl = document.getElementById('craft-output-text');
          if (outEl) {
            const pairWord = picked.find((w) => w.id === card.pairId);
            if (pairWord) outEl.innerHTML = `${formatWordHTML(pairWord.word, langData.code)} <span class="craft-arrow">→</span> ${escapeHtml(pairWord.tr)}`;
          }
          prevBtn.classList.remove('is-selected');
          btn.classList.remove('is-selected');
          prevBtn.classList.add('is-matched');
          btn.classList.add('is-matched');
          selected = null;
          matchedCount++;

          const rect = btn.getBoundingClientRect();
          this.cb.onReward(30, card.pairId, rect.left + rect.width / 2, rect.top + rect.height / 2, 4);
          const leftEl = document.getElementById('match-left');
          if (leftEl) leftEl.textContent = `${pairCount - matchedCount} TARİF KALDI`;

          if (matchedCount === pairCount) {
            clearInterval(timerInt);
            sfx.fanfare();
            const isNewBest = this.cb.onRecordMatch?.(elapsed);
            const bestNow = this.cb.getState?.()?.records?.bestMatchSec;
            this.cb.callout(isNewBest ? `YENİ REKOR · ${elapsed.toFixed(1)}s!` : `ÜRETİM TAMAMLANDI · ${elapsed.toFixed(1)}s!`);
            setTimeout(() => {
              this.stage.innerHTML = `
                <div class="mc-panel result-panel">
                  <div class="result-icon">${sprite('crafting', 'px-lg')}</div>
                  <span class="mc-tag">${isNewBest ? 'YENİ KİŞİSEL REKOR!' : 'ÇALIŞMA MASASI TEMİZLENDİ'}</span>
                  <h2>${elapsed.toFixed(1)} SANİYE</h2>
                  <p>${langData.trName} ${level} seviyesinden ${pairCount} kelime tarifini birleştirdin.${bestNow ? ` En iyi süren: ${bestNow.toFixed(1)}s.` : ''}</p>
                  <div class="result-actions">
                    <button class="mc-btn mc-btn-emerald" id="match-again">YENİ TUR (+6 ÇİFT) →</button>
                    <button class="mc-btn" id="match-next-lvl">SONRAKİ KATMAN</button>
                  </div>
                </div>
              `;
              document.getElementById('match-again').addEventListener('click', () => {
                round++;
                startRound();
              });
              document.getElementById('match-next-lvl').addEventListener('click', () => this.cb.onNextLevel());
            }, 420);
          }
        } else {
          locked = true;
          const prevBtn = selected.btn;
          prevBtn.classList.add('is-wrong');
          btn.classList.add('is-wrong');
          this.cb.onMiss(card.pairId);
          setTimeout(() => {
            prevBtn.classList.remove('is-selected', 'is-wrong');
            btn.classList.remove('is-selected', 'is-wrong');
            selected = null;
            locked = false;
          }, 420);
        }
      });
    };

    this.cleanup = () => {
      if (timerInt) clearInterval(timerInt);
    };
    startRound();
  }

  // =========================================================================
  // 03. ARENA DÜELLOSU (PvP Reflex Duel + Segmented Minecraft Bossbar)
  // =========================================================================
  _renderArenaDuel(langData, level, words) {
    const totalQ = Math.min(10, words.length);
    const queue = shuffle(words).slice(0, totalQ);
    let qIdx = 0;
    let score = 0;
    let rafTimer = 0;
    let answered = false;
    const missedWords = [];
    const LIMIT_MS = 7500;

    const renderQuestion = () => {
      cancelAnimationFrame(rafTimer);
      if (qIdx >= queue.length) {
        sfx.fanfare();
        const pct = Math.round((score / totalQ) * 100);
        const missedHtml = missedWords.length
          ? `<div class="missed-review-box">
              <span class="mc-tag">KAÇIRILAN KELİMELER (${missedWords.length})</span>
              <div class="missed-review-list">${missedWords.map((w) => `<span class="missed-pill"><strong>${escapeHtml(w.word)}</strong> → ${escapeHtml(w.tr)}</span>`).join('')}</div>
            </div>`
          : '';
        this.stage.innerHTML = `
          <div class="mc-panel result-panel">
            <div class="result-icon">${sprite('sword', 'px-lg')}</div>
            <span class="mc-tag">ARENA DÜELLOSU BİTTİ · ${langData.native} ${level}</span>
            <h2>${score} / ${totalQ} (%${pct})</h2>
            <p>${pct >= 80 ? 'Kılıcın keskin! Bir üst CEFR katmanına geçmeye hazırsın.' : 'İyi savunma — kaçırdığın kelimeleri Hata Avı ile pekiştir.'}</p>
            ${missedHtml}
            <div class="result-actions">
              <button class="mc-btn mc-btn-emerald" id="blitz-replay">TEKRAR SAVAŞ ↻</button>
              ${missedWords.length ? `<button class="mc-btn" id="blitz-weak-hunt">HATA AVINA BAŞLA →</button>` : ''}
              <button class="mc-btn" id="blitz-next-lvl">SONRAKİ KATMAN →</button>
            </div>
          </div>
        `;
        document.getElementById('blitz-replay').addEventListener('click', () => this._renderArenaDuel(langData, level, words));
        document.getElementById('blitz-weak-hunt')?.addEventListener('click', () => this.cb.onPracticeWeak?.());
        document.getElementById('blitz-next-lvl').addEventListener('click', () => this.cb.onNextLevel());
        return;
      }

      answered = false;
      const reverse = this.cb.getDirection?.() === 'tr-to-target';
      const target = queue[qIdx];
      const poolAll = words.length >= 4 ? words : Object.values(langData.levels).flat();
      const distractors = shuffle(poolAll.filter((w) => w.id !== target.id)).slice(0, 3);
      const options = shuffle([target, ...distractors]);

      this.stage.innerHTML = `
        <div class="mc-game-shell mc-duel-shell">
          <div class="mc-game-hud">
            <span class="mc-tag">${sprite('sword')} TUR ${qIdx + 1} / ${totalQ} · ${reverse ? 'TR → ' + langData.native : langData.native + ' → TR'}</span>
            <span class="mc-clock" id="duel-sec">7.5s</span>
            ${!reverse ? `<button class="mc-btn mc-btn-sm" id="blitz-speak">${sprite('noteblock')} DİNLE</button>` : '<span class="mc-tag">1–4 KISAYOL</span>'}
          </div>

          <!-- Minecraft Segmented Bossbar Timer -->
          <div class="mc-bossbar-wrap duel-bar">
            <div class="mc-bossbar-fill" id="duel-bar"></div>
          </div>

          <div class="mc-panel duel-plaque">
            <span class="mc-badge">${escapeHtml(target.cat || level)}</span>
            <div class="duel-word" id="blitz-word-display">...</div>
            ${!reverse && target.translit ? `<div class="duel-translit">${escapeHtml(target.translit)}</div>` : ''}
          </div>

          <!-- 4 Hotbar Choice Slots -->
          <div class="mc-hotbar-choices" id="blitz-options">
            ${options
              .map(
                (opt, i) => `
              <button class="mc-choice-slot" data-id="${opt.id}" data-key="${i + 1}">
                <span class="slot-num">${i + 1}</span>
                <span class="slot-val">${reverse ? formatWordHTML(opt.word, langData.code) : escapeHtml(opt.tr)}</span>
              </button>`
              )
              .join('')}
          </div>
        </div>
      `;

      const wordEl = document.getElementById('blitz-word-display');
      const finalHtml = reverse ? escapeHtml(target.tr) : formatWordHTML(target.word, langData.code);
      scrambleReveal(wordEl, finalHtml, reverse ? target.tr : target.word);

      document.getElementById('blitz-speak')?.addEventListener('click', () => {
        sfx.speak(target.word, langData.speechLang, target.id);
      });

      const resolveAnswer = (chosenId, btnEl) => {
        if (answered) return;
        answered = true;
        cancelAnimationFrame(rafTimer);

        this.stage.querySelectorAll('.mc-choice-slot').forEach((b) => {
          if (b.dataset.id === target.id) b.classList.add('is-correct');
        });

        if (chosenId === target.id) {
          score++;
          const rect = btnEl ? btnEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0 };
          this.cb.onReward(35, target.id, rect.left + rect.width / 2, rect.top, 4);
        } else {
          if (btnEl) btnEl.classList.add('is-wrong');
          missedWords.push(target);
          this.cb.onMiss(target.id);
        }

        setTimeout(() => {
          qIdx++;
          renderQuestion();
        }, 720);
      };

      document.getElementById('blitz-options').addEventListener('click', (e) => {
        const btn = e.target.closest('.mc-choice-slot');
        if (!btn) return;
        resolveAnswer(btn.dataset.id, btn);
      });

      const start = performance.now();
      const bar = document.getElementById('duel-bar');
      const secEl = document.getElementById('duel-sec');
      const tick = (now) => {
        if (answered) return;
        const left = Math.max(0, 1 - (now - start) / LIMIT_MS);
        if (bar) bar.style.clipPath = `inset(0 ${((1 - left) * 100).toFixed(2)}% 0 0)`;
        if (secEl) secEl.textContent = ((left * LIMIT_MS) / 1000).toFixed(1) + 's';
        if (left <= 0) {
          resolveAnswer(null, null);
          return;
        }
        rafTimer = requestAnimationFrame(tick);
      };
      rafTimer = requestAnimationFrame(tick);
    };

    const onKey = (e) => {
      if (e.target?.matches?.('input, select, textarea')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        document.getElementById('sent-speak')?.click();
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        this.stage.querySelector(`.mc-choice-slot[data-key="${e.key}"]`)?.click();
      }
    };
    window.addEventListener('keydown', onKey);
    this.cleanup = () => {
      cancelAnimationFrame(rafTimer);
      window.removeEventListener('keydown', onKey);
    };
    renderQuestion();
  }

  _startArenaDuelWithBrief(langData, level, words) {
    this._renderBriefing({
      icon: 'sword',
      tag: `${langData.native} · ${level} · REFLEKS SAVAŞI`,
      title: 'ARENA DÜELLOSU',
      desc: '10 kelimede her soru için 7.5 saniyen var. Bossbar bitmeden doğru karşılığı seç veya aynı klavyede arkadaşınla 2P Bölünmüş Ekran Düellosu at!',
      controls: 'TEK OYUNCU: 1–4 · 2P DÜELLO: OYUNCU 1 [1–4] vs OYUNCU 2 [7–0]',
      onStart: () => this._renderArenaDuel(langData, level, words),
      secondary: {
        label: '2P YEREL DÜELLO (1–4 vs 7–0) →',
        onClick: () => this._renderArenaDuel2P(langData, level, words),
      },
    });
  }

  // =========================================================================
  // 03B. 2P YEREL BÖLÜNMÜŞ EKRAN ARENA DÜELLOSU (1–4 vs 7–0)
  // =========================================================================
  _renderArenaDuel2P(langData, level, words) {
    const totalQ = Math.min(10, words.length);
    const queue = shuffle(words).slice(0, totalQ);
    let qIdx = 0;
    let p1Score = 0;
    let p2Score = 0;
    let roundDone = false;
    let p1LockUntil = 0;
    let p2LockUntil = 0;
    const p2Keys = ['7', '8', '9', '0'];

    const renderRound = () => {
      if (qIdx >= queue.length) {
        sfx.fanfare();
        const winner =
          p1Score > p2Score
            ? 'OYUNCU 1 (ELMAS) KAZANDI!'
            : p2Score > p1Score
              ? 'OYUNCU 2 (ALTIN) KAZANDI!'
              : 'BERABERE · İKİ ŞÖVALYE DE EŞİT!';
        this.stage.innerHTML = `
          <div class="mc-panel result-panel">
            <div class="result-icon">${sprite(p1Score >= p2Score ? 'sword' : 'goldenSword', 'px-lg')}</div>
            <span class="mc-tag">2P ARENA DÜELLOSU BİTTİ · ${langData.native} ${level}</span>
            <h2>${winner}</h2>
            <p class="boss-score-big">P1 ${p1Score} — ${p2Score} P2</p>
            <div class="result-actions">
              <button class="mc-btn mc-btn-emerald" id="d2p-rematch">RÖVANŞ ↻</button>
              <button class="mc-btn" id="d2p-solo">TEK OYUNCUYA DÖN</button>
            </div>
          </div>
        `;
        document.getElementById('d2p-rematch').addEventListener('click', () => this._renderArenaDuel2P(langData, level, words));
        document.getElementById('d2p-solo').addEventListener('click', () => this._renderArenaDuel(langData, level, words));
        return;
      }

      roundDone = false;
      p1LockUntil = 0;
      p2LockUntil = 0;
      const reverse = this.cb.getDirection?.() === 'tr-to-target';
      const target = queue[qIdx];
      const poolAll = words.length >= 4 ? words : Object.values(langData.levels).flat();
      const distractors = shuffle(poolAll.filter((w) => w.id !== target.id)).slice(0, 3);
      const options = shuffle([target, ...distractors]);

      this.stage.innerHTML = `
        <div class="mc-game-shell mc-duel2p-shell">
          <div class="mc-game-hud">
            <span class="mc-tag">${sprite('sword')} P1: <strong id="p1-score-hud">${p1Score}</strong></span>
            <span class="mc-tag">2P TUR ${qIdx + 1} / ${totalQ}</span>
            <span class="mc-tag">${sprite('goldenSword')} P2: <strong id="p2-score-hud">${p2Score}</strong></span>
          </div>

          <div class="mc-panel duel-plaque duel2p-target">
            <span class="mc-badge">${escapeHtml(target.cat || level)}</span>
            <div class="duel-word">${reverse ? escapeHtml(target.tr) : formatWordHTML(target.word, langData.code)}</div>
            ${!reverse && target.translit ? `<div class="duel-translit">${escapeHtml(target.translit)}</div>` : ''}
          </div>

          <div class="duel2p-grid">
            <div class="mc-panel duel2p-side duel2p-p1" id="duel2p-p1">
              <div class="duel2p-head">
                <span class="mc-tag">${sprite('sword')} OYUNCU 1</span>
                <span class="mc-tag">TUŞLAR: 1–4</span>
              </div>
              <div class="duel2p-opts">
                ${options
                  .map(
                    (opt, i) => `
                  <button class="mc-choice-slot" data-player="1" data-id="${opt.id}" data-key="${i + 1}">
                    <span class="slot-num">${i + 1}</span>
                    <span class="slot-val">${reverse ? formatWordHTML(opt.word, langData.code) : escapeHtml(opt.tr)}</span>
                  </button>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="mc-panel duel2p-side duel2p-p2" id="duel2p-p2">
              <div class="duel2p-head">
                <span class="mc-tag">${sprite('goldenSword')} OYUNCU 2</span>
                <span class="mc-tag">TUŞLAR: 7–0</span>
              </div>
              <div class="duel2p-opts">
                ${options
                  .map(
                    (opt, i) => `
                  <button class="mc-choice-slot" data-player="2" data-id="${opt.id}" data-key="${p2Keys[i]}">
                    <span class="slot-num">${p2Keys[i]}</span>
                    <span class="slot-val">${reverse ? formatWordHTML(opt.word, langData.code) : escapeHtml(opt.tr)}</span>
                  </button>`
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </div>
      `;

      const handlePick = (player, chosenId, btnEl) => {
        if (roundDone) return;
        const now = performance.now();
        if (player === 1 && now < p1LockUntil) return;
        if (player === 2 && now < p2LockUntil) return;

        if (chosenId === target.id) {
          roundDone = true;
          if (player === 1) p1Score++;
          else p2Score++;
          btnEl?.classList.add('is-correct');
          const rect = btnEl ? btnEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0 };
          this.cb.onReward(30, target.id, rect.left + rect.width / 2, rect.top, 4);
          setTimeout(() => {
            qIdx++;
            renderRound();
          }, 680);
        } else {
          sfx.error();
          btnEl?.classList.add('is-wrong');
          const panel = document.getElementById(player === 1 ? 'duel2p-p1' : 'duel2p-p2');
          panel?.classList.add('is-locked-out');
          if (player === 1) p1LockUntil = now + 900;
          else p2LockUntil = now + 900;
          setTimeout(() => panel?.classList.remove('is-locked-out'), 900);
        }
      };

      this.stage.querySelector('.duel2p-grid')?.addEventListener('click', (e) => {
        const btn = e.target.closest('.mc-choice-slot');
        if (!btn) return;
        handlePick(Number(btn.dataset.player), btn.dataset.id, btn);
      });
    };

    const onKey = (e) => {
      if (e.target?.matches?.('input, select, textarea')) return;
      if (['1', '2', '3', '4'].includes(e.key)) {
        this.stage.querySelector(`.duel2p-p1 .mc-choice-slot[data-key="${e.key}"]`)?.click();
      } else if (p2Keys.includes(e.key)) {
        this.stage.querySelector(`.duel2p-p2 .mc-choice-slot[data-key="${e.key}"]`)?.click();
      }
    };
    window.addEventListener('keydown', onKey);
    this.cleanup = () => window.removeEventListener('keydown', onKey);
    renderRound();
  }

  // =========================================================================
  // 04. ÖRS ŞİFRESİ (Authentic Minecraft Anvil Forging Bench)
  // =========================================================================
  _renderAnvilCipher(langData, level, words) {
    const queue = shuffle(words).slice(0, Math.min(8, words.length));
    let idx = 0;
    let currentKeyHandler = null;

    const renderPuzzle = () => {
      if (idx >= queue.length) {
        currentKeyHandler = null;
        sfx.fanfare();
        this.stage.innerHTML = `
          <div class="mc-panel result-panel">
            <div class="result-icon">${sprite('anvil', 'px-lg')}</div>
            <span class="mc-tag">ÖRS DÖVME TAMAMLANDI · ${langData.native} ${level}</span>
            <h2>${queue.length} / ${queue.length} KELİME DÖVÜLDÜ</h2>
            <p>Harf sıralaması ve yazım refleksin kalıcı olarak işlendi.</p>
            <div class="result-actions">
              <button class="mc-btn mc-btn-emerald" id="cipher-replay">YENİ SET DÖV ↻</button>
              <button class="mc-btn" id="cipher-next-lvl">SONRAKİ KATMAN →</button>
            </div>
          </div>
        `;
        document.getElementById('cipher-replay').addEventListener('click', () => this._renderAnvilCipher(langData, level, words));
        document.getElementById('cipher-next-lvl').addEventListener('click', () => this.cb.onNextLevel());
        return;
      }

      const item = queue[idx];
      const answerStr = (item.bare || item.word).trim();
      const letters = Array.from(answerStr);
      let pool = shuffle(letters.map((ch, i) => ({ id: i, ch, used: false })));
      let picked = [];

      const paint = () => {
        this.stage.innerHTML = `
          <div class="mc-game-shell mc-anvil-shell">
            <div class="mc-game-hud">
              <span class="mc-tag">${sprite('anvil')} ÖRS ${idx + 1} / ${queue.length} · ${langData.native} ${level}</span>
              <div class="hud-inline-btns">
                <button class="mc-btn mc-btn-sm" id="cipher-hint">${sprite('lantern')} İPUCU HARF</button>
                <button class="mc-btn mc-btn-sm" id="cipher-speak">${sprite('noteblock')} DİNLE</button>
                <button class="mc-btn mc-btn-sm" id="cipher-clear">⌫ TEMİZLE</button>
              </div>
            </div>

            <div class="mc-panel anvil-bench" id="anvil-bench">
              <div class="anvil-header">
                <div class="anvil-sprite-box" id="anvil-sprite-box">${sprite('anvil', 'px-md')}</div>
                <div class="anvil-meaning">
                  <span class="mc-tag">İSİM ETİKETİ // TÜRKÇE ANLAMI</span>
                  <h3>${escapeHtml(item.tr)}</h3>
                  <p class="anvil-hint">
                    ${item.translit ? `<span class="mc-pill-tag">${escapeHtml(item.translit)}</span>` : ''}
                    ${escapeHtml(item.hint || '')}
                  </p>
                </div>
              </div>

              <div class="anvil-nametag-bar" id="cipher-slots">
                ${letters
                  .map((_, i) => {
                    const chosen = picked[i];
                    return `<button class="anvil-slot ${chosen ? 'filled' : ''}" data-slot="${i}">${chosen ? escapeHtml(chosen.ch) : ''}</button>`;
                  })
                  .join('')}
              </div>

              <div class="anvil-tile-tray" id="cipher-pool">
                ${pool
                  .map(
                    (tile) => `
                  <button class="mc-stone-tile ${tile.used ? 'is-used' : ''}" data-tid="${tile.id}" ${tile.used ? 'disabled' : ''}>
                    ${escapeHtml(tile.ch)}
                  </button>`
                  )
                  .join('')}
              </div>
            </div>
          </div>
        `;

        document.getElementById('cipher-pool').addEventListener('click', (e) => {
          const btn = e.target.closest('.mc-stone-tile');
          if (!btn) return;
          const tile = pool.find((t) => t.id === Number(btn.dataset.tid));
          if (!tile || tile.used) return;
          tile.used = true;
          picked.push(tile);
          sfx.tick(520 + picked.length * 42);
          checkComplete();
        });

        document.getElementById('cipher-slots').addEventListener('click', (e) => {
          const slotBtn = e.target.closest('.anvil-slot.filled');
          if (!slotBtn) return;
          const removed = picked.splice(Number(slotBtn.dataset.slot), 1)[0];
          if (removed) {
            removed.used = false;
            sfx.tick(360);
            paint();
          }
        });

        document.getElementById('cipher-clear').addEventListener('click', () => {
          pool.forEach((t) => (t.used = false));
          picked = [];
          sfx.click();
          paint();
        });

        document.getElementById('cipher-speak').addEventListener('click', () => {
          sfx.speak(item.word, langData.speechLang, item.id);
        });

        document.getElementById('cipher-hint').addEventListener('click', () => {
          const nextPos = picked.length;
          if (nextPos >= letters.length) return;
          const matchTile = pool.find((t) => !t.used && t.ch === letters[nextPos]);
          if (matchTile) {
            matchTile.used = true;
            picked.push(matchTile);
            sfx.noteBlock(680);
            checkComplete();
          }
        });
      };

      const checkComplete = () => {
        if (picked.length < letters.length) {
          paint();
          return;
        }
        const attempt = picked.map((t) => t.ch).join('');
        if (attempt.toLowerCase() === answerStr.toLowerCase()) {
          paint();
          const slotsEl = document.getElementById('cipher-slots');
          if (slotsEl) slotsEl.classList.add('is-solved');
          document.getElementById('anvil-sprite-box')?.classList.add('anvil-struck');
          sfx.anvil();
          const rect = slotsEl ? slotsEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0 };
          this.cb.onReward(45, item.id, rect.left + rect.width / 2, rect.top, 5);
          setTimeout(() => {
            idx++;
            renderPuzzle();
          }, 760);
        } else {
          paint();
          document.getElementById('cipher-slots')?.classList.add('is-wrong');
          this.cb.onMiss(item.id);
          setTimeout(() => {
            pool.forEach((t) => (t.used = false));
            picked = [];
            paint();
          }, 520);
        }
      };

      currentKeyHandler = (e) => {
        if (e.key === 'Backspace') {
          if (!picked.length) return;
          e.preventDefault();
          const last = picked.pop();
          last.used = false;
          sfx.tick(380);
          paint();
          return;
        }
        if (e.key.length === 1) {
          const ch = e.key.toLowerCase();
          const tile = pool.find((t) => !t.used && t.ch.toLowerCase() === ch);
          if (tile) {
            e.preventDefault();
            tile.used = true;
            picked.push(tile);
            sfx.tick(480 + picked.length * 42);
            checkComplete();
          }
        }
      };
      paint();
    };

    const onCipherKey = (e) => {
      if (e.target?.matches?.('input, select, textarea') || e.altKey || e.ctrlKey || e.metaKey) return;
      if (currentKeyHandler) currentKeyHandler(e);
    };
    window.addEventListener('keydown', onCipherKey);
    this.cleanup = () => window.removeEventListener('keydown', onCipherKey);
    renderPuzzle();
  }

  // =========================================================================
  // 05. TABELA MİMARI (Minecraft Hanging Oak Sign Sentence Cloze)
  // =========================================================================
  _renderOakSignSentence(langData, level, words) {
    const queue = shuffle(words).slice(0, Math.min(8, words.length));
    let idx = 0;
    let score = 0;
    let locked = false;
    const missedWords = [];

    const renderStep = () => {
      if (idx >= queue.length) {
        sfx.fanfare();
        const missedHtml = missedWords.length
          ? `<div class="missed-review-box">
              <span class="mc-tag">KAÇIRILAN KELİMELER (${missedWords.length})</span>
              <div class="missed-review-list">${missedWords.map((w) => `<span class="missed-pill"><strong>${escapeHtml(w.word)}</strong> → ${escapeHtml(w.tr)}</span>`).join('')}</div>
            </div>`
          : '';
        this.stage.innerHTML = `
          <div class="mc-panel result-panel">
            <div class="result-icon">${sprite('sign', 'px-lg')}</div>
            <span class="mc-tag">TABELA MİMARI BİTTİ · ${langData.native} ${level}</span>
            <h2>${score} / ${queue.length}</h2>
            <p>Kelimeleri gerçek cümle bağlamında tahtaya doğru kazıdın.</p>
            ${missedHtml}
            <div class="result-actions">
              <button class="mc-btn mc-btn-emerald" id="sent-replay">YENİ TABELALAR ↻</button>
              ${missedWords.length ? `<button class="mc-btn" id="sent-weak-hunt">HATA AVINA BAŞLA →</button>` : ''}
              <button class="mc-btn" id="sent-next">SONRAKİ KATMAN →</button>
            </div>
          </div>
        `;
        document.getElementById('sent-replay').addEventListener('click', () => this._renderOakSignSentence(langData, level, words));
        document.getElementById('sent-weak-hunt')?.addEventListener('click', () => this.cb.onPracticeWeak?.());
        document.getElementById('sent-next').addEventListener('click', () => this.cb.onNextLevel());
        return;
      }

      locked = false;
      const item = queue[idx];
      const poolAll = words.length >= 4 ? words : Object.values(langData.levels).flat();
      const distractors = shuffle(poolAll.filter((w) => w.id !== item.id)).slice(0, 3);
      const options = shuffle([item, ...distractors]);

      const bareClean = (item.bare || item.word).trim();
      const tryLengths = [
        Math.max(4, Math.floor(bareClean.length * 0.72)),
        Math.max(3, Math.floor(bareClean.length * 0.5)),
        3,
      ];
      let maskedEx = null;
      for (const len of tryLengths) {
        const stem = bareClean.slice(0, len);
        const re = new RegExp(`(${escapeRegex(stem)}[^\\s.,!?"]*)`, 'i');
        if (re.test(item.ex)) {
          maskedEx = escapeHtml(item.ex).replace(re, '<span class="sign-blank" id="cloze-blank">______</span>');
          break;
        }
      }
      if (!maskedEx) {
        maskedEx = `${escapeHtml(item.ex)} <span class="sign-blank" id="cloze-blank">______</span>`;
      }

      this.stage.innerHTML = `
        <div class="mc-game-shell mc-sign-shell">
          <div class="mc-game-hud">
            <span class="mc-tag">${sprite('sign')} TABELA ${idx + 1} / ${queue.length} · ${langData.native} ${level}</span>
            <button class="mc-btn mc-btn-sm" id="sent-speak">${sprite('noteblock')} CÜMLEYİ DİNLE</button>
          </div>

          <div class="oak-chains" aria-hidden="true"><span></span><span></span></div>
          <div class="mc-oak-sign">
            <div class="oak-sign-target">${maskedEx}</div>
            <div class="oak-sign-tr">“${escapeHtml(item.exTr)}”</div>
          </div>

          <div class="mc-hotbar-choices" id="sent-options">
            ${options
              .map(
                (opt, i) => `
              <button class="mc-choice-slot" data-id="${opt.id}" data-key="${i + 1}">
                <span class="slot-num">${i + 1}</span>
                <span class="slot-val">${formatWordHTML(opt.word, langData.code)}${opt.translit ? ` <small class="opt-sub">(${escapeHtml(opt.translit)})</small>` : ''}</span>
              </button>`
              )
              .join('')}
          </div>
        </div>
      `;

      document.getElementById('sent-speak').addEventListener('click', () => {
        sfx.speakExample(item.ex, langData.speechLang, item.id);
      });

      document.getElementById('sent-options').addEventListener('click', (e) => {
        const btn = e.target.closest('.mc-choice-slot');
        if (!btn || locked) return;
        locked = true;

        this.stage.querySelectorAll('.mc-choice-slot').forEach((b) => {
          if (b.dataset.id === item.id) b.classList.add('is-correct');
        });
        const blank = document.getElementById('cloze-blank');
        if (blank) {
          blank.textContent = item.bare || item.word;
          blank.classList.add('is-filled');
        }

        if (btn.dataset.id === item.id) {
          score++;
          const rect = btn.getBoundingClientRect();
          this.cb.onReward(40, item.id, rect.left + rect.width / 2, rect.top, 4);
          sfx.speakExample(item.ex, langData.speechLang, item.id);
        } else {
          btn.classList.add('is-wrong');
          missedWords.push(item);
          this.cb.onMiss(item.id);
        }

        setTimeout(() => {
          idx++;
          renderStep();
        }, 1250);
      });
    };

    const onKey = (e) => {
      if (e.target?.matches?.('input, select, textarea')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        document.getElementById('sent-speak')?.click();
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        this.stage.querySelector(`.mc-choice-slot[data-key="${e.key}"]`)?.click();
      }
    };
    window.addEventListener('keydown', onKey);
    this.cleanup = () => window.removeEventListener('keydown', onKey);
    renderStep();
  }

  // =========================================================================
  // 06. OKÇU KULESİ (Minecraft Night-Sky Watchtower Bow & Arrow Defense)
  // =========================================================================
  _renderArcherTower(langData, level, words) {
    let lives = 3;
    let cleared = 0;
    let wave = 1;
    let activeWord = null;
    let isGolden = false;
    let paused = false;
    let xPct = 50;
    let yPct = 0;
    let raf = 0;
    let lastTs = performance.now();
    let ended = false;
    const bestTower = this.cb.getState?.()?.records?.bestTowerScore || 0;
    const poolAll = words.length >= 4 ? words : Object.values(langData.levels).flat();

    this.stage.innerHTML = `
      <div class="mc-game-shell mc-tower-shell">
        <div class="mc-game-hud">
          <span class="mc-tag">${sprite('bow')} OKÇU KULESİ · DALGA <strong id="rain-wave">1</strong></span>
          <span class="mc-hearts" id="rain-lives">${renderPixelHearts(lives)}</span>
          <div class="hud-inline-btns">
            <span class="mc-tag">VURULAN: <strong id="rain-score">0</strong>${bestTower ? ` · REKOR: ${bestTower}` : ''}</span>
            <button class="mc-btn mc-btn-sm" id="rain-pause">❚❚ DURAKLAT (P)</button>
          </div>
        </div>

        <div class="mc-night-sky" id="rain-sky">
          <div class="mc-pixel-stars" aria-hidden="true"></div>
          <div class="mc-pixel-clouds" aria-hidden="true"><i></i><i></i></div>
          <div class="mc-pixel-moon" aria-hidden="true"></div>
          <div class="mc-damage-flash" id="rain-dmg-flash" aria-hidden="true"></div>
          <svg class="tether-svg" id="rain-laser-svg"></svg>
          <div class="mc-falling-block" id="rain-drop">
            <span class="drop-word" id="drop-word">...</span>
            <span class="drop-translit" id="drop-translit"></span>
          </div>
          <div class="mc-parapet" aria-hidden="true">
            <div class="mc-bow-turret" id="mc-bow-turret">${sprite('bow', 'px-md')}</div>
          </div>
        </div>

        <div class="mc-hotbar-choices" id="rain-controls"></div>
      </div>
    `;

    const skyEl = document.getElementById('rain-sky');
    const dropEl = document.getElementById('rain-drop');
    const dropWordEl = document.getElementById('drop-word');
    const dropTranslitEl = document.getElementById('drop-translit');
    const controlsEl = document.getElementById('rain-controls');

    const fireArrow = (xpGain) => {
      const svg = document.getElementById('rain-laser-svg');
      if (!svg) return;
      const sr = svg.getBoundingClientRect();
      const dr = dropEl.getBoundingClientRect();
      const tx = dr.left + dr.width / 2 - sr.left;
      const ty = dr.top + dr.height / 2 - sr.top;

      const sx = sr.width * 0.5;
      const sy = sr.height - 28;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', sx);
      line.setAttribute('y1', sy);
      line.setAttribute('x2', tx);
      line.setAttribute('y2', ty);
      line.setAttribute('class', 'arrow-streak');
      svg.appendChild(line);
      setTimeout(() => line.remove(), 300);

      // Authentic Flying Spectral Arrow Pixel Sprite
      const angle = (Math.atan2(ty - sy, tx - sx) * 180) / Math.PI + 45;
      const arrowEl = document.createElement('img');
      arrowEl.src = './assets/minecraft/textures/item/spectral_arrow.png';
      arrowEl.alt = '';
      arrowEl.className = 'mc-px mc-flying-arrow';
      arrowEl.style.left = `${sx}px`;
      arrowEl.style.top = `${sy}px`;
      arrowEl.style.transform = `translate(-50%, -50%) rotate(${angle.toFixed(1)}deg)`;
      skyEl.appendChild(arrowEl);
      requestAnimationFrame(() => {
        arrowEl.style.left = `${tx}px`;
        arrowEl.style.top = `${ty}px`;
        arrowEl.style.opacity = '0.2';
      });
      setTimeout(() => arrowEl.remove(), 260);

      const pop = document.createElement('div');
      pop.className = 'float-xp';
      pop.textContent = `+${xpGain} XP`;
      pop.style.left = `${tx}px`;
      pop.style.top = `${ty}px`;
      skyEl.appendChild(pop);
      setTimeout(() => pop.remove(), 700);
    };

    const spawnWord = () => {
      activeWord = words[Math.floor(Math.random() * words.length)];
      isGolden = lives < 3 && Math.random() < 0.25;
      yPct = 5;
      xPct = 18 + Math.random() * 64;
      dropEl.classList.toggle('is-golden', isGolden);
      dropEl.style.left = `${xPct}%`;
      dropEl.style.top = `${yPct}%`;
      dropWordEl.innerHTML = `${isGolden ? `<span class="gold-tag">${sprite('heart')} ALTIN ELMA (+1 CAN)</span>` : ''}${formatWordHTML(activeWord.word, langData.code)}`;
      dropTranslitEl.textContent = activeWord.translit || '';

      const distractors = shuffle(poolAll.filter((w) => w.id !== activeWord.id)).slice(0, 3);
      const opts = shuffle([activeWord, ...distractors]);
      controlsEl.innerHTML = opts
        .map(
          (o, i) => `
        <button class="mc-choice-slot" data-id="${o.id}" data-key="${i + 1}">
          <span class="slot-num">${i + 1}</span>
          <span class="slot-val">${escapeHtml(o.tr)}</span>
        </button>`
        )
        .join('');
    };

    const endGame = () => {
      ended = true;
      cancelAnimationFrame(raf);
      sfx.fanfare();
      const isNewRec = this.cb.onRecordTower?.(cleared);
      const bestNow = this.cb.getState?.()?.records?.bestTowerScore || cleared;
      this.stage.innerHTML = `
        <div class="mc-panel result-panel">
          <div class="result-icon">${sprite('bow', 'px-lg')}</div>
          <span class="mc-tag">${isNewRec ? 'YENİ KULE REKORU!' : `OKÇU KULESİ BİTTİ · DALGA ${wave}`}</span>
          <h2>${cleared} BLOK VURULDU</h2>
          <p>${cleared >= 12 ? 'Keskin nişancı! Kuleyi başarıyla savundun.' : 'İyi savunma — bir el daha atıp dalga rekorunu kır.'} (En yüksek skorun: ${bestNow})</p>
          <div class="result-actions">
            <button class="mc-btn mc-btn-emerald" id="rain-replay">TEKRAR SAVUN ↻</button>
            <button class="mc-btn" id="rain-next">SONRAKİ KATMAN →</button>
          </div>
        </div>
      `;
      document.getElementById('rain-replay').addEventListener('click', () => this._renderArcherTower(langData, level, words));
      document.getElementById('rain-next').addEventListener('click', () => this.cb.onNextLevel());
    };

    const togglePause = () => {
      if (ended) return;
      paused = !paused;
      const pBtn = document.getElementById('rain-pause');
      if (pBtn) pBtn.textContent = paused ? '▶ DEVAM ET (P)' : '❚❚ DURAKLAT (P)';
      if (!paused) lastTs = performance.now();
      sfx.click();
    };
    document.getElementById('rain-pause')?.addEventListener('click', togglePause);

    controlsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.mc-choice-slot');
      if (!btn || ended || paused || !activeWord) return;

      if (btn.dataset.id === activeWord.id) {
        cleared++;
        wave = 1 + Math.floor(cleared / 5);
        document.getElementById('rain-score').textContent = String(cleared);
        document.getElementById('rain-wave').textContent = String(wave);
        if (isGolden && lives < 3) {
          lives = Math.min(3, lives + 1);
          document.getElementById('rain-lives').innerHTML = renderPixelHearts(lives);
          sfx.fanfare();
          this.cb.callout('ALTIN ELMA · +1 CAN KAZANILDI!');
        }
        const gain = (isGolden ? 55 : 30) + wave * 5;
        sfx.bow();
        const turret = document.getElementById('mc-bow-turret');
        if (turret) {
          turret.classList.remove('recoil');
          void turret.offsetWidth;
          turret.classList.add('recoil');
        }
        fireArrow(gain);
        const rect = dropEl.getBoundingClientRect();
        this.cb.onReward(gain, activeWord.id, rect.left + rect.width / 2, rect.top + rect.height / 2, 4);
        spawnWord();
      } else {
        btn.classList.add('is-wrong');
        this.cb.onMiss(activeWord.id);
        yPct = Math.min(76, yPct + 12);
      }
    });

    const loop = (now) => {
      if (ended) return;
      if (!paused) {
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        yPct += (10 + wave * 2.2) * dt;
        dropEl.style.top = `${yPct}%`;
        if (yPct >= 78) {
          lives--;
          document.getElementById('rain-lives').innerHTML = renderPixelHearts(lives);
          const dmg = document.getElementById('rain-dmg-flash');
          if (dmg) {
            dmg.classList.remove('hit');
            void dmg.offsetWidth;
            dmg.classList.add('hit');
          }
          this.cb.onMiss(activeWord?.id);
          if (lives <= 0) {
            endGame();
            return;
          }
          spawnWord();
        }
      } else {
        lastTs = now;
      }
      raf = requestAnimationFrame(loop);
    };

    const onKey = (e) => {
      if (e.target?.matches?.('input, select, textarea')) return;
      if (e.key.toLowerCase() === 'p') {
        e.preventDefault();
        togglePause();
        return;
      }
      if (!paused && ['1', '2', '3', '4'].includes(e.key)) {
        controlsEl.querySelector(`.mc-choice-slot[data-key="${e.key}"]`)?.click();
      }
    };
    window.addEventListener('keydown', onKey);
    this.cleanup = () => {
      ended = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
    };
    spawnWord();
    raf = requestAnimationFrame(loop);
  }

  _startArcherTowerWithBrief(langData, level, words) {
    this._renderBriefing({
      icon: 'bow',
      tag: `${langData.native} · ${level} · GECE SAVUNMASI`,
      title: 'OKÇU KULESİ',
      desc: 'Gece göğünden düşen kelime blokları taş surlara ulaşmadan doğru Türkçesini vur. 3 piksel kalbin var; her 5 vuruşta dalga hızlanır.',
      controls: 'KONTROL: 1–4 KLAVYE VEYA TIKLA',
      onStart: () => this._renderArcherTower(langData, level, words),
    });
  }

  // =========================================================================
  // 07. MÜZİK KUTUSU (Minecraft Jukebox + Floating Pixel Notes Canvas)
  // =========================================================================
  _renderJukeboxListen(langData, level, words) {
    const queue = shuffle(words).slice(0, Math.min(10, words.length));
    let idx = 0;
    let score = 0;
    let locked = false;
    let noteRaf = 0;
    const notes = [];
    const missedWords = [];

    const renderStep = () => {
      cancelAnimationFrame(noteRaf);
      if (idx >= queue.length) {
        sfx.fanfare();
        const missedHtml = missedWords.length
          ? `<div class="missed-review-box">
              <span class="mc-tag">KAÇIRILAN KELİMELER (${missedWords.length})</span>
              <div class="missed-review-list">${missedWords.map((w) => `<span class="missed-pill"><strong>${escapeHtml(w.word)}</strong> → ${escapeHtml(w.tr)}</span>`).join('')}</div>
            </div>`
          : '';
        this.stage.innerHTML = `
          <div class="mc-panel result-panel">
            <div class="result-icon">${sprite('jukebox', 'px-lg')}</div>
            <span class="mc-tag">MÜZİK KUTUSU BİTTİ · ${langData.native} ${level}</span>
            <h2>${score} / ${queue.length}</h2>
            <p>Yazı görmeden sadece ana dil telaffuzuyla kulak refleksini geliştirdin.</p>
            ${missedHtml}
            <div class="result-actions">
              <button class="mc-btn mc-btn-emerald" id="listen-replay">TEKRAR DİNLE ↻</button>
              ${missedWords.length ? `<button class="mc-btn" id="listen-weak-hunt">HATA AVINA BAŞLA →</button>` : ''}
              <button class="mc-btn" id="listen-next">SONRAKİ KATMAN →</button>
            </div>
          </div>
        `;
        document.getElementById('listen-replay').addEventListener('click', () => this._renderJukeboxListen(langData, level, words));
        document.getElementById('listen-weak-hunt')?.addEventListener('click', () => this.cb.onPracticeWeak?.());
        document.getElementById('listen-next').addEventListener('click', () => this.cb.onNextLevel());
        return;
      }

      locked = false;
      const item = queue[idx];
      const poolAll = words.length >= 4 ? words : Object.values(langData.levels).flat();
      const distractors = shuffle(poolAll.filter((w) => w.id !== item.id)).slice(0, 3);
      const options = shuffle([item, ...distractors]);

      this.stage.innerHTML = `
        <div class="mc-game-shell mc-jukebox-shell">
          <div class="mc-game-hud">
            <span class="mc-tag">${sprite('jukebox')} PLAK ${idx + 1} / ${queue.length} · ${langData.native} ${level}</span>
            <span class="mc-tag">SPACE: TEKRAR ÇAL</span>
          </div>

          <div class="mc-panel jukebox-stage">
            <canvas id="jukebox-canvas" class="jukebox-canvas" width="280" height="120"></canvas>
            <button class="mc-btn mc-btn-emerald" id="listen-play-btn">${sprite('noteblock')} PLAĞI ÇAL & DİNLE</button>
            <div class="listen-reveal" id="listen-reveal">Yazı gizli — kulağınla yakala</div>
          </div>

          <div class="mc-hotbar-choices" id="listen-options">
            ${options
              .map(
                (opt, i) => `
              <button class="mc-choice-slot" data-id="${opt.id}" data-key="${i + 1}">
                <span class="slot-num">${i + 1}</span>
                <span class="slot-val">${escapeHtml(opt.tr)}</span>
              </button>`
              )
              .join('')}
          </div>
        </div>
      `;

      const jCanvas = document.getElementById('jukebox-canvas');
      const jCtx = jCanvas.getContext('2d');
      const noteColors = ['#34d399', '#4aedd9', '#facc15', '#c084fc', '#fb7185'];
      const discColors = { de: '#34d399', en: '#4aedd9', ru: '#f43f5e' };
      const discCol = discColors[langData.code] || '#34d399';
      let discSpin = 0;
      let discLift = 0;

      const emitNotes = () => {
        discLift = 1;
        for (let i = 0; i < 7; i++) {
          notes.push({
            x: 116 + Math.random() * 48,
            y: 66,
            vx: (Math.random() - 0.5) * 1.15,
            vy: -0.95 - Math.random() * 0.9,
            life: 1,
            double: i % 2 === 1,
            color: noteColors[Math.floor(Math.random() * noteColors.length)],
          });
        }
      };

      const drawJukebox = () => {
        jCtx.clearRect(0, 0, 280, 120);
        discSpin += 0.08 + discLift * 0.16;
        discLift *= 0.96;

        // Spinning Pixel Music Disc hovering into Jukebox slot
        const discY = 48 - discLift * 22;
        jCtx.save();
        jCtx.translate(140, discY);
        jCtx.rotate(discSpin);
        jCtx.fillStyle = '#18181b';
        jCtx.fillRect(-16, -16, 32, 32);
        jCtx.fillStyle = discCol;
        jCtx.fillRect(-8, -8, 16, 16);
        jCtx.fillStyle = '#09090b';
        jCtx.fillRect(-3, -3, 6, 6);
        jCtx.restore();

        // Pixel Jukebox Wood Block
        jCtx.fillStyle = '#4f2915';
        jCtx.fillRect(114, 60, 52, 54);
        jCtx.fillStyle = '#7c4223';
        jCtx.fillRect(118, 64, 44, 46);
        jCtx.fillStyle = '#0f172a';
        jCtx.fillRect(126, 70, 28, 6);
        jCtx.fillStyle = discCol;
        jCtx.fillRect(136, 86, 8, 8);

        jCtx.font = 'bold 18px monospace';
        jCtx.textAlign = 'center';
        for (let i = notes.length - 1; i >= 0; i--) {
          const n = notes[i];
          n.x += n.vx;
          n.y += n.vy;
          n.life -= 0.015;
          if (n.life <= 0) {
            notes.splice(i, 1);
            continue;
          }
          jCtx.globalAlpha = n.life;
          jCtx.fillStyle = n.color;
          const nx = Math.round(n.x);
          const ny = Math.round(n.y);
          // Crisp Minecraft Pixel Note Particle (0 font glyph dependency)
          jCtx.fillRect(nx, ny, 5, 4);
          jCtx.fillRect(nx + 3, ny - 8, 2, 9);
          jCtx.fillRect(nx + 5, ny - 8, 4, 2);
          if (n.double) {
            jCtx.fillRect(nx + 7, ny - 2, 5, 4);
            jCtx.fillRect(nx + 10, ny - 8, 2, 7);
          }
        }
        jCtx.globalAlpha = 1;
        noteRaf = requestAnimationFrame(drawJukebox);
      };
      noteRaf = requestAnimationFrame(drawJukebox);

      const playAudio = () => {
        emitNotes();
        sfx.speak(item.word, langData.speechLang, item.id);
      };
      document.getElementById('listen-play-btn').addEventListener('click', playAudio);
      setTimeout(playAudio, 180);

      document.getElementById('listen-options').addEventListener('click', (e) => {
        const btn = e.target.closest('.mc-choice-slot');
        if (!btn || locked) return;
        locked = true;

        this.stage.querySelectorAll('.mc-choice-slot').forEach((b) => {
          if (b.dataset.id === item.id) b.classList.add('is-correct');
        });
        const rev = document.getElementById('listen-reveal');
        if (rev) {
          rev.innerHTML = `${formatWordHTML(item.word, langData.code)} ${item.translit ? `(${escapeHtml(item.translit)})` : ''}`;
          rev.classList.add('is-shown');
        }

        if (btn.dataset.id === item.id) {
          score++;
          const rect = btn.getBoundingClientRect();
          this.cb.onReward(40, item.id, rect.left + rect.width / 2, rect.top, 4);
        } else {
          btn.classList.add('is-wrong');
          missedWords.push(item);
          this.cb.onMiss(item.id);
        }

        setTimeout(() => {
          idx++;
          renderStep();
        }, 1050);
      });
    };

    const onKey = (e) => {
      if (e.target?.matches?.('input, select, textarea')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        document.getElementById('listen-play-btn')?.click();
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        this.stage.querySelector(`.mc-choice-slot[data-key="${e.key}"]`)?.click();
      }
    };
    window.addEventListener('keydown', onKey);
    this.cleanup = () => {
      cancelAnimationFrame(noteRaf);
      window.removeEventListener('keydown', onKey);
    };
    renderStep();
  }

  // =========================================================================
  // 08. EJDERHA SINAVI (Ender Dragon Purple Bossbar CEFR Exam)
  // =========================================================================
  _renderDragonBoss(langData, level, words) {
    const totalQ = Math.min(12, words.length);
    const queue = shuffle(words).slice(0, totalQ);
    let idx = 0;
    let score = 0;
    let locked = false;
    const missedWords = [];

    const renderStep = () => {
      if (idx >= queue.length) {
        const pct = Math.round((score / totalQ) * 100);
        const passed = pct >= 80;
        if (passed) {
          sfx.fanfare();
          this.cb.onBossPass?.(langData.code, level, pct);
        } else {
          sfx.error();
        }
        const missedHtml = missedWords.length
          ? `<div class="missed-review-box">
              <span class="mc-tag">SINAVDA KAÇIRILANLAR (${missedWords.length})</span>
              <div class="missed-review-list">${missedWords.map((w) => `<span class="missed-pill"><strong>${escapeHtml(w.word)}</strong> → ${escapeHtml(w.tr)}</span>`).join('')}</div>
            </div>`
          : '';
        this.stage.innerHTML = `
          <div class="mc-panel result-panel ${passed ? 'boss-passed' : ''}">
            <div class="result-icon">${sprite('dragon', 'px-lg')}</div>
            <span class="mc-tag">EJDERHA SINAVI · ${langData.native} ${level}</span>
            <h2>${passed ? 'EJDERHA YENİLDİ · MÜHÜR AÇILDI' : 'SINAV BAŞARISIZ'}</h2>
            <div class="boss-score-big">${score} / ${totalQ} (%${pct})</div>
            <p>${passed ? `${langData.trName} ${level} CEFR mührünü kazandın (+150 Bonus XP)!` : 'Mührü açmak için en az %80 (10/12) doğruluk gerekir.'}</p>
            ${missedHtml}
            <div class="result-actions">
              <button class="mc-btn mc-btn-emerald" id="boss-replay">${passed ? 'SONRAKİ KATMAN →' : 'TEKRAR DENE ↻'}</button>
              ${missedWords.length ? `<button class="mc-btn" id="boss-weak-hunt">HATA AVINA BAŞLA →</button>` : ''}
            </div>
          </div>
        `;
        document.getElementById('boss-replay').addEventListener('click', () => {
          if (passed) this.cb.onNextLevel();
          else this._renderDragonBoss(langData, level, words);
        });
        document.getElementById('boss-weak-hunt')?.addEventListener('click', () => this.cb.onPracticeWeak?.());
        return;
      }

      locked = false;
      const item = queue[idx];
      const poolAll = words.length >= 4 ? words : Object.values(langData.levels).flat();
      const distractors = shuffle(poolAll.filter((w) => w.id !== item.id)).slice(0, 3);
      const options = shuffle([item, ...distractors]);
      const style = idx % 3;
      const bossHpPct = Math.max(0, Math.round(((totalQ - score) / totalQ) * 100));

      const shattered = Math.floor(score / 3);
      this.stage.innerHTML = `
        <div class="mc-game-shell mc-boss-shell">
          <div class="mc-game-hud">
            <span class="mc-tag">${sprite('dragon')} EJDERHA · ${langData.native} ${level}</span>
            <span class="mc-tag">SORU ${idx + 1} / ${totalQ} · İSABET: ${score}</span>
          </div>

          <div class="end-crystals" aria-label="End Kristalleri">
            ${Array.from({ length: 4 }, (_, ci) => `<div class="end-crystal ${ci < shattered ? 'is-shattered' : ''}" title="${ci < shattered ? 'Kristal Kırıldı' : 'Aktif End Kristali'}"><span></span></div>`).join('')}
          </div>

          <div class="dragon-bossbar-box">
            <div class="dragon-boss-name">ENDER EJDERHASI (${langData.native} ${level}) · HP %${bossHpPct}</div>
            <div class="mc-bossbar-wrap dragon-bar">
              <div class="mc-bossbar-fill" style="clip-path:inset(0 ${(100 - bossHpPct).toFixed(1)}% 0 0)"></div>
            </div>
          </div>

          <div class="mc-panel duel-plaque boss-plaque">
            <span class="mc-badge">${style === 2 ? 'SESLİ SINAV' : style === 1 ? 'TR → ' + langData.native : langData.native + ' → TR'}</span>
            ${
              style === 2
                ? `<div style="margin-top:16px"><button class="mc-btn mc-btn-emerald" id="boss-speak">${sprite('noteblock')} SESİ DİNLE & VUR</button></div>`
                : `<div class="duel-word">${style === 1 ? escapeHtml(item.tr) : formatWordHTML(item.word, langData.code)}</div>`
            }
          </div>

          <div class="mc-hotbar-choices" id="boss-options">
            ${options
              .map(
                (opt, i) => `
              <button class="mc-choice-slot" data-id="${opt.id}" data-key="${i + 1}">
                <span class="slot-num">${i + 1}</span>
                <span class="slot-val">${style === 1 ? formatWordHTML(opt.word, langData.code) : escapeHtml(opt.tr)}</span>
              </button>`
              )
              .join('')}
          </div>
        </div>
      `;

      if (style === 2) {
        const speakFn = () => sfx.speak(item.word, langData.speechLang, item.id);
        document.getElementById('boss-speak').addEventListener('click', speakFn);
        setTimeout(speakFn, 160);
      }

      document.getElementById('boss-options').addEventListener('click', (e) => {
        const btn = e.target.closest('.mc-choice-slot');
        if (!btn || locked) return;
        locked = true;

        this.stage.querySelectorAll('.mc-choice-slot').forEach((b) => {
          if (b.dataset.id === item.id) b.classList.add('is-correct');
        });

        if (btn.dataset.id === item.id) {
          score++;
          const rect = btn.getBoundingClientRect();
          this.cb.onReward(35, item.id, rect.left + rect.width / 2, rect.top, 4);
        } else {
          btn.classList.add('is-wrong');
          missedWords.push(item);
          this.cb.onMiss(item.id);
        }

        setTimeout(() => {
          idx++;
          renderStep();
        }, 760);
      });
    };

    const onKey = (e) => {
      if (e.target?.matches?.('input, select, textarea')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        document.getElementById('sent-speak')?.click();
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        this.stage.querySelector(`.mc-choice-slot[data-key="${e.key}"]`)?.click();
      }
    };
    window.addEventListener('keydown', onKey);
    this.cleanup = () => window.removeEventListener('keydown', onKey);
    renderStep();
  }

  _startDragonBossWithBrief(langData, level, words) {
    this._renderBriefing({
      icon: 'dragon',
      tag: `${langData.native} · ${level} · RESMİ CEFR SINAVI`,
      title: 'ENDER EJDERHASI SINAVI',
      desc: '12 karma soru (DİL→TR, TR→DİL ve Sesli). En az %80 isabet (10/12) yakalayarak Ejderha’yı yen ve bu seviyenin CEFR mührünü (+150 XP) kazan.',
      controls: 'KONTROL: 1–4 KLAVYE VEYA TIKLA',
      onStart: () => this._renderDragonBoss(langData, level, words),
    });
  }

  // =========================================================================
  // 09. TÜY & MÜREKKEP (Active Typing Recall + Virtual Umlaut/Cyrillic Keys)
  // =========================================================================
  _renderQuillType(langData, level, words) {
    const queue = shuffle(words).slice(0, Math.min(8, words.length));
    let idx = 0;
    let score = 0;
    let locked = false;

    const specialKeys = {
      de: ['der ', 'die ', 'das ', 'ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'],
      ru: ['а','б','в','г','д','е','ё','ж','з','и','й','к','л','м','н','о','п','р','с','т','у','ф','х','ц','ч','ш','щ','ъ','ы','ь','э','ю','я'],
      en: [],
    };

    const renderStep = () => {
      if (idx >= queue.length) {
        sfx.fanfare();
        this.stage.innerHTML = `
          <div class="mc-panel result-panel">
            <div class="result-icon">${sprite('quill', 'px-lg')}</div>
            <span class="mc-tag">TÜY & MÜREKKEP BİTTİ · ${langData.native} ${level}</span>
            <h2>${score} / ${queue.length}</h2>
            <p>Ezberden aktif yazma çalışması uzun süreli hafızayı 3x güçlendirir.</p>
            <div class="result-actions">
              <button class="mc-btn mc-btn-emerald" id="type-replay">YENİ SET ↻</button>
              <button class="mc-btn" id="type-next">SONRAKİ KATMAN →</button>
            </div>
          </div>
        `;
        document.getElementById('type-replay').addEventListener('click', () => this._renderQuillType(langData, level, words));
        document.getElementById('type-next').addEventListener('click', () => this.cb.onNextLevel());
        return;
      }

      locked = false;
      const item = queue[idx];
      const targetBare = (item.bare || item.word).trim();
      const keys = specialKeys[langData.code] || [];

      this.stage.innerHTML = `
        <div class="mc-game-shell mc-type-shell">
          <div class="mc-game-hud">
            <span class="mc-tag">${sprite('quill')} YAZAR ${idx + 1} / ${queue.length} · ${langData.native} ${level}</span>
            <div class="hud-inline-btns">
              <button class="mc-btn mc-btn-sm" id="type-hint">${sprite('lantern')} İLK HARF</button>
              <button class="mc-btn mc-btn-sm" id="type-speak">${sprite('noteblock')} DİNLE</button>
              <button class="mc-btn mc-btn-sm" id="type-skip">ATLA →</button>
            </div>
          </div>

          <div class="mc-panel type-console">
            <span class="mc-tag">TÜRKÇE ANLAMI · ${langData.trName.toUpperCase()} YAZ</span>
            <h3 class="console-tr">${escapeHtml(item.tr)}</h3>
            <p class="anvil-hint">
              ${item.translit ? `<span class="mc-pill-tag">${escapeHtml(item.translit)}</span>` : ''}
              ${escapeHtml(item.hint || '')} · (${targetBare.length} harf)
            </p>

            <form class="type-form" id="type-form">
              <input type="text" id="type-input" class="mc-input" placeholder="/ ${langData.trName} kelimeyi yaz (Enter)..." autocomplete="off" spellcheck="false" />
              <button type="submit" class="mc-btn mc-btn-emerald">GÖNDER →</button>
            </form>

            <div class="type-feedback" id="type-feedback"></div>

            ${
              keys.length
                ? `<div class="vkeys-wrap" id="vkeys-wrap">
                    ${keys
                      .map((k) => {
                        const trimK = k.trim();
                        const artCls = trimK === 'der' ? 'art-der' : trimK === 'die' ? 'art-die' : trimK === 'das' ? 'art-das' : '';
                        return `<button type="button" class="mc-stone-tile small-key ${artCls}" data-ch="${k}">${trimK}</button>`;
                      })
                      .join('')}
                    <button type="button" class="mc-stone-tile small-key" data-ch="__BS__" title="Son harfi sil">⌫ SİL</button>
                  </div>`
                : ''
            }
          </div>
        </div>
      `;

      const input = document.getElementById('type-input');
      const feedback = document.getElementById('type-feedback');
      input.focus();

      document.getElementById('type-speak').addEventListener('click', () => {
        sfx.speak(item.word, langData.speechLang, item.id);
      });

      document.getElementById('type-hint').addEventListener('click', () => {
        const cur = input.value;
        input.value = targetBare.slice(0, Math.min(targetBare.length, cur.length + 1));
        input.focus();
        sfx.noteBlock(640);
      });

      document.getElementById('type-skip').addEventListener('click', () => {
        if (locked) return;
        locked = true;
        feedback.innerHTML = `<span class="tf-bad">→ DOĞRUSU: ${formatWordHTML(item.word, langData.code)}</span>`;
        this.cb.onMiss(item.id);
        sfx.speak(item.word, langData.speechLang, item.id);
        setTimeout(() => {
          idx++;
          renderStep();
        }, 1150);
      });

      document.getElementById('vkeys-wrap')?.addEventListener('click', (e) => {
        const btn = e.target.closest('.mc-stone-tile');
        if (!btn) return;
        if (btn.dataset.ch === '__BS__') {
          input.value = input.value.slice(0, -1);
          sfx.tick(380);
        } else {
          input.value += btn.dataset.ch;
          sfx.tick(520);
        }
        input.focus();
      });

      document.getElementById('type-form').addEventListener('submit', (e) => {
        e.preventDefault();
        if (locked) return;
        const raw = input.value.trim();
        if (!raw) return;
        locked = true;

        const normRaw = raw.toLowerCase();
        const normBare = targetBare.toLowerCase();
        const normFull = item.word.trim().toLowerCase();
        const dist = Math.min(editDistance(normRaw, normBare), editDistance(normRaw, normFull));
        const deArtMatch = langData.code === 'de' ? normFull.match(/^(der|die|das)\s+(.+)$/) : null;
        const userArtMatch = langData.code === 'de' ? normRaw.match(/^(der|die|das)\s+(.+)$/) : null;
        const wrongArticleOnly = Boolean(deArtMatch && userArtMatch && userArtMatch[1] !== deArtMatch[1] && editDistance(userArtMatch[2], deArtMatch[2]) <= 1);

        if (dist === 0) {
          score++;
          feedback.innerHTML = `<span class="tf-ok">✓ DOĞRU! ${formatWordHTML(item.word, langData.code)}</span>`;
          const rect = input.getBoundingClientRect();
          this.cb.onReward(50, item.id, rect.left + rect.width / 2, rect.top, 5);
          sfx.speak(item.word, langData.speechLang, item.id);
        } else if (wrongArticleOnly) {
          feedback.innerHTML = `<span class="tf-near">ARTİKEL DİKKAT! Doğrusu: ${formatWordHTML(item.word, langData.code)}</span>`;
          this.cb.onMiss(item.id);
          sfx.speak(item.word, langData.speechLang, item.id);
        } else if (dist === 1 && normBare.length >= 4) {
          score++;
          feedback.innerHTML = `<span class="tf-near">≈ NEREDEYSE! Doğru yazım: ${formatWordHTML(item.word, langData.code)}</span>`;
          const rect = input.getBoundingClientRect();
          this.cb.onReward(30, item.id, rect.left + rect.width / 2, rect.top, 3);
        } else {
          feedback.innerHTML = `<span class="tf-bad">✕ Doğrusu: ${formatWordHTML(item.word, langData.code)}</span>`;
          this.cb.onMiss(item.id);
        }

        setTimeout(() => {
          idx++;
          renderStep();
        }, 1150);
      });
    };

    this.cleanup = () => {};
    renderStep();
  }

  // =========================================================================
  // 10. SANDIK HAFIZASI (3D Minecraft Chest Flip Cards)
  // =========================================================================
  _renderChestMemory(langData, level, words) {
    const pairCount = Math.min(6, words.length);
    const picked = shuffle(words).slice(0, pairCount);
    const cards = shuffle([
      ...picked.map((w) => ({
        pairId: w.id,
        side: 'src',
        word: w.word,
        html: formatWordHTML(w.word, langData.code),
        sub: w.translit || langData.native,
      })),
      ...picked.map((w) => ({
        pairId: w.id,
        side: 'tr',
        word: w.word,
        html: escapeHtml(w.tr),
        sub: 'TÜRKÇE',
      })),
    ]);

    let first = null;
    let locked = false;
    let moves = 0;
    let matched = 0;

    this.stage.innerHTML = `
      <div class="mc-game-shell mc-match-shell">
        <div class="mc-game-hud">
          <span class="mc-tag">${sprite('chest')} SANDIK HAFIZASI · ${langData.native} ${level}</span>
          <span class="mc-clock" id="mem-moves">0 HAMLE</span>
          <div class="hud-inline-btns">
            <span class="mc-tag" id="mem-left">${pairCount} ÇİFT KALDI</span>
            <button class="mc-btn mc-btn-sm" id="mem-restart">↻ YENİDEN</button>
          </div>
        </div>
        <div class="memory-grid" id="memory-grid">
          ${cards
            .map(
              (c, i) => `
            <button class="mem-card chest-card" data-idx="${i}">
              <div class="mem-inner">
                <div class="mem-face chest-back">
                  ${sprite('chest', 'px-md')}
                  <span class="chest-num">${String(i + 1).padStart(2, '0')}</span>
                </div>
                <div class="mem-face chest-front side-${c.side}">
                  <span class="slot-kicker">${escapeHtml(c.sub)}</span>
                  <strong class="slot-word">${c.html}</strong>
                </div>
              </div>
            </button>`
            )
            .join('')}
        </div>
      </div>
    `;

    document.getElementById('mem-restart')?.addEventListener('click', () => {
      sfx.click();
      this._renderChestMemory(langData, level, words);
    });

    document.getElementById('memory-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('.mem-card');
      if (!btn || locked || btn.classList.contains('is-flipped') || btn.classList.contains('is-matched')) return;

      const card = cards[Number(btn.dataset.idx)];
      btn.classList.add('is-flipped');
      sfx.chest();
      if (card.side === 'src') sfx.speak(card.word, langData.speechLang, card.pairId);

      if (!first) {
        first = { btn, card };
        return;
      }

      moves++;
      document.getElementById('mem-moves').textContent = `${moves} HAMLE`;

      if (first.card.pairId === card.pairId && first.card.side !== card.side) {
        const a = first.btn;
        const b = btn;
        a.classList.add('is-matched');
        b.classList.add('is-matched');
        first = null;
        matched++;
        document.getElementById('mem-left').textContent = `${pairCount - matched} ÇİFT KALDI`;
        const rect = b.getBoundingClientRect();
        this.cb.onReward(35, card.pairId, rect.left + rect.width / 2, rect.top + rect.height / 2, 4);

        if (matched === pairCount) {
          sfx.fanfare();
          const stars = moves <= pairCount + 3 ? '3 / 3 YILDIZ' : moves <= pairCount + 7 ? '2 / 3 YILDIZ' : '1 / 3 YILDIZ';
          setTimeout(() => {
            this.stage.innerHTML = `
              <div class="mc-panel result-panel">
                <div class="result-icon">${sprite('chest', 'px-lg')}</div>
                <span class="mc-tag">SANDIKLAR AÇILDI</span>
                <h2>${stars} · ${moves} HAMLE</h2>
                <p>Tüm 3D sandık çiftlerini hafızandan eşleştirdin.</p>
                <div class="result-actions">
                  <button class="mc-btn mc-btn-emerald" id="mem-replay">YENİ SANDIKLAR ↻</button>
                  <button class="mc-btn" id="mem-next">SONRAKİ KATMAN →</button>
                </div>
              </div>
            `;
            document.getElementById('mem-replay').addEventListener('click', () => this._renderChestMemory(langData, level, words));
            document.getElementById('mem-next').addEventListener('click', () => this.cb.onNextLevel());
          }, 520);
        }
      } else {
        locked = true;
        const a = first.btn;
        const b = btn;
        this.cb.onMiss(card.pairId);
        setTimeout(() => {
          a.classList.remove('is-flipped');
          b.classList.remove('is-flipped');
          sfx.chestClose();
          first = null;
          locked = false;
        }, 720);
      }
    });

    this.cleanup = () => {};
  }
}
