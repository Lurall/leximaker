// 10 Tactile, Anti-Slop Interactive Minigame & Exam Engines:
// 01. Viral 3D Physical Codex Book (Archival Paper, Leather Spine, Silk Ribbon, Analog Drag-Flip, 5-Sheet Riffle)
// 02. Kinetic Match Matrix + Live SVG Energy Tether Beam
// 03. Blitz Reflex Duel + Codrops Scramble-Decrypt + Circular SVG Chronograph
// 04. Letter Cipher / Mechanical Keycap Anagram Builder
// 05. Sentence Forge / Contextual Cloze + Neural Sentence Audio
// 06. Word Rain Arcade Cockpit + Aimed SVG Turret Laser + Floating +XP
// 07. Listening Arena + 60 FPS Canvas Radial Acoustic Sonar Visualizer
// 08. CEFR Boss Exam / Mastery Seal Challenge
// 09. Active Typing Recall + Fuzzy Typo Tolerance + Virtual Cyrillic/Umlaut Keys
// 10. 3D Holographic Foil Memory Card Game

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

// Codrops-style kinetic text-scramble decrypt effect
function scrambleReveal(el, finalHTML, plainText) {
  if (!el) return;
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜЖДФЯ0123456789';
  let frame = 0;
  const total = 14;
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

export class GameController {
  constructor(stageEl, callbacks) {
    this.stage = stageEl;
    this.cb = callbacks;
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
  // 01. VIRAL 3D PHYSICAL CODEX BOOK (Archival Paper + Analog Drag-Flip + 5-Sheet Riffle)
  // =========================================================================
  _renderBook(langData, level, words) {
    let deck = shuffle(words);
    let idx = 0;
    let flipped = false;
    let autoSpeak = false;

    const triggerRiffle = (onDone) => {
      const riffleWrap = document.getElementById('book-riffle-layer');
      if (!riffleWrap) {
        onDone();
        return;
      }
      riffleWrap.innerHTML = Array.from({ length: 5 }, (_, i) => `<div class="riffle-sheet" style="--d:${i * 75}ms"></div>`).join('');
      riffleWrap.classList.add('is-riffling');
      for (let i = 0; i < 4; i++) {
        setTimeout(() => sfx.pageFlip(), i * 95);
      }
      setTimeout(() => {
        riffleWrap.classList.remove('is-riffling');
        riffleWrap.innerHTML = '';
        onDone();
      }, 620);
    };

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
        <div class="book-arena codex-desk">
          <div class="book-progress-bar"><i style="width:${progressPct}%"></i></div>

          <!-- 3D Physical Hardcover Codex -->
          <div class="codex-stage" id="codex-stage">
            <div class="codex-hardcover" id="book-spread">
              <div class="codex-spine" aria-hidden="true">
                <span></span><span></span><span></span><span></span>
              </div>
              <div class="codex-ribbon" aria-hidden="true"></div>

              <!-- Left Archival Cream Paper Page -->
              <div class="codex-page codex-left">
                <div class="paper-grain"></div>
                <div class="codex-head">
                  <span class="ink-tag">CODEX // ${langData.native} · ${level}</span>
                  <span class="ink-tag">SAYFA ${String(idx + 1).padStart(2, '0')} / ${String(deck.length).padStart(2, '0')}</span>
                </div>

                <div class="codex-left-body">
                  <div class="codex-badges">
                    <span class="ink-stamp">${escapeHtml(item.cat || 'Kelime')}</span>
                    ${learned ? '<span class="wax-seal">✓ USTA</span>' : ''}
                    ${langData.code === 'de' ? '<span class="ink-gender"><i class="art-der">der</i> · <i class="art-die">die</i> · <i class="art-das">das</i></span>' : ''}
                  </div>

                  <div class="codex-marginalia">
                    <span class="ink-kicker">OKUNUŞ & İPUCU</span>
                    <p class="codex-hint">
                      ${item.translit ? `<strong class="ink-translit">${escapeHtml(item.translit)}</strong><br/>` : ''}
                      ${escapeHtml(item.hint || 'Sayfa köşesini tutup sola sürükle veya tıkla.')}
                    </p>
                  </div>

                  <div class="codex-tools">
                    <button class="ink-btn" id="book-speak">🔊 ${escapeHtml(voiceLabel)}</button>
                    <button class="ink-btn ${autoSpeak ? 'is-on' : ''}" id="book-autospeak">${autoSpeak ? 'OTO: AÇIK' : 'OTO: KAPALI'}</button>
                    <button class="ink-btn" id="book-shuffle">↻ RIFFLE</button>
                  </div>
                </div>

                <div class="codex-foot">
                  <span>KÖŞEDEN SÜRÜKLE · SPACE ÇEVİR · S DİNLE</span>
                </div>
              </div>

              <!-- Right Interactive 3D Turning Archival Leaf -->
              <div class="codex-leaf-slot" id="book-leaf-slot" title="Sayfayı sürükle veya tıkla">
                <div class="codex-underpage" aria-hidden="true">
                  <span>SONRAKİ SAYFA</span>
                </div>
                <div class="codex-paper-edges" aria-hidden="true"></div>
                <div class="book-riffle-layer" id="book-riffle-layer" aria-hidden="true"></div>

                <div class="book-leaf codex-leaf ${flipped ? 'turned' : ''}" id="book-leaf">
                  <div class="leaf-face codex-front">
                    <div class="paper-grain"></div>
                    <div class="codex-corner-peel" id="codex-corner"></div>
                    <span class="ink-tag">FOLIO № ${String(idx + 1).padStart(3, '0')}</span>
                    <div class="codex-word">${formatWordHTML(item.word, langData.code)}</div>
                    ${item.translit ? `<div class="codex-word-sub">${escapeHtml(item.translit)}</div>` : ''}
                    <div class="codex-rule"></div>
                    <div class="codex-drag-cue">← KÖŞEDEN ÇEVİR VEYA TIKLA</div>
                  </div>

                  <div class="leaf-face codex-back">
                    <div class="paper-grain"></div>
                    <span class="ink-tag">TÜRKÇE KARŞILIĞI</span>
                    <div class="codex-tr">${escapeHtml(item.tr)}</div>
                    <div class="codex-quote">
                      <p class="cq-target">“${escapeHtml(item.ex)}”</p>
                      <p class="cq-tr">${escapeHtml(item.exTr)}</p>
                      <button class="ink-btn small" id="book-speak-ex">🔊 CÜMLEYİ DİNLE</button>
                    </div>
                    <div class="sm2-grid codex-sm2" id="leaf-actions">
                      <button class="sm2-btn sm2-again" data-q="1"><strong>TEKRAR</strong><span>${intAgain}</span></button>
                      <button class="sm2-btn sm2-hard" data-q="3"><strong>ZOR</strong><span>${intHard}</span></button>
                      <button class="sm2-btn sm2-good" data-q="4"><strong>İYİ</strong><span>${intGood}</span></button>
                      <button class="sm2-btn sm2-easy" data-q="5"><strong>KOLAY</strong><span>${intEasy}</span></button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="book-nav-row">
            <button class="arena-btn-outline" id="book-prev">← ÖNCEKİ YAPRAK</button>
            <button class="arena-btn-primary" id="book-flip-btn">${flipped ? 'ÖN YÜZE DÖN' : 'SAYFAYI ÇEVİR ↻'}</button>
            <button class="arena-btn-outline" id="book-next">SONRAKİ YAPRAK →</button>
          </div>
        </div>
      `;

      if (autoSpeak) sfx.speak(item.word, langData.speechLang, item.id);

      const codexStage = document.getElementById('codex-stage');
      const hardcover = document.getElementById('book-spread');
      const leaf = document.getElementById('book-leaf');
      const slot = document.getElementById('book-leaf-slot');

      // Subtle tactile 3D desk tilt following mouse
      if (!window.matchMedia('(pointer: coarse)').matches) {
        codexStage.addEventListener('pointermove', (e) => {
          const r = codexStage.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width - 0.5;
          const py = (e.clientY - r.top) / r.height - 0.5;
          hardcover.style.transform = `rotateX(${(-py * 7).toFixed(2)}deg) rotateY(${(px * 9).toFixed(2)}deg)`;
        });
        codexStage.addEventListener('pointerleave', () => {
          hardcover.style.transform = 'rotateX(2deg) rotateY(0deg)';
        });
      }

      const setFlipped = (stateBool) => {
        flipped = stateBool;
        sfx.pageFlip();
        if (leaf) {
          leaf.style.transition = '';
          leaf.style.transform = '';
          leaf.classList.toggle('turned', flipped);
        }
        const btn = document.getElementById('book-flip-btn');
        if (btn) btn.textContent = flipped ? 'ÖN YÜZE DÖN' : 'SAYFAYI ÇEVİR ↻';
      };

      // Real analog drag-to-curl page turn (follows exact cursor angle 0 -> -180deg!)
      let dragStart = null;
      let dragged = false;
      slot.addEventListener('pointerdown', (e) => {
        if (e.target.closest('#leaf-actions') || e.target.closest('#book-speak-ex')) return;
        dragStart = e.clientX;
        dragged = false;
        leaf.style.transition = 'none';
      });
      slot.addEventListener('pointermove', (e) => {
        if (dragStart === null) return;
        const dx = e.clientX - dragStart;
        if (Math.abs(dx) > 10) dragged = true;
        const w = slot.getBoundingClientRect().width || 360;
        let deg = flipped ? -180 + Math.max(0, Math.min(180, (dx / w) * 200)) : Math.min(0, Math.max(-180, (dx / w) * 200));
        leaf.style.transform = `rotateY(${deg.toFixed(1)}deg)`;
      });
      const endDrag = (e) => {
        if (dragStart === null) return;
        const dx = e.clientX - dragStart;
        dragStart = null;
        leaf.style.transition = '';
        leaf.style.transform = '';
        if (dragged) {
          if (!flipped && dx < -55) setFlipped(true);
          else if (flipped && dx > 55) setFlipped(false);
        }
      };
      slot.addEventListener('pointerup', endDrag);
      slot.addEventListener('pointerleave', endDrag);
      slot.addEventListener('click', (e) => {
        if (dragged || e.target.closest('#leaf-actions') || e.target.closest('#book-speak-ex')) {
          dragged = false;
          return;
        }
        setFlipped(!flipped);
      });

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

      document.getElementById('book-flip-btn').addEventListener('click', () => setFlipped(!flipped));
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
        triggerRiffle(() => {
          deck = shuffle(words);
          idx = 0;
          flipped = false;
          renderCard();
        });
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
  // 02. KINETIC MATCH MATRIX + LIVE SVG ENERGY TETHER BEAM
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

      this.stage.innerHTML = `
        <div class="match-arena">
          <div class="match-meta">
            <span class="micro-tag">TUR ${round} · ${langData.native} ${level}</span>
            <span class="match-timer" id="match-timer">00.0s</span>
            <span class="micro-tag" id="match-left">${pairCount} ÇİFT KALDI</span>
          </div>
          <div class="match-board-wrap">
            <svg class="tether-svg" id="match-tether-svg"></svg>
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
        </div>
      `;

      const startTs = performance.now();
      timerInt = setInterval(() => {
        elapsed = (performance.now() - startTs) / 1000;
        const el = document.getElementById('match-timer');
        if (el) el.textContent = elapsed.toFixed(1) + 's';
      }, 100);

      const fireTether = (elA, elB) => {
        const svg = document.getElementById('match-tether-svg');
        if (!svg) return;
        const sr = svg.getBoundingClientRect();
        const a = elA.getBoundingClientRect();
        const b = elB.getBoundingClientRect();
        const x1 = a.left + a.width / 2 - sr.left;
        const y1 = a.top + a.height / 2 - sr.top;
        const x2 = b.left + b.width / 2 - sr.left;
        const y2 = b.top + b.height / 2 - sr.top;
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', x1);
        line.setAttribute('y1', y1);
        line.setAttribute('x2', x2);
        line.setAttribute('y2', y2);
        line.setAttribute('class', 'tether-beam');
        svg.appendChild(line);
        setTimeout(() => line.remove(), 420);
      };

      document.getElementById('match-grid').addEventListener('click', (e) => {
        const btn = e.target.closest('.match-card');
        if (!btn || locked || btn.classList.contains('is-matched')) return;

        const card = cards[Number(btn.dataset.idx)];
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
          fireTether(prevBtn, btn);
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
  // 03. BLITZ REFLEX DUEL + CODROPS SCRAMBLE-DECRYPT + SVG CHRONOGRAPH
  // =========================================================================
  _renderBlitz(langData, level, words) {
    const totalQ = Math.min(10, words.length);
    const queue = shuffle(words).slice(0, totalQ);
    let qIdx = 0;
    let score = 0;
    let rafTimer = 0;
    let answered = false;
    const LIMIT_MS = 7500;
    const CIRC = 2 * Math.PI * 34;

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

          <div class="blitz-prompt-card blitz-chrono-card">
            <div class="chrono-ring">
              <svg viewBox="0 0 80 80">
                <circle cx="40" cy="40" r="34" class="chrono-bg" />
                <circle cx="40" cy="40" r="34" class="chrono-arc" id="chrono-arc" stroke-dasharray="${CIRC.toFixed(1)}" stroke-dashoffset="0" />
              </svg>
              <span id="chrono-sec">7.5</span>
            </div>
            <div class="blitz-word-col">
              <span class="cat-badge">${escapeHtml(target.cat || level)}</span>
              <div class="blitz-word" id="blitz-word-display">...</div>
              ${!reverse && target.translit ? `<div class="blitz-translit">${escapeHtml(target.translit)}</div>` : ''}
            </div>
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
      const arc = document.getElementById('chrono-arc');
      const secEl = document.getElementById('chrono-sec');
      const tick = (now) => {
        if (answered) return;
        const left = Math.max(0, 1 - (now - start) / LIMIT_MS);
        if (arc) arc.style.strokeDashoffset = String((1 - left) * CIRC);
        if (secEl) secEl.textContent = ((left * LIMIT_MS) / 1000).toFixed(1);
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
  // 04. HARF KIRICI (Mechanical Keycap Cipher)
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
                <button class="cipher-tile keycap-3d ${tile.used ? 'is-used' : ''}" data-tid="${tile.id}" ${tile.used ? 'disabled' : ''}>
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
      if (e.target.matches('input, select, textarea')) return;
      if (['1', '2', '3', '4'].includes(e.key)) {
        this.stage.querySelector(`.blitz-opt[data-key="${e.key}"]`)?.click();
      }
    };
    window.addEventListener('keydown', onKey);
    this.cleanup = () => window.removeEventListener('keydown', onKey);
    renderStep();
  }

  // =========================================================================
  // 06. YAĞMUR ARENASI (Aimed Turret Laser SVG + Floating +XP Popups)
  // =========================================================================
  _renderRain(langData, level, words) {
    let lives = 3;
    let cleared = 0;
    let wave = 1;
    let activeWord = null;
    let xPct = 50;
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
          <svg class="tether-svg" id="rain-laser-svg"></svg>
          <div class="rain-drop" id="rain-drop">
            <span class="drop-word" id="drop-word">...</span>
            <span class="drop-translit" id="drop-translit"></span>
          </div>
          <div class="rain-turret" aria-hidden="true">▲</div>
          <div class="rain-danger-line"><span>SAVUNMA HATTI</span></div>
        </div>

        <div class="rain-controls" id="rain-controls"></div>
      </div>
    `;

    const skyEl = document.getElementById('rain-sky');
    const dropEl = document.getElementById('rain-drop');
    const dropWordEl = document.getElementById('drop-word');
    const dropTranslitEl = document.getElementById('drop-translit');
    const controlsEl = document.getElementById('rain-controls');

    const fireTurretBeam = (xpGain) => {
      const svg = document.getElementById('rain-laser-svg');
      if (!svg) return;
      const sr = svg.getBoundingClientRect();
      const dr = dropEl.getBoundingClientRect();
      const tx = dr.left + dr.width / 2 - sr.left;
      const ty = dr.top + dr.height / 2 - sr.top;

      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', sr.width * 0.5);
      line.setAttribute('y1', sr.height - 22);
      line.setAttribute('x2', tx);
      line.setAttribute('y2', ty);
      line.setAttribute('class', 'tether-beam');
      svg.appendChild(line);
      setTimeout(() => line.remove(), 340);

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
      yPct = 4;
      xPct = 18 + Math.random() * 64;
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

        const gain = 30 + wave * 5;
        sfx.laser();
        fireTurretBeam(gain);

        const rect = dropEl.getBoundingClientRect();
        this.cb.onReward(gain, activeWord.id, rect.left + rect.width / 2, rect.top + rect.height / 2, 4);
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
      yPct += (10.5 + wave * 2.4) * dt;
      dropEl.style.top = `${yPct}%`;

      if (yPct >= 82) {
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
      if (e.target.matches('input, select, textarea')) return;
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
  // 07. DİNLE & YAKALA + 60 FPS CANVAS RADIAL ACOUSTIC SONAR VISUALIZER
  // =========================================================================
  _renderListen(langData, level, words) {
    const queue = shuffle(words).slice(0, Math.min(10, words.length));
    let idx = 0;
    let score = 0;
    let locked = false;
    let sonarRaf = 0;
    let energy = 0;

    const renderStep = () => {
      cancelAnimationFrame(sonarRaf);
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

          <div class="listen-stage-card">
            <canvas id="sonar-canvas" class="sonar-canvas" width="220" height="140"></canvas>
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

      // Real-time radial acoustic sonar canvas
      const sCanvas = document.getElementById('sonar-canvas');
      const sCtx = sCanvas.getContext('2d');
      const drawSonar = (now) => {
        const t = now * 0.005;
        energy *= 0.96;
        sCtx.clearRect(0, 0, 220, 140);
        const cx = 110;
        const cy = 70;
        for (let ring = 0; ring < 3; ring++) {
          const r = 24 + ring * 16 + Math.sin(t + ring) * (3 + energy * 14);
          sCtx.beginPath();
          sCtx.arc(cx, cy, Math.max(8, r), 0, Math.PI * 2);
          sCtx.strokeStyle = langData.accent;
          sCtx.globalAlpha = 0.22 + energy * 0.55 - ring * 0.06;
          sCtx.lineWidth = ring === 0 ? 2 : 1;
          sCtx.stroke();
        }
        // Harmonic waveform across center
        sCtx.globalAlpha = 0.85;
        sCtx.beginPath();
        for (let x = 20; x <= 200; x += 4) {
          const env = Math.sin(((x - 20) / 180) * Math.PI);
          const y = cy + Math.sin(x * 0.09 + t * 2.5) * env * (4 + energy * 28);
          if (x === 20) sCtx.moveTo(x, y);
          else sCtx.lineTo(x, y);
        }
        sCtx.strokeStyle = '#FFFFFF';
        sCtx.lineWidth = 1.6;
        sCtx.stroke();
        sCtx.globalAlpha = 1;
        sonarRaf = requestAnimationFrame(drawSonar);
      };
      sonarRaf = requestAnimationFrame(drawSonar);

      const playAudio = () => {
        energy = 1.0;
        sfx.speak(item.word, langData.speechLang, item.id);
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
    this.cleanup = () => {
      cancelAnimationFrame(sonarRaf);
      window.removeEventListener('keydown', onKey);
    };
    renderStep();
  }

  // =========================================================================
  // 08. BOSS SINAVI (CEFR Mastery Seal)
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
            <p>${passed ? `${langData.trName} ${level} seviye mührünü açtın (+150 Bonus XP)!` : 'Mührü açmak için en az %80 (10/12) doğruluk gerekiyor.'}</p>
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
      if (e.target.matches('input, select, textarea')) return;
      if (['1', '2', '3', '4'].includes(e.key)) {
        this.stage.querySelector(`.blitz-opt[data-key="${e.key}"]`)?.click();
      }
    };
    window.addEventListener('keydown', onKey);
    this.cleanup = () => window.removeEventListener('keydown', onKey);
    renderStep();
  }

  // =========================================================================
  // 09. YAZAR MODU (Active Typing Recall + Virtual Keys)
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
                  ${keys.map((k) => `<button type="button" class="vkey-btn keycap-3d" data-ch="${k}">${k}</button>`).join('')}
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
        input.value = targetBare.slice(0, Math.min(targetBare.length, cur.length + 1));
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
  // 10. 3D HAFIZA ZİNCİRİ (Holographic Foil Tarot Flip Cards)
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
      })),
      ...picked.map((w) => ({
        pairId: w.id,
        side: 'tr',
        html: escapeHtml(w.tr),
        sub: 'TÜRKÇE',
      })),
    ]);

    let first = null;
    let locked = false;
    let moves = 0;
    let matched = 0;

    this.stage.innerHTML = `
      <div class="memory-arena">
        <div class="match-meta">
          <span class="micro-tag">HOLOGRAFİK 3D KARTLAR · ${langData.native} ${level}</span>
          <span class="match-timer" id="mem-moves">0 HAMLE</span>
          <span class="micro-tag" id="mem-left">${pairCount} ÇİFT KALDI</span>
        </div>
        <div class="memory-grid" id="memory-grid">
          ${cards
            .map(
              (c, i) => `
            <button class="mem-card holo-card" data-idx="${i}">
              <div class="mem-inner">
                <div class="mem-face mem-back">
                  <div class="holo-sheen"></div>
                  <span class="mem-sigil">✦</span>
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

    // Holographic foil pointer shimmer on cards
    const grid = document.getElementById('memory-grid');
    grid.addEventListener('pointermove', (e) => {
      const cardEl = e.target.closest('.holo-card');
      if (!cardEl) return;
      const r = cardEl.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * 100;
      const py = ((e.clientY - r.top) / r.height) * 100;
      cardEl.style.setProperty('--hx', `${px.toFixed(1)}%`);
      cardEl.style.setProperty('--hy', `${py.toFixed(1)}%`);
    });

    grid.addEventListener('click', (e) => {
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
                <p>Tüm holografik 3D kart çiftlerini hafızandan eşleştirdin.</p>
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
