// 6 Interactive Minigame Engines:
// 01. 3D Book Page-Curl Flashcard Deck (book)
// 02. Kinetic Match Matrix (match)
// 03. Blitz Reflex Duel (blitz) — supports Target->TR & TR->Target
// 04. Letter Cipher / Anagram Builder (cipher)
// 05. Sentence Forge / Contextual Cloze (sentence)
// 06. Word Rain Arcade Survival (rain)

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

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export class GameController {
  constructor(stageEl, callbacks) {
    this.stage = stageEl;
    this.cb = callbacks; // { onReward, onMiss, onNextLevel, isLearned, callout, getDirection }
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
      this.stage.innerHTML = `<div class="result-card"><span class="micro-tag">BOŞ DESTE</span><h2>KELİME YOK</h2><p>Bu deste şu an boş. Başka bir seviye seç veya yanlış yaptığın kelimeler burada toplansın.</p></div>`;
      return;
    }
    if (mode === 'book') this._renderBook(langData, level, words);
    else if (mode === 'match') this._renderMatch(langData, level, words);
    else if (mode === 'blitz') this._renderBlitz(langData, level, words);
    else if (mode === 'cipher') this._renderCipher(langData, level, words);
    else if (mode === 'sentence') this._renderSentence(langData, level, words);
    else if (mode === 'rain') this._renderRain(langData, level, words);
  }

  // =========================================================================
  // 01. 3D BOOK PAGE-CURL FLASHCARD DECK (Upgraded with 3D Page Stack + Auto-TTS)
  // =========================================================================
  _renderBook(langData, level, words) {
    let deck = shuffle(words);
    let idx = 0;
    let flipped = false;
    let autoSpeak = false;

    const renderCard = () => {
      const item = deck[idx];
      const learned = this.cb.isLearned(item.id);
      const progressPct = Math.round(((idx + 1) / deck.length) * 100);
      const voiceLabel = sfx.getVoiceLabel(langData.speechLang);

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
                </div>
                <h3 class="book-prompt-label">SAYFAYI ÇEVİR & ANLAMI GÖR</h3>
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
                    <button class="ex-speak-btn" id="book-speak-ex">🔊 CÜMLEYİ DİNLE</button>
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

      if (autoSpeak) sfx.speak(item.word, langData.speechLang);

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

      document.getElementById('book-leaf-slot').addEventListener('click', (e) => {
        if (e.target.closest('#leaf-actions') || e.target.closest('#book-speak-ex')) return;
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
      document.getElementById('book-speak-ex').addEventListener('click', (e) => {
        e.stopPropagation();
        sfx.tick(740);
        sfx.speak(item.ex, langData.speechLang);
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
      document.getElementById('btn-book-know').addEventListener('click', (e) => {
        e.stopPropagation();
        const rect = e.target.getBoundingClientRect();
        this.cb.onReward(25, item.id, rect.left + rect.width / 2, rect.top);
        goNext();
      });
      document.getElementById('btn-book-retry').addEventListener('click', (e) => {
        e.stopPropagation();
        this.cb.onMiss(item.id);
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
            <span class="micro-tag" id="match-left">${pairCount} ÇİFT KALDI</span>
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
          this.cb.onReward(30, card.pairId, rect.left + rect.width / 2, rect.top + rect.height / 2);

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
  // 03. BLITZ REFLEX DUEL (Supports Bidirectional Target<->TR)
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
            <div class="blitz-word">${escapeHtml(reverse ? target.tr : target.word)}</div>
            ${!reverse && target.translit ? `<div class="blitz-translit">${escapeHtml(target.translit)}</div>` : ''}
          </div>

          <div class="blitz-options" id="blitz-options">
            ${options
              .map(
                (opt, i) => `
              <button class="blitz-opt" data-id="${opt.id}" data-key="${i + 1}">
                <span class="opt-key">${i + 1}</span>
                <span class="opt-text">${escapeHtml(reverse ? opt.word : opt.tr)}</span>
              </button>`
              )
              .join('')}
          </div>
        </div>
      `;

      document.getElementById('blitz-speak')?.addEventListener('click', () => {
        sfx.speak(target.word, langData.speechLang);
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
          this.cb.onReward(35, target.id, rect.left + rect.width / 2, rect.top);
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
          sfx.speak(item.word, langData.speechLang);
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
          this.cb.onReward(45, item.id, rect.left + rect.width / 2, rect.top);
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
  // 05. CÜMLE MİMARI (Contextual Sentence Cloze + Full-Sentence TTS)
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

      // Replace bare word (or stem) inside example sentence with glowing blank slot
      const stem = (item.bare || item.word).slice(0, Math.max(4, Math.floor((item.bare || item.word).length * 0.72)));
      const re = new RegExp(`\\b${escapeRegex(stem)}[\\p{L}]*`, 'iu');
      const maskedEx = re.test(item.ex)
        ? escapeHtml(item.ex).replace(new RegExp(`(${escapeRegex(stem)}[^\\s.,!?"]*)`, 'i'), '<span class="cloze-blank" id="cloze-blank">______</span>')
        : `${escapeHtml(item.ex)} <span class="cloze-blank" id="cloze-blank">[ ${escapeHtml(item.tr)} ]</span>`;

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
                <span class="opt-text">${escapeHtml(opt.word)}${opt.translit ? ` <small class="opt-sub">(${escapeHtml(opt.translit)})</small>` : ''}</span>
              </button>`
              )
              .join('')}
          </div>
        </div>
      `;

      document.getElementById('sent-speak').addEventListener('click', () => {
        sfx.speak(item.ex, langData.speechLang);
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
          this.cb.onReward(40, item.id, rect.left + rect.width / 2, rect.top);
          sfx.speak(item.ex, langData.speechLang);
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
  // 06. YAĞMUR ARENASI (60 FPS Arcade Survival Minigame)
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
      dropWordEl.textContent = activeWord.word;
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
        this.cb.onReward(30 + wave * 5, activeWord.id, rect.left + rect.width / 2, rect.top + rect.height / 2);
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
      const speed = 10.5 + wave * 2.4; // % per second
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
}
