// Dedicated Physical 3D Minecraft Book & Quill / Lectern Engine
// - Real analog pointer-capture page curl (0deg -> -180deg) with dynamic fold lighting & drop shadow
// - Smooth spring snap completion or spring-back inertia on release
// - 5-sheet staggered physical riffle flip on shuffle / fast turn
// - Enchantment glint on mastered words, keyboard (Space, Arrows, S, 1-4) + touch swipe support
// - GPU-composited transforms only (60-144 FPS)

import { sfx } from './audio.js';
import { formatWordHTML, getNextIntervalLabel } from './srs.js';
import { sprite } from './mc-sprites.js';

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

export class BookEngine {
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
  }

  mount(langData, level, words) {
    this.destroy();
    let deck = shuffle(words);
    let idx = 0;
    let flipped = false;
    let autoSpeak = false;
    let busy = false;

    const triggerRiffle = (onDone) => {
      const riffleWrap = document.getElementById('book-riffle-layer');
      if (!riffleWrap) {
        onDone();
        return;
      }
      busy = true;
      riffleWrap.innerHTML = Array.from(
        { length: 5 },
        (_, i) => `<div class="riffle-sheet" style="--d:${i * 68}ms"></div>`
      ).join('');
      for (let i = 0; i < 4; i++) {
        setTimeout(() => sfx.pageFlip(0.95 + i * 0.08), i * 85);
      }
      setTimeout(() => {
        riffleWrap.innerHTML = '';
        busy = false;
        onDone();
      }, 580);
    };

    const render = () => {
      const item = deck[idx];
      const st = this.cb.getState?.();
      const learned = this.cb.isLearned(item.id);
      const masteredCount = deck.filter((w) => this.cb.isLearned(w.id)).length;
      const isFav = this.cb.isFavorite?.(item.id) || false;
      const progressPct = Math.round(((idx + 1) / deck.length) * 100);
      const voiceLabel = sfx.getVoiceLabel(langData.speechLang, item.id);
      const intAgain = st ? getNextIntervalLabel(st, item.id, 1) : '10 dk';
      const intHard = st ? getNextIntervalLabel(st, item.id, 3) : '1 gün';
      const intGood = st ? getNextIntervalLabel(st, item.id, 4) : '1 gün';
      const intEasy = st ? getNextIntervalLabel(st, item.id, 5) : '4 gün';
      const srsRec = st?.srs?.[item.id];
      const repsCount = srsRec?.reps || 0;
      const statusLabel = learned ? 'USTALAŞILDI' : repsCount > 0 ? 'ÖĞRENİLİYOR' : 'YENİ';
      const nextWord = deck[(idx + 1) % deck.length];

      const levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

      this.stage.innerHTML = `
        <div class="lectern-wrap">
          <div class="lectern-bar">
            <span class="mc-tag">${sprite('book')} KİTAP & TÜY · ${langData.native} ${level}</span>
            <div class="mc-xp-strip"><i style="width:${progressPct}%"></i></div>
            <span class="mc-tag">SAYFA ${idx + 1} / ${deck.length} · USTA ${masteredCount}/${deck.length}</span>
          </div>

          <div class="codex-stage" id="codex-stage">
            <div class="codex-hardcover ${learned ? 'is-enchanted' : ''}" id="book-spread">
              <!-- 4 Authentic Minecraft Gold/Brass Pixel Corner Clasps -->
              <span class="mc-clasp mc-clasp-tl" aria-hidden="true"></span>
              <span class="mc-clasp mc-clasp-tr" aria-hidden="true"></span>
              <span class="mc-clasp mc-clasp-bl" aria-hidden="true"></span>
              <span class="mc-clasp mc-clasp-br" aria-hidden="true"></span>

              <!-- Physical Leather CEFR Index Chapter Tabs on Right Edge -->
              <div class="codex-chapter-tabs" id="codex-chapter-tabs" aria-label="CEFR Bölümleri">
                ${levels
                  .map(
                    (lv) =>
                      `<button class="chapter-tab ${lv === level ? 'is-active' : ''}" data-chapter="${lv}" title="${lv} Bölümüne Geç">${lv}</button>`
                  )
                  .join('')}
              </div>

              <!-- Centered Pixel Book Binding Spine & Crimson Bookmark -->
              <div class="codex-spine" aria-hidden="true">
                <span></span><span></span><span></span>
              </div>
              <div class="codex-ribbon" aria-hidden="true"></div>

              <!-- LEFT PARCHMENT PAGE (Metadata, Hints, Audio, Controls) -->
              <div class="codex-page codex-left">
                <div class="codex-head">
                  <span class="ink-tag">${langData.native} · ${level}</span>
                  <span class="ink-tag">Sayfa ${idx + 1} / ${deck.length}</span>
                </div>

                <div class="codex-left-body">
                  <div class="codex-badges">
                    <span class="ink-stamp">${escapeHtml(item.cat || 'Kelime')}</span>
                    ${learned ? `<span class="wax-seal">${sprite('emerald')} USTALAŞILDI</span>` : ''}
                    ${langData.code === 'de' ? '<span class="ink-gender"><i class="art-der">der</i> · <i class="art-die">die</i> · <i class="art-das">das</i></span>' : ''}
                  </div>

                  <div class="codex-marginalia">
                    <span class="ink-kicker">OKUNUŞ & İPUCU</span>
                    <p class="codex-hint">
                      ${item.translit ? `<strong class="ink-translit">${escapeHtml(item.translit)}</strong><br/>` : ''}
                      ${escapeHtml(item.hint || 'Sağ sayfaya tıkla veya sürükleyip çevir.')}
                    </p>
                  </div>

                  <div class="codex-tools">
                    <button class="ink-btn" id="book-speak">${sprite('noteblock')} ${escapeHtml(voiceLabel)}</button>
                    <button class="ink-btn ${isFav ? 'is-on' : ''}" id="book-fav">${sprite('diamond')} ${isFav ? 'FAVORİDE' : 'FAVORİLE'}</button>
                    <button class="ink-btn ${autoSpeak ? 'is-on' : ''}" id="book-autospeak">${autoSpeak ? 'OTO: AÇIK' : 'OTO: KAPALI'}</button>
                    <button class="ink-btn" id="book-shuffle">↻ KARIŞTIR</button>
                  </div>
                </div>

                <div class="codex-foot">
                  <button class="mc-page-turn-btn" id="book-inline-prev" title="Önceki Sayfa (←)">${sprite('mcPagePrev')} ÖNCEKİ</button>
                  <span class="ink-shortcut">SPACE: ÇEVİR · S: DİNLE</span>
                </div>
              </div>

              <!-- RIGHT INTERACTIVE PHYSICAL TURNING LEAF (EXACT 1:1 WIDTH!) -->
              <div class="codex-leaf-slot" id="book-leaf-slot" title="Sola sürükle veya tıkla">
                <div class="codex-underpage ${flipped ? 'is-revealed' : ''}" id="codex-underpage">
                  <div class="leaf-top-bar">
                    <span class="ink-tag">ÖRNEK CÜMLE & BAĞLAM</span>
                    <span class="ink-tag">${langData.native} · ${level}</span>
                  </div>
                  <div class="codex-right-body">
                    <div class="codex-right-quote">
                      <span class="ink-kicker">KULLANIM ÖRNEĞİ</span>
                      <p class="cq-target">“${escapeHtml(item.ex)}”</p>
                      <p class="cq-tr">${escapeHtml(item.exTr)}</p>
                      <button class="ink-btn small" id="book-right-speak-ex">${sprite('noteblock')} CÜMLEYİ DİNLE (E)</button>
                    </div>
                    <div class="codex-right-stats">
                      <div class="codex-stat-box"><span>DURUM</span><strong>${statusLabel}</strong></div>
                      <div class="codex-stat-box"><span>TEKRAR</span><strong>${repsCount}x</strong></div>
                      <div class="codex-stat-box"><span>KATEGORİ</span><strong>${escapeHtml((item.cat || level).slice(0, 12))}</strong></div>
                    </div>
                  </div>
                  <div class="leaf-bot-bar">
                    <span class="ink-shortcut">Sonraki: ${escapeHtml(nextWord?.cat || level)}</span>
                    <button class="mc-page-turn-btn" id="book-right-next" title="Sonraki Sayfa (→)">SONRAKİ ${sprite('mcPageNext')}</button>
                  </div>
                </div>
                <div class="book-riffle-layer" id="book-riffle-layer" aria-hidden="true"></div>

                <!-- Dynamic cast shadow on underpage while leaf lifts -->
                <div class="leaf-cast-shadow" id="leaf-cast-shadow" aria-hidden="true"></div>

                <div class="book-leaf codex-leaf ${flipped ? 'turned' : ''}" id="book-leaf">
                  <!-- FRONT FACE -->
                  <div class="leaf-face codex-front">
                    <div class="leaf-fold-sheen" id="leaf-fold-sheen"></div>
                    <div class="codex-corner-peel" id="codex-corner"></div>
                    <div class="leaf-top-bar">
                      <span class="ink-tag">${langData.trName.toUpperCase()} ANLAMINI HATIRLA</span>
                      <span class="ink-tag">№ ${String(idx + 1).padStart(2, '0')}</span>
                    </div>
                    <div class="leaf-center-box">
                      <div class="codex-word">${formatWordHTML(item.word, langData.code)}</div>
                      ${item.translit ? `<div class="codex-word-sub">${escapeHtml(item.translit)}</div>` : ''}
                      <div class="codex-rule"></div>
                      <div class="codex-drag-cue">← SÜRÜKLE VEYA TIKLA · CEVABI GÖR</div>
                    </div>
                    <div class="leaf-bot-bar">
                      <button class="mc-page-turn-btn" id="book-inline-next" title="Sonraki Sayfa (→)">SONRAKİ ${sprite('mcPageNext')}</button>
                    </div>
                  </div>

                  <!-- BACK FACE (Left page when flipped!) -->
                  <div class="leaf-face codex-back">
                    <div class="leaf-top-bar">
                      <span class="ink-tag">TÜRKÇE KARŞILIĞI</span>
                      <span class="ink-tag">SM-2 (1–4)</span>
                    </div>
                    <div class="codex-back-word-chip">${formatWordHTML(item.word, langData.code)}</div>
                    <div class="codex-tr">${escapeHtml(item.tr)}</div>
                    <div class="codex-quote mobile-only-quote">
                      <p class="cq-target">“${escapeHtml(item.ex)}”</p>
                      <p class="cq-tr">${escapeHtml(item.exTr)}</p>
                      <button class="ink-btn small" id="book-speak-ex">${sprite('noteblock')} CÜMLEYİ DİNLE</button>
                    </div>
                    <div class="sm2-grid codex-sm2" id="leaf-actions">
                      <button class="sm2-btn sm2-again" data-q="1" data-skey="1"><strong>[1] TEKRAR</strong><span>${intAgain}</span></button>
                      <button class="sm2-btn sm2-hard" data-q="3" data-skey="2"><strong>[2] ZOR</strong><span>${intHard}</span></button>
                      <button class="sm2-btn sm2-good" data-q="4" data-skey="3"><strong>[3] İYİ</strong><span>${intGood}</span></button>
                      <button class="sm2-btn sm2-easy" data-q="5" data-skey="4"><strong>[4] KOLAY</strong><span>${intEasy}</span></button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="book-nav-row">
            <button class="mc-btn" id="book-prev">← ÖNCEKİ YAPRAK</button>
            <button class="mc-btn mc-btn-emerald" id="book-flip-btn">${flipped ? 'ÖN YÜZE DÖN' : 'SAYFAYI ÇEVİR ↻'}</button>
            <button class="mc-btn" id="book-next">SONRAKİ YAPRAK →</button>
          </div>
          <div class="book-dots" id="book-dots" aria-label="Sayfa haritası">
            ${deck
              .map((w, di) => {
                const favCls = this.cb.isFavorite?.(w.id) ? 'is-fav' : '';
                const cls = di === idx ? 'is-cur' : this.cb.isLearned(w.id) ? 'is-done' : '';
                return `<button class="book-dot ${cls} ${favCls}" data-bidx="${di}" title="Sayfa ${di + 1}: ${escapeHtml(w.word)}"></button>`;
              })
              .join('')}
          </div>
        </div>
      `;

      if (autoSpeak) sfx.speak(item.word, langData.speechLang, item.id);

      const codexStage = document.getElementById('codex-stage');
      const hardcover = document.getElementById('book-spread');
      const leaf = document.getElementById('book-leaf');
      const slot = document.getElementById('book-leaf-slot');
      const castShadow = document.getElementById('leaf-cast-shadow');
      const foldSheen = document.getElementById('leaf-fold-sheen');

      // Subtle tactile desk perspective tilt (desktop only)
      if (!window.matchMedia('(pointer: coarse)').matches) {
        codexStage.addEventListener('pointermove', (e) => {
          if (dragId !== null) return;
          const r = codexStage.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width - 0.5;
          const py = (e.clientY - r.top) / r.height - 0.5;
          hardcover.style.transform = `rotateX(${(-py * 6).toFixed(2)}deg) rotateY(${(px * 7).toFixed(2)}deg)`;
        });
        codexStage.addEventListener('pointerleave', () => {
          hardcover.style.transform = 'rotateX(2deg) rotateY(0deg)';
        });
      }

      const updateDynamicLighting = (deg) => {
        // deg in [-180, 0] -> progress in [0, 1]
        const p = Math.min(1, Math.max(0, Math.abs(deg) / 180));
        const liftIntensity = Math.sin(p * Math.PI); // peaks at 90deg
        if (castShadow) castShadow.style.opacity = (liftIntensity * 0.65).toFixed(2);
        if (foldSheen) {
          foldSheen.style.opacity = (liftIntensity * 0.55).toFixed(2);
          foldSheen.style.transform = `translateX(${((1 - p) * 100 - 30).toFixed(1)}%)`;
        }
      };

      const setFlipped = (nextState) => {
        if (busy) return;
        flipped = nextState;
        sfx.pageFlip();
        leaf.style.transition = '';
        leaf.style.transform = '';
        slot.classList.remove('pulse-turn');
        void slot.offsetWidth;
        slot.classList.add('pulse-turn');
        leaf.classList.toggle('turned', flipped);
        document.getElementById('codex-underpage')?.classList.toggle('is-revealed', flipped);
        updateDynamicLighting(flipped ? -180 : 0);
        const btn = document.getElementById('book-flip-btn');
        if (btn) btn.textContent = flipped ? 'ÖN YÜZE DÖN' : 'SAYFAYI ÇEVİR ↻';
      };

      // Analog pointer-capture drag-to-curl (mouse + touch!)
      let dragId = null;
      let startX = 0;
      let lastDeg = 0;
      let moved = false;

      slot.addEventListener('pointerdown', (e) => {
        if (busy || e.target.closest('#leaf-actions') || e.target.closest('#book-speak-ex') || e.target.closest('#book-inline-next') || e.target.closest('#book-right-speak-ex') || e.target.closest('#book-right-next')) return;
        dragId = e.pointerId;
        startX = e.clientX;
        moved = false;
        lastDeg = flipped ? -180 : 0;
        slot.setPointerCapture?.(e.pointerId);
        leaf.style.transition = 'none';
      });

      slot.addEventListener('pointermove', (e) => {
        if (dragId !== e.pointerId) return;
        const dx = e.clientX - startX;
        if (Math.abs(dx) > 8) moved = true;
        const w = Math.max(220, slot.getBoundingClientRect().width);
        const ratio = dx / w;
        const deg = flipped
          ? Math.max(-180, Math.min(0, -180 + ratio * 195))
          : Math.max(-180, Math.min(0, ratio * 195));
        lastDeg = deg;
        // Realistic paper flex: lift Z + subtle vertical bend skew peaks at 90deg!
        const liftCurve = Math.sin((Math.abs(deg) / 180) * Math.PI);
        const lift = liftCurve * 18;
        const skew = (deg < -90 ? 1 : -1) * liftCurve * 3.8;
        leaf.style.transform = `translateZ(${lift.toFixed(1)}px) rotateY(${deg.toFixed(1)}deg) skewY(${skew.toFixed(2)}deg)`;
        updateDynamicLighting(deg);
      });

      const finishDrag = (e) => {
        if (dragId !== e.pointerId) return;
        slot.releasePointerCapture?.(e.pointerId);
        dragId = null;
        leaf.style.transition = '';
        leaf.style.transform = '';
        if (moved) {
          if (!flipped && lastDeg < -52) setFlipped(true);
          else if (flipped && lastDeg > -128) setFlipped(false);
          else updateDynamicLighting(flipped ? -180 : 0);
        }
      };

      slot.addEventListener('pointerup', finishDrag);
      slot.addEventListener('pointercancel', finishDrag);
      slot.addEventListener('click', (e) => {
        if (moved || e.target.closest('#leaf-actions') || e.target.closest('#book-speak-ex') || e.target.closest('#book-inline-next') || e.target.closest('#book-right-speak-ex') || e.target.closest('#book-right-next')) {
          moved = false;
          return;
        }
        setFlipped(!flipped);
      });

      const turnToIndex = (nextIdx, dir) => {
        if (busy) return;
        busy = true;
        sfx.pageFlip(dir === 'next' ? 1.06 : 0.92);
        idx = nextIdx;
        flipped = false;
        render();
        const riffleWrap = document.getElementById('book-riffle-layer');
        if (riffleWrap) {
          riffleWrap.innerHTML = `<div class="codex-turn-sheet ${dir === 'next' ? 'turn-next' : 'turn-prev'}"></div>`;
          setTimeout(() => {
            riffleWrap.innerHTML = '';
            busy = false;
          }, 380);
        } else {
          busy = false;
        }
      };
      const goNext = () => turnToIndex((idx + 1) % deck.length, 'next');
      const goPrev = () => turnToIndex((idx - 1 + deck.length) % deck.length, 'prev');

      document.getElementById('book-flip-btn').addEventListener('click', () => setFlipped(!flipped));
      document.getElementById('book-next').addEventListener('click', goNext);
      document.getElementById('book-prev').addEventListener('click', goPrev);
      document.getElementById('book-inline-next')?.addEventListener('click', (e) => {
        e.stopPropagation();
        goNext();
      });
      document.getElementById('book-right-next')?.addEventListener('click', (e) => {
        e.stopPropagation();
        goNext();
      });
      document.getElementById('book-right-speak-ex')?.addEventListener('click', (e) => {
        e.stopPropagation();
        sfx.noteBlock(580);
        sfx.speakExample(item.ex, langData.speechLang, item.id);
      });
      document.getElementById('book-inline-prev')?.addEventListener('click', (e) => {
        e.stopPropagation();
        goPrev();
      });
      document.getElementById('codex-chapter-tabs')?.addEventListener('click', (e) => {
        const tab = e.target.closest('.chapter-tab');
        if (!tab || busy || tab.dataset.chapter === level) return;
        const targetLv = tab.dataset.chapter;
        triggerRiffle(() => this.cb.onSelectLevel?.(targetLv));
      });
      document.getElementById('book-dots')?.addEventListener('click', (e) => {
        const dot = e.target.closest('.book-dot');
        if (!dot || busy) return;
        const target = Number(dot.dataset.bidx);
        if (target === idx) return;
        turnToIndex(target, target > idx ? 'next' : 'prev');
      });
      document.getElementById('book-speak').addEventListener('click', (e) => {
        e.stopPropagation();
        sfx.noteBlock(660);
        sfx.speak(item.word, langData.speechLang, item.id);
      });
      document.getElementById('book-speak-ex').addEventListener('click', (e) => {
        e.stopPropagation();
        sfx.noteBlock(580);
        sfx.speakExample(item.ex, langData.speechLang, item.id);
      });
      document.getElementById('book-autospeak').addEventListener('click', () => {
        autoSpeak = !autoSpeak;
        sfx.click();
        render();
      });
      document.getElementById('book-fav')?.addEventListener('click', () => {
        this.cb.onToggleFavorite?.(item.id);
        sfx.noteBlock(760);
        render();
      });
      document.getElementById('book-shuffle').addEventListener('click', () => {
        triggerRiffle(() => {
          deck = shuffle(words);
          idx = 0;
          flipped = false;
          render();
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
      if (e.target?.matches?.('input, select, textarea')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        document.getElementById('book-flip-btn')?.click();
      } else if (e.code === 'ArrowRight') {
        document.getElementById('book-next')?.click();
      } else if (e.code === 'ArrowLeft') {
        document.getElementById('book-prev')?.click();
      } else if (e.key.toLowerCase() === 's') {
        document.getElementById('book-speak')?.click();
      } else if (e.key.toLowerCase() === 'e') {
        (document.getElementById('book-right-speak-ex') || document.getElementById('book-speak-ex'))?.click();
      } else if (e.key.toLowerCase() === 'v') {
        document.getElementById('book-fav')?.click();
      } else if (e.key.toLowerCase() === 'r') {
        document.getElementById('book-shuffle')?.click();
      } else if (flipped && ['1', '2', '3', '4'].includes(e.key)) {
        document.querySelector(`#leaf-actions [data-skey="${e.key}"]`)?.click();
      }
    };

    window.addEventListener('keydown', onKey);
    this.cleanup = () => window.removeEventListener('keydown', onKey);
    render();
  }
}
