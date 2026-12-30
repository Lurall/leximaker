// 8 Interactive Minigame & Exam Engines:
// 01. 3D Book Page-Curl + Anki SM-2 Ratings (Tekrar / Zor / İyi / Kolay)
// 02. Kinetic Match Matrix (match)
// 03. Blitz Reflex Duel (blitz) — bidirectional Target<->TR
// 04. Letter Cipher / Anagram Builder (cipher)
// 05. Sentence Forge / Contextual Cloze (sentence)
// 06. Word Rain Arcade Survival (rain)
// 07. Listening Arena / Audio-First Ear Training (listen)
// 08. CEFR Boss Exam / Mastery Seal Challenge (boss)

import { sfx } from './audio.js';
import { formatWordHTML, getNextIntervalLabel } from './srs.js';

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

// Levenshtein edit distance for forgiving Active Typing typo detection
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

export class GameController {
  constructor(stageEl, callbacks) {
    this.stage = stageEl;
    this.cb = callbacks; // { onReward, onMiss, onNextLevel, onBossPass, isLearned, callout, getDirection, getState }
    this.cleanup = null;
  }

  destroy() {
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
      this.stage.innerHTML = `<div class="result-card"><span class="micro-tag">BOŞ DESTE</span><h2>KELİME YOK</h2><p>Bu deste şu an boş. Başka bir seviye seç veya tekrar zamanı gelen kelimelerin burada toplansın.</p></div>`;
      return;
    }
    if (mode === 'book') this._renderBook(langData, level, words);
    else if (mode === 'match') this._renderMatch(langData, level, words);
    else if (mode === 'blitz') this._renderBlitz(langData, level, words);
    else if (mode === 'cipher') this._renderCipher(langData, level, words);
    else if (mode === 'sentence') this._renderSentence(langData, level, words);
    else if (mode === 'rain') this._renderRain(langData, level, words);
    else if (mode === 'listen') this._renderListen(langData, level, words);
    else if (mode === 'boss') this._renderBoss(langData, level, words);
    else if (mode === 'type') this._renderType(langData, level, words);
    else if (mode === 'memory') this._renderMemory(langData, level, words);
  }

  // =========================================================================
  // 01. 3D BOOK PAGE-CURL + ANKI SM-2 INTERVAL RATINGS
  // =========================================================================
  _renderBook(langData, level, words) {
    let deck = shuffle(words);
    let idx = 0;
    let flipped = false;
    let autoSpeak = false;

    const renderCard = () => {
      const item = deck[idx];
      const st = this.cb.getState?.();
      const learned = this.cb.isLearned(item.id);
      const progressPct = Math.round(((idx + 1) / deck.length) * 100);
      const voiceLabel = sfx.getVoiceLabel(langData.speechLang, item.id);
      const intAgain = st ? getNextIntervalLabel(st, item.id, 1) : '10 dk';
      const intHard = st ? getNextIntervalLabel(st, item.id, 3) : '1 gün';
      const intGood = st ? getNextIntervalLabel(st, item.id, 4) : '1 gün';
      const intEasy = st ? getNextIntervalLabel(st, item.id, 5) : '4 gün';

      this.stage.innerHTML = `
        <div class="book-arena">
          <div class="book-progress-bar"><i style="width:${progressPct}%"></i></div>
          <div class="book-spread ${flipped ? 'is-flipped' : ''}" id="book-spread">
            <div class="book-page book-left">
              <div class="page-head">
                <span class="micro-tag">${langData.native} · ${level}</span>
                <span class="micro-tag">${String(idx + 1).padStart(2, '0')} / ${String(deck.length).padStart(2, '0')}</span>
              </div>
              <div class="book-left-body">
                <div>
                  <span class="cat-badge">${escapeHtml(item.cat || 'Kelime')}</span>
                  ${learned ? '<span class="mastered-badge">✓ USTALAŞILDI</span>' : ''}
                  ${langData.code === 'de' ? '<span class="gender-legend"><i class="art-der">der</i> · <i class="art-die">die</i> · <i class="art-das">das</i></span>' : ''}
                </div>
                <h3 class="book-prompt-label">SAYFAYI ÇEVİR & SM-2 PUANLA</h3>
                <p class="book-hint-box">
                  <strong>İpucu / Okunuş:</strong><br/>
                  ${item.translit ? `<span class="translit-pill">${escapeHtml(item.translit)}</span> ` : ''}
                  ${escapeHtml(item.hint || 'Kartı çevirmek için tıkla veya SPACE tuşuna bas.')}
                </p>
                <div class="book-audio-row">
                  <button class="arena-btn-outline" id="book-speak">🔊 DİNLE (${escapeHtml(voiceLabel)})</button>
                  <button class="arena-btn-outline ${autoSpeak ? 'is-on' : ''}" id="book-autospeak">${autoSpeak ? 'OTO-SES: AÇIK' : 'OTO-SES: KAPALI'}</button>
                  <button class="arena-btn-outline" id="book-shuffle">↻ KARIŞTIR</button>
                </div>
              </div>
              <div class="page-foot">
                <span>SPACE: ÇEVİR · ← →: SAYFA · S: DİNLE</span>
              </div>
            </div>

            <div class="book-leaf-slot" id="book-leaf-slot" title="Sayfayı çevirmek için tıkla">
              <div class="book-page-stack" aria-hidden="true"></div>
              <div class="book-leaf ${flipped ? 'turned' : ''}" id="book-leaf">
                <div class="leaf-face leaf-front">
                  <div class="leaf-corner-peel"></div>
                  <span class="micro-tag">${langData.trName.toUpperCase()} KARŞILIĞINI TAHMİN ET</span>
                  <div class="leaf-word">${formatWordHTML(item.word, langData.code)}</div>
                  ${item.translit ? `<div class="leaf-translit">${escapeHtml(item.translit)}</div>` : ''}
                  <div class="leaf-tap-cue">SAYFAYI ÇEVİR ↻</div>
                </div>
                <div class="leaf-face leaf-back">
                  <span class="micro-tag">TÜRKÇE ANLAMI</span>
                  <div class="leaf-tr">${escapeHtml(item.tr)}</div>
                  <div class="leaf-example">
                    <p class="ex-target">“${escapeHtml(item.ex)}”</p>
                    <p class="ex-tr">${escapeHtml(item.exTr)}</p>
                    <button class="ex-speak-btn" id="book-speak-ex">🔊 CÜMLEYİ DİNLE</button>
                  </div>
                  <div class="sm2-grid" id="leaf-actions">
                    <button class="sm2-btn sm2-again" data-q="1"><strong>TEKRAR</strong><span>${intAgain}</span></button>
                    <button class="sm2-btn sm2-hard" data-q="3"><strong>ZOR</strong><span>${intHard}</span></button>
                    <button class="sm2-btn sm2-good" data-q="4"><strong>İYİ</strong><span>${intGood}</span></button>
                    <button class="sm2-btn sm2-easy" data-q="5"><strong>KOLAY</strong><span>${intEasy}</span></button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="book-nav-row">
            <button class="arena-btn-outline" id="book-prev">← ÖNCEKİ</button>
            <button class="arena-btn-primary" id="book-flip-btn">${flipped ? 'ÖN YÜZÜ GÖSTER' : 'SAYFAYI ÇEVİR ↻'}</button>
            <button class="arena-btn-outline" id="book-next">SONRAKİ →</button>
          </div>
        </div>
      `;

      if (autoSpeak) sfx.speak(item.word, langData.speechLang, item.id);

      const toggleFlip = () => {
        flipped = !flipped;
        sfx.pageFlip();
        document.getElementById('book-leaf')?.classList.toggle('turned', flipped);
        document.getElementById('book-spread')?.classList.toggle('is-flipped', flipped);
        const btn = document.getElementById('book-flip-btn');
        if (btn) btn.textContent = flipped ? 'ÖN YÜZÜ GÖSTER' : 'SAYFAYI ÇEVİR ↻';
      };

      const goNext = () => {
        sfx.pageFlip();
        idx = (idx + 1) % deck.length;
        flipped = false;
        renderCard();
      };

      const goPrev = () => {
        sfx.pageFlip();
        idx = (idx - 1 + deck.length) % deck.length;
        flipped = false;
        renderCard();
      };

      const slot = document.getElementById('book-leaf-slot');
      let dragStartX = null;
      slot.addEventListener('pointerdown', (e) => {
        if (e.target.closest('#leaf-actions') || e.target.closest('#book-speak-ex')) return;
        dragStartX = e.clientX;
      });
      slot.addEventListener('pointerup', (e) => {
        if (dragStartX === null) return;
        const dx = e.clientX - dragStartX;
        dragStartX = null;
        if (Math.abs(dx) > 42) {
          toggleFlip();
        }
      });
      slot.addEventListener('click', (e) => {
        if (e.target.closest('#leaf-actions') || e.target.closest('#book-speak-ex')) return;
        toggleFlip();
      });
      document.getElementById('book-flip-btn').addEventListener('click', toggleFlip);
      document.getElementById('book-next').addEventListener('click', goNext);
      document.getElementById('book-prev').addEventListener('click', goPrev);
      document.getElementById('book-speak').addEventListener('click', (e) => {
        e.stopPropagation();
        sfx.tick(780);
        sfx.speak(item.word, langData.speechLang, item.id);
      });
      document.getElementById('book-speak-ex').addEventListener('click', (e) => {
        e.stopPropagation();
        sfx.tick(740);
        sfx.speakExample(item.ex, langData.speechLang, item.id);
      });
      document.getElementById('book-autospeak').addEventListener('click', () => {
        autoSpeak = !autoSpeak;
        sfx.click();
        renderCard();
      });
      document.getElementById('book-shuffle').addEventListener('click', () => {
        sfx.click();
        deck = shuffle(words);
        idx = 0;
        flipped = false;
        renderCard();
      });
      document.getElementById('leaf-actions').addEventListener('click', (e) => {
        const btn = e.target.closest('.sm2-btn');
        if (!btn) return;
        e.stopPropagation();
        const q = Number(btn.dataset.q);
        const rect = btn.getBoundingClientRect();
        if (q < 3) {
          this.cb.onMiss(item.id);
          deck.splice(Math.min(idx + 3, deck.length), 0, item);
        } else {
          const xp = q === 5 ? 30 : q === 4 ? 25 : 18;
          this.cb.onReward(xp, item.id, rect.left + rect.width / 2, rect.top, q);
        }
        goNext();
      });
    };

    const onKey = (e) => {
      if (e.target.matches('input, select, textarea')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        document.getElementById('book-flip-btn')?.click();
      } else if (e.code === 'ArrowRight') {
        document.getElementById('book-next')?.click();
      } else if (e.code === 'ArrowLeft') {
        document.getElementById('book-prev')?.click();
      } else if (e.key.toLowerCase() === 's') {
        document.getElementById('book-speak')?.click();
      }
    };

    window.addEventListener('keydown', onKey);
    this.cleanup = () => window.removeEventListener('keydown', onKey);
    renderCard();
  }

  // =========================================================================
  // 02. KINETIC MATCH MATRIX
  // =========================================================================
  _renderMatch(langData, level, words) {
    let round = 1;
    let timerInt = null;

    const startRound = () => {
      if (timerInt) clearInterval(timerInt);
      const pairCount = Math.min(6, words.length);
      const picked = shuffle(words).slice(0, pairCount);
      const cards = shuffle([
        ...picked.map((w) => ({
          uid: w.id + '-src',
          pairId: w.id,
          side: 'src',
          html: formatWordHTML(w.word, langData.code),
          sub: w.translit || langData.native,
        })),
        ...picked.map((w) => ({
          uid: w.id + '-tr',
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

      this.stage.innerHTML = `
        <div class="match-arena">
          <div class="match-meta">
            <span class="micro-tag">TUR ${round} · ${langData.native} ${level}</span>
            <span class="match-timer" id="match-timer">00.0s</span>
            <span class="micro-tag" id="match-left">${pairCount} ÇİFT KALDI</span>
          </div>
          <div class="match-grid" id="match-grid">
            ${cards
              .map(
                (c, i) => `
              <button class="match-card side-${c.side}" data-idx="${i}">
                <span class="mcard-sub">${escapeHtml(c.sub)}</span>
                <strong class="mcard-label">${c.html}</strong>
              </button>`
              )
              .join('')}
          </div>
        </div>
      `;

      const startTs = performance.now();
      timerInt = setInterval(() => {
        elapsed = (performance.now() - startTs) / 1000;
        const el = document.getElementById('match-timer');
        if (el) el.textContent = elapsed.toFixed(1) + 's';
      }, 100);

      document.getElementById('match-grid').addEventListener('click', (e) => {
        const btn = e.target.closest('.match-card');
        if (!btn || locked || btn.classList.contains('is-matched')) return;

        const cIdx = Number(btn.dataset.idx);
        const card = cards[cIdx];

        if (selected && selected.btn === btn) {
          btn.classList.remove('is-selected');
          selected = null;
          sfx.tick(480);
          return;
        }

        sfx.tick(680);
        btn.classList.add('is-selected');

        if (!selected) {
          selected = { btn, card };
          return;
        }

        if (selected.card.pairId === card.pairId && selected.card.side !== card.side) {
          const prevBtn = selected.btn;
          prevBtn.classList.remove('is-selected');
          btn.classList.remove('is-selected');
          prevBtn.classList.add('is-matched');
          btn.classList.add('is-matched');
          selected = null;
          matchedCount++;

          const rect = btn.getBoundingClientRect();
          this.cb.onReward(30, card.pairId, rect.left + rect.width / 2, rect.top + rect.height / 2, 4);

          const leftEl = document.getElementById('match-left');
          if (leftEl) leftEl.textContent = `${pairCount - matchedCount} ÇİFT KALDI`;

          if (matchedCount === pairCount) {
            clearInterval(timerInt);
            sfx.fanfare();
            this.cb.callout(`TEMİZLENDİ · ${elapsed.toFixed(1)}s!`);
            setTimeout(() => {
              this.stage.innerHTML = `
                <div class="result-card">
                  <span class="micro-tag">EŞLEŞTİRME TAMAMLANDI</span>
                  <h2>${elapsed.toFixed(1)} SANİYE</h2>
                  <p>${langData.trName} ${level} seviyesinden ${pairCount} çifti temizledin.</p>
                  <div class="result-actions">
                    <button class="arena-btn-primary" id="match-again">YENİ TUR →</button>
                    <button class="arena-btn-outline" id="match-next-lvl">SONRAKİ SEVİYE</button>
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
  // 03. BLITZ REFLEX DUEL (Bidirectional)
  // =========================================================================
  _renderBlitz(langData, level, words) {
    const totalQ = Math.min(10, words.length);
    const queue = shuffle(words).slice(0, totalQ);
    let qIdx = 0;
    let score = 0;
    let rafTimer = 0;
    let answered = false;
    const LIMIT_MS = 7500;

    const renderQuestion = () => {
      cancelAnimationFrame(rafTimer);
      if (qIdx >= queue.length) {
        sfx.fanfare();
        const pct = Math.round((score / totalQ) * 100);
        this.stage.innerHTML = `
          <div class="result-card">
            <span class="micro-tag">DÜELLO BİTTİ · ${langData.native} ${level}</span>
            <h2>${score} / ${totalQ} (%${pct})</h2>
            <p>${pct >= 80 ? 'Reflekslerin jilet gibi! Bir üst seviyeye hazırsın.' : 'Güzel ısınma turu — bir el daha atıp hızı artır.'}</p>
            <div class="result-actions">
              <button class="arena-btn-primary" id="blitz-replay">TEKRAR OYNA ↻</button>
              <button class="arena-btn-outline" id="blitz-next-lvl">SONRAKİ SEVİYE →</button>
            </div>
          </div>
        `;
        document.getElementById('blitz-replay').addEventListener('click', () => this._renderBlitz(langData, level, words));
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
        <div class="blitz-arena">
          <div class="blitz-top">
            <span class="micro-tag">SORU ${qIdx + 1} / ${totalQ} · ${reverse ? 'TR → ' + langData.native : langData.native + ' → TR'}</span>
            ${!reverse ? `<button class="arena-btn-outline small" id="blitz-speak">🔊 DİNLE</button>` : ''}
          </div>
          <div class="blitz-timer-track"><div class="blitz-timer-fill" id="blitz-bar"></div></div>

          <div class="blitz-prompt-card">
            <span class="cat-badge">${escapeHtml(target.cat || level)}</span>
            <div class="blitz-word">${reverse ? escapeHtml(target.tr) : formatWordHTML(target.word, langData.code)}</div>
            ${!reverse && target.translit ? `<div class="blitz-translit">${escapeHtml(target.translit)}</div>` : ''}
          </div>

          <div class="blitz-options" id="blitz-options">
            ${options
              .map(
                (opt, i) => `
              <button class="blitz-opt" data-id="${opt.id}" data-key="${i + 1}">
                <span class="opt-key">${i + 1}</span>
                <span class="opt-text">${reverse ? formatWordHTML(opt.word, langData.code) : escapeHtml(opt.tr)}</span>
              </button>`
              )
              .join('')}
          </div>
        </div>
      `;

      document.getElementById('blitz-speak')?.addEventListener('click', () => {
        sfx.speak(target.word, langData.speechLang, target.id);
      });

      const resolveAnswer = (chosenId, btnEl) => {
        if (answered) return;
        answered = true;
        cancelAnimationFrame(rafTimer);

        this.stage.querySelectorAll('.blitz-opt').forEach((b) => {
          if (b.dataset.id === target.id) b.classList.add('is-correct');
        });

        if (chosenId === target.id) {
          score++;
          const rect = btnEl ? btnEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0 };
          this.cb.onReward(35, target.id, rect.left + rect.width / 2, rect.top, 4);
        } else {
          if (btnEl) btnEl.classList.add('is-wrong');
          this.cb.onMiss(target.id);
        }

        setTimeout(() => {
          qIdx++;
          renderQuestion();
        }, 720);
      };

      document.getElementById('blitz-options').addEventListener('click', (e) => {
        const btn = e.target.closest('.blitz-opt');
        if (!btn) return;
        resolveAnswer(btn.dataset.id, btn);
      });

      const start = performance.now();
      const bar = document.getElementById('blitz-bar');
      const tick = (now) => {
        if (answered) return;
        const left = Math.max(0, 1 - (now - start) / LIMIT_MS);
        if (bar) bar.style.transform = `scaleX(${left})`;
        if (left <= 0) {
          resolveAnswer(null, null);
          return;
        }
        rafTimer = requestAnimationFrame(tick);
      };
      rafTimer = requestAnimationFrame(tick);
    };

    const onKey = (e) => {
      if (e.target.matches('input, select, textarea')) return;
      if (['1', '2', '3', '4'].includes(e.key)) {
        this.stage.querySelector(`.blitz-opt[data-key="${e.key}"]`)?.click();
      }
    };

    window.addEventListener('keydown', onKey);
    this.cleanup = () => {
      cancelAnimationFrame(rafTimer);
      window.removeEventListener('keydown', onKey);
    };
    renderQuestion();
  }

  // =========================================================================
  // 04. HARF KIRICI (Kinetic Cipher / Anagram Builder)
  // =========================================================================
  _renderCipher(langData, level, words) {
    const queue = shuffle(words).slice(0, Math.min(8, words.length));
    let idx = 0;

    const renderPuzzle = () => {
      if (idx >= queue.length) {
        sfx.fanfare();
        this.stage.innerHTML = `
          <div class="result-card">
            <span class="micro-tag">ŞİFRE SETİ ÇÖZÜLDÜ · ${langData.native} ${level}</span>
            <h2>${queue.length} / ${queue.length} KELİME KIRILDI</h2>
            <p>Harf dizilimi ve yazım refleksin kaydedildi.</p>
            <div class="result-actions">
              <button class="arena-btn-primary" id="cipher-replay">YENİ SET BAŞLAT ↻</button>
              <button class="arena-btn-outline" id="cipher-next-lvl">SONRAKİ SEVİYE →</button>
            </div>
          </div>
        `;
        document.getElementById('cipher-replay').addEventListener('click', () => this._renderCipher(langData, level, words));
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
          <div class="cipher-arena">
            <div class="blitz-top">
              <span class="micro-tag">ŞİFRE ${idx + 1} / ${queue.length} · ${langData.native} ${level}</span>
              <div class="cipher-tools">
                <button class="arena-btn-outline small" id="cipher-hint">💡 İPUCU HARF</button>
                <button class="arena-btn-outline small" id="cipher-speak">🔊 DİNLE</button>
                <button class="arena-btn-outline small" id="cipher-clear">⌫ TEMİZLE</button>
              </div>
            </div>

            <div class="cipher-clue">
              <span class="micro-tag">TÜRKÇE ANLAMI</span>
              <h3>${escapeHtml(item.tr)}</h3>
              <p class="cipher-sub">
                ${item.translit ? `<span class="translit-pill">${escapeHtml(item.translit)}</span>` : ''}
                ${escapeHtml(item.hint || '')}
              </p>
            </div>

            <div class="cipher-slots" id="cipher-slots">
              ${letters
                .map((_, i) => {
                  const chosen = picked[i];
                  return `<button class="cipher-slot ${chosen ? 'filled' : ''}" data-slot="${i}">${chosen ? escapeHtml(chosen.ch) : ''}</button>`;
                })
                .join('')}
            </div>

            <div class="cipher-pool" id="cipher-pool">
              ${pool
                .map(
                  (tile) => `
                <button class="cipher-tile ${tile.used ? 'is-used' : ''}" data-tid="${tile.id}" ${tile.used ? 'disabled' : ''}>
                  ${escapeHtml(tile.ch)}
                </button>`
                )
                .join('')}
            </div>
          </div>
        `;

        document.getElementById('cipher-pool').addEventListener('click', (e) => {
          const btn = e.target.closest('.cipher-tile');
          if (!btn) return;
          const tile = pool.find((t) => t.id === Number(btn.dataset.tid));
          if (!tile || tile.used) return;
          tile.used = true;
          picked.push(tile);
          sfx.tick(560 + picked.length * 45);
          checkComplete();
        });

        document.getElementById('cipher-slots').addEventListener('click', (e) => {
          const slotBtn = e.target.closest('.cipher-slot.filled');
          if (!slotBtn) return;
          const removed = picked.splice(Number(slotBtn.dataset.slot), 1)[0];
          if (removed) {
            removed.used = false;
            sfx.tick(380);
            paint();
          }
        });

        document.getElementById('cipher-clear').addEventListener('click', () => {
          pool.forEach((t) => (t.used = false));
          picked = [];
          sfx.tick(340);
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
            sfx.tick(720);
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
          const rect = slotsEl ? slotsEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0 };
          this.cb.onReward(45, item.id, rect.left + rect.width / 2, rect.top, 5);
          setTimeout(() => {
            idx++;
            renderPuzzle();
          }, 720);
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

      paint();
    };

    this.cleanup = () => {};
    renderPuzzle();
  }

  // =========================================================================
  // 05. CÜMLE MİMARI (Contextual Sentence Cloze)
  // =========================================================================
  _renderSentence(langData, level, words) {
    const queue = shuffle(words).slice(0, Math.min(8, words.length));
    let idx = 0;
    let score = 0;
    let locked = false;

    const renderStep = () => {
      if (idx >= queue.length) {
        sfx.fanfare();
        this.stage.innerHTML = `
          <div class="result-card">
            <span class="micro-tag">CÜMLE MİMARI TAMAMLANDI · ${langData.native} ${level}</span>
            <h2>${score} / ${queue.length}</h2>
            <p>Kelimeleri gerçek bağlamında doğru yerleştirdin.</p>
            <div class="result-actions">
              <button class="arena-btn-primary" id="sent-replay">YENİ CÜMLELER ↻</button>
              <button class="arena-btn-outline" id="sent-next">SONRAKİ SEVİYE →</button>
            </div>
          </div>
        `;
        document.getElementById('sent-replay').addEventListener('click', () => this._renderSentence(langData, level, words));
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
          maskedEx = escapeHtml(item.ex).replace(re, '<span class="cloze-blank" id="cloze-blank">______</span>');
          break;
        }
      }
      if (!maskedEx) {
        maskedEx = `${escapeHtml(item.ex)} <span class="cloze-blank" id="cloze-blank">______</span>`;
      }

      this.stage.innerHTML = `
        <div class="sentence-arena">
          <div class="blitz-top">
            <span class="micro-tag">CÜMLE ${idx + 1} / ${queue.length} · ${langData.native} ${level}</span>
            <button class="arena-btn-outline small" id="sent-speak">🔊 CÜMLEYİ DİNLE</button>
          </div>

          <div class="sentence-card">
            <span class="micro-tag">BOŞLUĞU DOĞRU KELİMEYLE DOLDUR</span>
            <div class="sentence-target">${maskedEx}</div>
            <div class="sentence-tr">“${escapeHtml(item.exTr)}”</div>
          </div>

          <div class="blitz-options" id="sent-options">
            ${options
              .map(
                (opt, i) => `
              <button class="blitz-opt" data-id="${opt.id}" data-key="${i + 1}">
                <span class="opt-key">${i + 1}</span>
                <span class="opt-text">${formatWordHTML(opt.word, langData.code)}${opt.translit ? ` <small class="opt-sub">(${escapeHtml(opt.translit)})</small>` : ''}</span>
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
        const btn = e.target.closest('.blitz-opt');
        if (!btn || locked) return;
        locked = true;

        this.stage.querySelectorAll('.blitz-opt').forEach((b) => {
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
          this.cb.onMiss(item.id);
        }

        setTimeout(() => {
          idx++;
          renderStep();
        }, 1250);
      });
    };

    const onKey = (e) => {
      if (['1', '2', '3', '4'].includes(e.key)) {
        this.stage.querySelector(`.blitz-opt[data-key="${e.key}"]`)?.click();
      }
    };
    window.addEventListener('keydown', onKey);
    this.cleanup = () => window.removeEventListener('keydown', onKey);
    renderStep();
  }

  // =========================================================================
  // 06. YAĞMUR ARENASI (60 FPS Arcade Survival)
  // =========================================================================
  _renderRain(langData, level, words) {
    let lives = 3;
    let cleared = 0;
    let wave = 1;
    let activeWord = null;
    let yPct = 0;
    let raf = 0;
    let lastTs = performance.now();
    let ended = false;
    const poolAll = words.length >= 4 ? words : Object.values(langData.levels).flat();

    this.stage.innerHTML = `
      <div class="rain-arena">
        <div class="rain-hud">
          <span class="micro-tag">DALGA <strong id="rain-wave">1</strong> · ${langData.native} ${level}</span>
          <span class="rain-lives" id="rain-lives">♥ ♥ ♥</span>
          <span class="micro-tag">VURULAN: <strong id="rain-score">0</strong></span>
        </div>

        <div class="rain-sky" id="rain-sky">
          <div class="rain-drop" id="rain-drop">
            <span class="drop-word" id="drop-word">...</span>
            <span class="drop-translit" id="drop-translit"></span>
          </div>
          <div class="rain-laser" id="rain-laser"></div>
          <div class="rain-danger-line"><span>SAVUNMA HATTI</span></div>
        </div>

        <div class="rain-controls" id="rain-controls"></div>
      </div>
    `;

    const dropEl = document.getElementById('rain-drop');
    const dropWordEl = document.getElementById('drop-word');
    const dropTranslitEl = document.getElementById('drop-translit');
    const controlsEl = document.getElementById('rain-controls');
    const laserEl = document.getElementById('rain-laser');

    const spawnWord = () => {
      activeWord = words[Math.floor(Math.random() * words.length)];
      yPct = 4;
      const xPct = 18 + Math.random() * 64;
      dropEl.style.left = `${xPct}%`;
      dropEl.style.top = `${yPct}%`;
      dropWordEl.innerHTML = formatWordHTML(activeWord.word, langData.code);
      dropTranslitEl.textContent = activeWord.translit || '';

      const distractors = shuffle(poolAll.filter((w) => w.id !== activeWord.id)).slice(0, 3);
      const opts = shuffle([activeWord, ...distractors]);
      controlsEl.innerHTML = opts
        .map(
          (o, i) => `
        <button class="rain-btn" data-id="${o.id}" data-key="${i + 1}">
          <span class="opt-key">${i + 1}</span>
          <span>${escapeHtml(o.tr)}</span>
        </button>`
        )
        .join('');
    };

    const endGame = () => {
      ended = true;
      cancelAnimationFrame(raf);
      sfx.fanfare();
      this.stage.innerHTML = `
        <div class="result-card">
          <span class="micro-tag">YAĞMUR ARENASI BİTTİ · DALGA ${wave}</span>
          <h2>${cleared} KELİME VURULDU</h2>
          <p>${cleared >= 12 ? 'Efsanevi savunma! Reflekslerin çok keskin.' : 'İyi savunma — bir el daha atıp rekorunu kır.'}</p>
          <div class="result-actions">
            <button class="arena-btn-primary" id="rain-replay">TEKRAR OYNA ↻</button>
            <button class="arena-btn-outline" id="rain-next">SONRAKİ SEVİYE →</button>
          </div>
        </div>
      `;
      document.getElementById('rain-replay').addEventListener('click', () => this._renderRain(langData, level, words));
      document.getElementById('rain-next').addEventListener('click', () => this.cb.onNextLevel());
    };

    controlsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.rain-btn');
      if (!btn || ended || !activeWord) return;

      if (btn.dataset.id === activeWord.id) {
        cleared++;
        wave = 1 + Math.floor(cleared / 5);
        document.getElementById('rain-score').textContent = String(cleared);
        document.getElementById('rain-wave').textContent = String(wave);

        sfx.laser();
        laserEl.classList.remove('fire');
        void laserEl.offsetWidth;
        laserEl.style.left = dropEl.style.left;
        laserEl.classList.add('fire');

        const rect = dropEl.getBoundingClientRect();
        this.cb.onReward(30 + wave * 5, activeWord.id, rect.left + rect.width / 2, rect.top + rect.height / 2, 4);
        spawnWord();
      } else {
        btn.classList.add('is-wrong');
        this.cb.onMiss(activeWord.id);
        yPct = Math.min(82, yPct + 12);
      }
    });

    const loop = (now) => {
      if (ended) return;
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const speed = 10.5 + wave * 2.4;
      yPct += speed * dt;
      dropEl.style.top = `${yPct}%`;

      if (yPct >= 84) {
        lives--;
        document.getElementById('rain-lives').textContent = '♥ '.repeat(Math.max(0, lives)).trim() || '✕';
        this.cb.onMiss(activeWord?.id);
        if (lives <= 0) {
          endGame();
          return;
        }
        spawnWord();
      }
      raf = requestAnimationFrame(loop);
    };

    const onKey = (e) => {
      if (['1', '2', '3', '4'].includes(e.key)) {
        controlsEl.querySelector(`.rain-btn[data-key="${e.key}"]`)?.click();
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

  // =========================================================================
  // 07. DİNLE & YAKALA (Audio-First Ear Training — Beats Duolingo/Anki!)
  // =========================================================================
  _renderListen(langData, level, words) {
    const queue = shuffle(words).slice(0, Math.min(10, words.length));
    let idx = 0;
    let score = 0;
    let locked = false;

    const renderStep = () => {
      if (idx >= queue.length) {
        sfx.fanfare();
        this.stage.innerHTML = `
          <div class="result-card">
            <span class="micro-tag">KULAK EĞİTİMİ BİTTİ · ${langData.native} ${level}</span>
            <h2>${score} / ${queue.length}</h2>
            <p>Yazıyı görmeden sadece sesten kelime yakalama refleksin gelişti.</p>
            <div class="result-actions">
              <button class="arena-btn-primary" id="listen-replay">TEKRAR DİNLE ↻</button>
              <button class="arena-btn-outline" id="listen-next">SONRAKİ SEVİYE →</button>
            </div>
          </div>
        `;
        document.getElementById('listen-replay').addEventListener('click', () => this._renderListen(langData, level, words));
        document.getElementById('listen-next').addEventListener('click', () => this.cb.onNextLevel());
        return;
      }

      locked = false;
      const item = queue[idx];
      const poolAll = words.length >= 4 ? words : Object.values(langData.levels).flat();
      const distractors = shuffle(poolAll.filter((w) => w.id !== item.id)).slice(0, 3);
      const options = shuffle([item, ...distractors]);

      this.stage.innerHTML = `
        <div class="listen-arena">
          <div class="blitz-top">
            <span class="micro-tag">SES ${idx + 1} / ${queue.length} · ${langData.native} ${level}</span>
            <span class="micro-tag">SPACE: TEKRAR ÇAL</span>
          </div>

          <div class="listen-stage-card" id="listen-play-card">
            <div class="wave-bars" id="wave-bars">
              <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
            </div>
            <button class="arena-btn-primary" id="listen-play-btn">🔊 KELİMEYİ DİNLE</button>
            <div class="listen-reveal" id="listen-reveal">Yazı gizli — kulağınla yakala</div>
          </div>

          <div class="blitz-options" id="listen-options">
            ${options
              .map(
                (opt, i) => `
              <button class="blitz-opt" data-id="${opt.id}" data-key="${i + 1}">
                <span class="opt-key">${i + 1}</span>
                <span class="opt-text">${escapeHtml(opt.tr)}</span>
              </button>`
              )
              .join('')}
          </div>
        </div>
      `;

      const playAudio = () => {
        const bars = document.getElementById('wave-bars');
        bars?.classList.add('is-playing');
        sfx.speak(item.word, langData.speechLang, item.id);
        setTimeout(() => bars?.classList.remove('is-playing'), 1100);
      };

      document.getElementById('listen-play-btn').addEventListener('click', playAudio);
      setTimeout(playAudio, 180);

      document.getElementById('listen-options').addEventListener('click', (e) => {
        const btn = e.target.closest('.blitz-opt');
        if (!btn || locked) return;
        locked = true;

        this.stage.querySelectorAll('.blitz-opt').forEach((b) => {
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
          this.cb.onMiss(item.id);
        }

        setTimeout(() => {
          idx++;
          renderStep();
        }, 1050);
      });
    };

    const onKey = (e) => {
      if (e.target.matches('input, select, textarea')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        document.getElementById('listen-play-btn')?.click();
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        this.stage.querySelector(`.blitz-opt[data-key="${e.key}"]`)?.click();
      }
    };
    window.addEventListener('keydown', onKey);
    this.cleanup = () => window.removeEventListener('keydown', onKey);
    renderStep();
  }

  // =========================================================================
  // 08. BOSS SINAVI (CEFR Level Mastery Seal — 80% Pass Required!)
  // =========================================================================
  _renderBoss(langData, level, words) {
    const totalQ = Math.min(12, words.length);
    const queue = shuffle(words).slice(0, totalQ);
    let idx = 0;
    let score = 0;
    let locked = false;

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
        this.stage.innerHTML = `
          <div class="result-card ${passed ? 'boss-passed' : ''}">
            <span class="micro-tag">BOSS SINAVI · ${langData.native} ${level}</span>
            <h2>${passed ? '👑 MÜHÜR KAZANILDI' : 'SINAV BAŞARISIZ'}</h2>
            <div class="boss-score-big">${score} / ${totalQ} (%${pct})</div>
            <p>${passed ? `${langData.trName} ${level} seviye mührünü açtın (+150 Bonus XP)!` : 'Mührü açmak için en az %80 (10/12) doğruluk gerekiyor. Zayıf kelimelerini çalışıp tekrar dene.'}</p>
            <div class="result-actions">
              <button class="arena-btn-primary" id="boss-replay">${passed ? 'SONRAKİ SEVİYE →' : 'TEKRAR DENE ↻'}</button>
            </div>
          </div>
        `;
        document.getElementById('boss-replay').addEventListener('click', () => {
          if (passed) this.cb.onNextLevel();
          else this._renderBoss(langData, level, words);
        });
        return;
      }

      locked = false;
      const item = queue[idx];
      const poolAll = words.length >= 4 ? words : Object.values(langData.levels).flat();
      const distractors = shuffle(poolAll.filter((w) => w.id !== item.id)).slice(0, 3);
      const options = shuffle([item, ...distractors]);
      // Mix 3 boss styles: 0 = Target->TR, 1 = TR->Target, 2 = Audio-only
      const style = idx % 3;

      this.stage.innerHTML = `
        <div class="blitz-arena">
          <div class="blitz-top">
            <span class="micro-tag">👑 BOSS ${idx + 1} / ${totalQ} · ${style === 2 ? 'SESLİ SINAV' : style === 1 ? 'TR → ' + langData.native : langData.native + ' → TR'}</span>
            <span class="micro-tag">DOĞRU: ${score} · HEDEF: %80</span>
          </div>
          <div class="book-progress-bar"><i style="width:${Math.round((idx / totalQ) * 100)}%"></i></div>

          <div class="blitz-prompt-card boss-card">
            ${
              style === 2
                ? `<button class="arena-btn-primary" id="boss-speak">🔊 SESİ DİNLE & YAKALA</button>`
                : `<div class="blitz-word">${style === 1 ? escapeHtml(item.tr) : formatWordHTML(item.word, langData.code)}</div>`
            }
          </div>

          <div class="blitz-options" id="boss-options">
            ${options
              .map(
                (opt, i) => `
              <button class="blitz-opt" data-id="${opt.id}" data-key="${i + 1}">
                <span class="opt-key">${i + 1}</span>
                <span class="opt-text">${style === 1 ? formatWordHTML(opt.word, langData.code) : escapeHtml(opt.tr)}</span>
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
        const btn = e.target.closest('.blitz-opt');
        if (!btn || locked) return;
        locked = true;

        this.stage.querySelectorAll('.blitz-opt').forEach((b) => {
          if (b.dataset.id === item.id) b.classList.add('is-correct');
        });

        if (btn.dataset.id === item.id) {
          score++;
          const rect = btn.getBoundingClientRect();
          this.cb.onReward(35, item.id, rect.left + rect.width / 2, rect.top, 4);
        } else {
          btn.classList.add('is-wrong');
          this.cb.onMiss(item.id);
        }

        setTimeout(() => {
          idx++;
          renderStep();
        }, 760);
      });
    };

    const onKey = (e) => {
      if (['1', '2', '3', '4'].includes(e.key)) {
        this.stage.querySelector(`.blitz-opt[data-key="${e.key}"]`)?.click();
      }
    };
    window.addEventListener('keydown', onKey);
    this.cleanup = () => window.removeEventListener('keydown', onKey);
    renderStep();
  }

  // =========================================================================
  // 09. YAZAR MODU (Active Typing Recall + Fuzzy Typo Tolerance + Virtual Keys)
  // =========================================================================
  _renderType(langData, level, words) {
    const queue = shuffle(words).slice(0, Math.min(8, words.length));
    let idx = 0;
    let score = 0;
    let locked = false;

    const specialKeys = {
      de: ['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'],
      ru: ['а','б','в','г','д','е','ё','ж','з','и','й','к','л','м','н','о','п','р','с','т','у','ф','х','ц','ч','ш','щ','ъ','ы','ь','э','ю','я'],
      en: [],
    };

    const renderStep = () => {
      if (idx >= queue.length) {
        sfx.fanfare();
        this.stage.innerHTML = `
          <div class="result-card">
            <span class="micro-tag">YAZAR MODU TAMAMLANDI · ${langData.native} ${level}</span>
            <h2>${score} / ${queue.length}</h2>
            <p>Aktif hatırlama (yazarak üretim) uzun süreli hafızayı 3x güçlendirir.</p>
            <div class="result-actions">
              <button class="arena-btn-primary" id="type-replay">YENİ SET ↻</button>
              <button class="arena-btn-outline" id="type-next">SONRAKİ SEVİYE →</button>
            </div>
          </div>
        `;
        document.getElementById('type-replay').addEventListener('click', () => this._renderType(langData, level, words));
        document.getElementById('type-next').addEventListener('click', () => this.cb.onNextLevel());
        return;
      }

      locked = false;
      const item = queue[idx];
      const targetBare = (item.bare || item.word).trim();
      const keys = specialKeys[langData.code] || [];

      this.stage.innerHTML = `
        <div class="type-arena">
          <div class="blitz-top">
            <span class="micro-tag">YAZAR ${idx + 1} / ${queue.length} · ${langData.native} ${level}</span>
            <div class="cipher-tools">
              <button class="arena-btn-outline small" id="type-hint">💡 İLK HARF</button>
              <button class="arena-btn-outline small" id="type-speak">🔊 DİNLE</button>
            </div>
          </div>

          <div class="cipher-clue">
            <span class="micro-tag">TÜRKÇE ANLAMI · ${langData.trName.toUpperCase()} YAZ</span>
            <h3>${escapeHtml(item.tr)}</h3>
            <p class="cipher-sub">
              ${item.translit ? `<span class="translit-pill">${escapeHtml(item.translit)}</span>` : ''}
              ${escapeHtml(item.hint || '')} · (${targetBare.length} harf)
            </p>
          </div>

          <form class="type-form" id="type-form">
            <input type="text" id="type-input" class="type-input" placeholder="${langData.trName} kelimeyi yaz (Enter)..." autocomplete="off" spellcheck="false" />
            <button type="submit" class="arena-btn-primary">KONTROL ET →</button>
          </form>

          <div class="type-feedback" id="type-feedback"></div>

          ${
            keys.length
              ? `<div class="vkeys-wrap" id="vkeys-wrap">
                  ${keys.map((k) => `<button type="button" class="vkey-btn" data-ch="${k}">${k}</button>`).join('')}
                </div>`
              : ''
          }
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
        const nextLen = Math.min(targetBare.length, cur.length + 1);
        input.value = targetBare.slice(0, nextLen);
        input.focus();
        sfx.tick(680);
      });

      document.getElementById('vkeys-wrap')?.addEventListener('click', (e) => {
        const btn = e.target.closest('.vkey-btn');
        if (!btn) return;
        input.value += btn.dataset.ch;
        input.focus();
        sfx.tick(540);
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

        if (dist === 0) {
          score++;
          feedback.innerHTML = `<span class="tf-ok">✓ MÜKEMMEL! ${formatWordHTML(item.word, langData.code)}</span>`;
          const rect = input.getBoundingClientRect();
          this.cb.onReward(50, item.id, rect.left + rect.width / 2, rect.top, 5);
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
  // 10. HAFIZA ZİNCİRİ (3D Face-Down Flip Card Memory Game)
  // =========================================================================
  _renderMemory(langData, level, words) {
    const pairCount = Math.min(6, words.length);
    const picked = shuffle(words).slice(0, pairCount);
    const cards = shuffle([
      ...picked.map((w) => ({
        pairId: w.id,
        side: 'src',
        html: formatWordHTML(w.word, langData.code),
        sub: w.translit || langData.native,
        word: w.word,
      })),
      ...picked.map((w) => ({
        pairId: w.id,
        side: 'tr',
        html: escapeHtml(w.tr),
        sub: 'TÜRKÇE',
        word: w.word,
      })),
    ]);

    let first = null;
    let locked = false;
    let moves = 0;
    let matched = 0;

    this.stage.innerHTML = `
      <div class="memory-arena">
        <div class="match-meta">
          <span class="micro-tag">3D HAFIZA KARTLARI · ${langData.native} ${level}</span>
          <span class="match-timer" id="mem-moves">0 HAMLE</span>
          <span class="micro-tag" id="mem-left">${pairCount} ÇİFT KALDI</span>
        </div>
        <div class="memory-grid" id="memory-grid">
          ${cards
            .map(
              (c, i) => `
            <button class="mem-card" data-idx="${i}">
              <div class="mem-inner">
                <div class="mem-face mem-back">
                  <span class="mem-sigil">◆</span>
                  <span class="micro-tag">${String(i + 1).padStart(2, '0')}</span>
                </div>
                <div class="mem-face mem-front side-${c.side}">
                  <span class="mcard-sub">${escapeHtml(c.sub)}</span>
                  <strong class="mcard-label">${c.html}</strong>
                </div>
              </div>
            </button>`
            )
            .join('')}
        </div>
      </div>
    `;

    document.getElementById('memory-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('.mem-card');
      if (!btn || locked || btn.classList.contains('is-flipped') || btn.classList.contains('is-matched')) return;

      const card = cards[Number(btn.dataset.idx)];
      btn.classList.add('is-flipped');
      sfx.pageFlip();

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
          const stars = moves <= pairCount + 3 ? '★★★' : moves <= pairCount + 7 ? '★★☆' : '★☆☆';
          setTimeout(() => {
            this.stage.innerHTML = `
              <div class="result-card">
                <span class="micro-tag">3D HAFIZA ZİNCİRİ TAMAMLANDI</span>
                <h2>${stars} · ${moves} HAMLE</h2>
                <p>Tüm 3D kart çiftlerini hafızandan eşleştirdin.</p>
                <div class="result-actions">
                  <button class="arena-btn-primary" id="mem-replay">YENİ DESTE ↻</button>
                  <button class="arena-btn-outline" id="mem-next">SONRAKİ SEVİYE →</button>
                </div>
              </div>
            `;
            document.getElementById('mem-replay').addEventListener('click', () => this._renderMemory(langData, level, words));
            document.getElementById('mem-next').addEventListener('click', () => this.cb.onNextLevel());
          }, 550);
        }
      } else {
        locked = true;
        const a = first.btn;
        const b = btn;
        this.cb.onMiss(card.pairId);
        setTimeout(() => {
          a.classList.remove('is-flipped');
          b.classList.remove('is-flipped');
          first = null;
          locked = false;
        }, 720);
      }
    });

    this.cleanup = () => {};
  }
}
