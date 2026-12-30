// 4 Interactive Minigame Engines:
// 01. 3D Book Page-Curl Flashcard Deck (book)
// 02. Kinetic Match Matrix (match)
// 03. Blitz Reflex Duel (blitz)
// 04. Letter Cipher / Anagram Builder (cipher)

import { sfx } from './audio.js';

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

export class GameController {
  constructor(stageEl, callbacks) {
    this.stage = stageEl;
    this.cb = callbacks; // { onReward(xp, wordId, x, y), onMiss(), onNextLevel(), isLearned(id), callout(msg) }
    this.cleanup = null;
  }

  destroy() {
    if (this.cleanup) {
      this.cleanup();
      this.cleanup = null;
    }
    this.stage.innerHTML = '';
  }

  launch(mode, langData, level) {
    this.destroy();
    const words = langData.levels[level] || [];
    if (!words.length) {
      this.stage.innerHTML = `<div class="empty-msg">Bu seviye için kelime bulunamadı.</div>`;
      return;
    }
    if (mode === 'book') this._renderBook(langData, level, words);
    else if (mode === 'match') this._renderMatch(langData, level, words);
    else if (mode === 'blitz') this._renderBlitz(langData, level, words);
    else if (mode === 'cipher') this._renderCipher(langData, level, words);
  }

  // =========================================================================
  // 01. 3D BOOK PAGE-CURL FLASHCARD DECK
  // =========================================================================
  _renderBook(langData, level, words) {
    let deck = shuffle(words);
    let idx = 0;
    let flipped = false;

    const renderCard = () => {
      const item = deck[idx];
      const learned = this.cb.isLearned(item.id);
      const progressPct = Math.round(((idx + 1) / deck.length) * 100);

      this.stage.innerHTML = `
        <div class="book-arena">
          <div class="book-progress-bar"><i style="width:${progressPct}%"></i></div>
          <div class="book-spread ${flipped ? 'is-flipped' : ''}" id="book-spread">
            <!-- Left Bound Page (Context & Controls) -->
            <div class="book-page book-left">
              <div class="page-head">
                <span class="micro-tag">${langData.native} · ${level}</span>
                <span class="micro-tag">${String(idx + 1).padStart(2, '0')} / ${String(deck.length).padStart(2, '0')}</span>
              </div>
              <div class="book-left-body">
                <span class="cat-badge">${escapeHtml(item.cat || 'Kelime')}</span>
                ${learned ? '<span class="mastered-badge">✓ USTALAŞILDI</span>' : ''}
                <h3 class="book-prompt-label">SAYFAYI ÇEVİR & ANLAMI GÖR</h3>
                <p class="book-hint-box">
                  <strong>İpucu / Okunuş:</strong><br/>
                  ${item.translit ? `<span class="translit-pill">${escapeHtml(item.translit)}</span> ` : ''}
                  ${escapeHtml(item.hint || 'Kartı çevirmek için tıkla veya SPACE tuşuna bas.')}
                </p>
                <div class="book-audio-row">
                  <button class="arena-btn-outline" id="book-speak">🔊 TELAFUZU DİNLE</button>
                  <button class="arena-btn-outline" id="book-shuffle">↻ KARIŞTIR</button>
                </div>
              </div>
              <div class="page-foot">
                <span>SPACE: ÇEVİR · ← →: SAYFA</span>
              </div>
            </div>

            <!-- Right 3D Turning Leaf -->
            <div class="book-leaf-slot" id="book-leaf-slot" title="Sayfayı çevirmek için tıkla">
              <div class="book-leaf ${flipped ? 'turned' : ''}" id="book-leaf">
                <div class="leaf-face leaf-front">
                  <div class="leaf-corner-peel"></div>
                  <span class="micro-tag">${langData.trName.toUpperCase()} KARŞILIĞINI TAHMİN ET</span>
                  <div class="leaf-word">${escapeHtml(item.word)}</div>
                  ${item.translit ? `<div class="leaf-translit">${escapeHtml(item.translit)}</div>` : ''}
                  <div class="leaf-tap-cue">SAYFAYI ÇEVİR ↻</div>
                </div>
                <div class="leaf-face leaf-back">
                  <span class="micro-tag">TÜRKÇE ANLAMI</span>
                  <div class="leaf-tr">${escapeHtml(item.tr)}</div>
                  <div class="leaf-example">
                    <p class="ex-target">“${escapeHtml(item.ex)}”</p>
                    <p class="ex-tr">${escapeHtml(item.exTr)}</p>
                  </div>
                  <div class="leaf-actions" id="leaf-actions">
                    <button class="btn-retry" id="btn-book-retry">TEKRAR ET</button>
                    <button class="btn-know" id="btn-book-know">BİLİYORUM (+25 XP) ✓</button>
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

      const toggleFlip = () => {
        flipped = !flipped;
        sfx.pageFlip();
        const leaf = document.getElementById('book-leaf');
        const spread = document.getElementById('book-spread');
        const btn = document.getElementById('book-flip-btn');
        if (leaf) leaf.classList.toggle('turned', flipped);
        if (spread) spread.classList.toggle('is-flipped', flipped);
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

      document.getElementById('book-leaf-slot').addEventListener('click', (e) => {
        if (e.target.closest('#leaf-actions')) return;
        toggleFlip();
      });
      document.getElementById('book-flip-btn').addEventListener('click', toggleFlip);
      document.getElementById('book-next').addEventListener('click', goNext);
      document.getElementById('book-prev').addEventListener('click', goPrev);
      document.getElementById('book-speak').addEventListener('click', (e) => {
        e.stopPropagation();
        sfx.tick(780);
        sfx.speak(item.word, langData.speechLang);
      });
      document.getElementById('book-shuffle').addEventListener('click', () => {
        sfx.click();
        deck = shuffle(words);
        idx = 0;
        flipped = false;
        renderCard();
      });
      document.getElementById('btn-book-know').addEventListener('click', (e) => {
        e.stopPropagation();
        const rect = e.target.getBoundingClientRect();
        this.cb.onReward(25, item.id, rect.left + rect.width / 2, rect.top);
        goNext();
      });
      document.getElementById('btn-book-retry').addEventListener('click', (e) => {
        e.stopPropagation();
        sfx.tick(420);
        // Push word 3 cards later to review again soon
        deck.splice(Math.min(idx + 4, deck.length), 0, item);
        goNext();
      });
    };

    const onKey = (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        document.getElementById('book-flip-btn')?.click();
      } else if (e.code === 'ArrowRight') {
        document.getElementById('book-next')?.click();
      } else if (e.code === 'ArrowLeft') {
        document.getElementById('book-prev')?.click();
      }
    };

    window.addEventListener('keydown', onKey);
    this.cleanup = () => window.removeEventListener('keydown', onKey);
    renderCard();
  }

  // =========================================================================
  // 02. KINETIC MATCH MATRIX (Turkish <-> Target Pairs)
  // =========================================================================
  _renderMatch(langData, level, words) {
    let round = 1;
    let timerInt = null;

    const startRound = () => {
      if (timerInt) clearInterval(timerInt);
      const picked = shuffle(words).slice(0, 6);
      const cards = shuffle([
        ...picked.map((w) => ({
          uid: w.id + '-src',
          pairId: w.id,
          side: 'src',
          label: w.word,
          sub: w.translit || langData.native,
        })),
        ...picked.map((w) => ({
          uid: w.id + '-tr',
          pairId: w.id,
          side: 'tr',
          label: w.tr,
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
            <span class="micro-tag" id="match-left">6 ÇİFT KALDI</span>
          </div>
          <div class="match-grid" id="match-grid">
            ${cards
              .map(
                (c, i) => `
              <button class="match-card side-${c.side}" data-idx="${i}">
                <span class="mcard-sub">${escapeHtml(c.sub)}</span>
                <strong class="mcard-label">${escapeHtml(c.label)}</strong>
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

      const grid = document.getElementById('match-grid');
      grid.addEventListener('click', (e) => {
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

        // Check match
        if (selected.card.pairId === card.pairId && selected.card.side !== card.side) {
          const prevBtn = selected.btn;
          prevBtn.classList.remove('is-selected');
          btn.classList.remove('is-selected');
          prevBtn.classList.add('is-matched');
          btn.classList.add('is-matched');
          selected = null;
          matchedCount++;

          const rect = btn.getBoundingClientRect();
          this.cb.onReward(30, card.pairId, rect.left + rect.width / 2, rect.top + rect.height / 2);

          const leftEl = document.getElementById('match-left');
          if (leftEl) leftEl.textContent = `${6 - matchedCount} ÇİFT KALDI`;

          if (matchedCount === 6) {
            clearInterval(timerInt);
            sfx.fanfare();
            this.cb.callout(`TEMİZLENDİ · ${elapsed.toFixed(1)}s!`);
            setTimeout(() => {
              this.stage.innerHTML = `
                <div class="result-card">
                  <span class="micro-tag">EŞLEŞTİRME TAMAMLANDI</span>
                  <h2>${elapsed.toFixed(1)} SANİYE</h2>
                  <p>${langData.trName} ${level} seviyesinden 6 çifti hatasız temizledin.</p>
                  <div class="result-actions">
                    <button class="arena-btn-primary" id="match-again">YENİ TUR (+6 KELİME) →</button>
                    <button class="arena-btn-outline" id="match-next-lvl">SONRAKİ SEVİYE</button>
                  </div>
                </div>
              `;
              document.getElementById('match-again').addEventListener('click', () => {
                round++;
                startRound();
              });
              document.getElementById('match-next-lvl').addEventListener('click', () => {
                this.cb.onNextLevel();
              });
            }, 420);
          }
        } else {
          locked = true;
          const prevBtn = selected.btn;
          prevBtn.classList.add('is-wrong');
          btn.classList.add('is-wrong');
          this.cb.onMiss();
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
  // 03. BLITZ REFLEX DUEL (Timed 4-Choice Sprint)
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
        document.getElementById('blitz-replay').addEventListener('click', () => {
          this._renderBlitz(langData, level, words);
        });
        document.getElementById('blitz-next-lvl').addEventListener('click', () => {
          this.cb.onNextLevel();
        });
        return;
      }

      answered = false;
      const target = queue[qIdx];
      const distractors = shuffle(words.filter((w) => w.id !== target.id)).slice(0, 3);
      const options = shuffle([target, ...distractors]);

      this.stage.innerHTML = `
        <div class="blitz-arena">
          <div class="blitz-top">
            <span class="micro-tag">SORU ${qIdx + 1} / ${totalQ}</span>
            <button class="arena-btn-outline small" id="blitz-speak">🔊 DİNLE</button>
          </div>
          <div class="blitz-timer-track"><div class="blitz-timer-fill" id="blitz-bar"></div></div>

          <div class="blitz-prompt-card">
            <span class="cat-badge">${escapeHtml(target.cat || level)}</span>
            <div class="blitz-word">${escapeHtml(target.word)}</div>
            ${target.translit ? `<div class="blitz-translit">${escapeHtml(target.translit)}</div>` : ''}
          </div>

          <div class="blitz-options" id="blitz-options">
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

      document.getElementById('blitz-speak').addEventListener('click', () => {
        sfx.speak(target.word, langData.speechLang);
      });

      const resolveAnswer = (chosenId, btnEl) => {
        if (answered) return;
        answered = true;
        cancelAnimationFrame(rafTimer);

        const allBtns = this.stage.querySelectorAll('.blitz-opt');
        allBtns.forEach((b) => {
          if (b.dataset.id === target.id) b.classList.add('is-correct');
        });

        if (chosenId === target.id) {
          score++;
          const rect = btnEl ? btnEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0 };
          this.cb.onReward(35, target.id, rect.left + rect.width / 2, rect.top);
        } else {
          if (btnEl) btnEl.classList.add('is-wrong');
          this.cb.onMiss();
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

      // Smooth 60fps countdown bar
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
      if (['1', '2', '3', '4'].includes(e.key)) {
        const btn = this.stage.querySelector(`.blitz-opt[data-key="${e.key}"]`);
        if (btn) btn.click();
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
    const queue = shuffle(words).slice(0, 8);
    let idx = 0;

    const renderPuzzle = () => {
      if (idx >= queue.length) {
        sfx.fanfare();
        this.stage.innerHTML = `
          <div class="result-card">
            <span class="micro-tag">ŞİFRE SETİ ÇÖZÜLDÜ · ${langData.native} ${level}</span>
            <h2>8 / 8 KELİME KIRILDI</h2>
            <p>Harf dizilimi ve yazım refleksin kaydedildi.</p>
            <div class="result-actions">
              <button class="arena-btn-primary" id="cipher-replay">YENİ SET BAŞLAT ↻</button>
              <button class="arena-btn-outline" id="cipher-next-lvl">SONRAKİ SEVİYE →</button>
            </div>
          </div>
        `;
        document.getElementById('cipher-replay').addEventListener('click', () => {
          this._renderCipher(langData, level, words);
        });
        document.getElementById('cipher-next-lvl').addEventListener('click', () => {
          this.cb.onNextLevel();
        });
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

        // Bind events
        document.getElementById('cipher-pool').addEventListener('click', (e) => {
          const btn = e.target.closest('.cipher-tile');
          if (!btn) return;
          const tid = Number(btn.dataset.tid);
          const tile = pool.find((t) => t.id === tid);
          if (!tile || tile.used) return;
          tile.used = true;
          picked.push(tile);
          sfx.tick(560 + picked.length * 45);
          checkComplete();
        });

        document.getElementById('cipher-slots').addEventListener('click', (e) => {
          const slotBtn = e.target.closest('.cipher-slot.filled');
          if (!slotBtn) return;
          const sIdx = Number(slotBtn.dataset.slot);
          const removed = picked.splice(sIdx, 1)[0];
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
          sfx.speak(item.word, langData.speechLang);
        });

        document.getElementById('cipher-hint').addEventListener('click', () => {
          const nextPos = picked.length;
          if (nextPos >= letters.length) return;
          const neededChar = letters[nextPos];
          const matchTile = pool.find((t) => !t.used && t.ch === neededChar);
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
          this.cb.onReward(45, item.id, rect.left + rect.width / 2, rect.top);
          setTimeout(() => {
            idx++;
            renderPuzzle();
          }, 720);
        } else {
          paint();
          const slotsEl = document.getElementById('cipher-slots');
          if (slotsEl) slotsEl.classList.add('is-wrong');
          this.cb.onMiss();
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
}
