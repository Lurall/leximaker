// Authentic Minecraft-Inspired Procedural Sound Engine + 1080 Studio Neural MP3 Player
// Zero external SFX downloads — crisp Web Audio synthesis + cached Microsoft Neural MP3s.

class SoundEngine {
  constructor() {
    this.enabled = true;
    this.ambientMode = 'off'; // 'off' | 'c418' | 'rain'
    this.ambientOn = false;
    this.ambientTimer = 0;
    this.rainSource = null;
    this.ctx = null;
    this.voices = [];
    this.rate = 1.0;
    this.audioCache = new Map();
    this.sfxBuffers = new Map();
    this.sfxLoading = new Set();
    this.currentAudio = null;
    this.onVoiceWarning = null;
    this._initVoices();
  }

  // Lazy-decode authentic local Minecraft .ogg SFX into WebAudio AudioBuffer (0-latency playback, procedural fallback)
  _playRealOgg(key, path, volume = 0.24, rate = 1.0) {
    const ctx = this._ensureCtx();
    if (!ctx) return false;
    const buf = this.sfxBuffers.get(key);
    if (buf) {
      try {
        const src = ctx.createBufferSource();
        const gain = ctx.createGain();
        src.buffer = buf;
        src.playbackRate.value = rate;
        gain.gain.value = volume;
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start();
        return true;
      } catch {
        return false;
      }
    }
    if (!this.sfxLoading.has(key) && typeof fetch === 'function') {
      this.sfxLoading.add(key);
      fetch(path)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((ab) => (ab ? ctx.decodeAudioData(ab) : null))
        .then((decoded) => {
          if (decoded) this.sfxBuffers.set(key, decoded);
        })
        .catch(() => {});
    }
    return false;
  }

  // 3-Mode Cozy Minecraft Soundscape: off -> C418 pentatonic -> real Minecraft Rain (.ogg loop)
  toggleAmbient() {
    clearTimeout(this.ambientTimer);
    this._stopRain();
    if (this.ambientMode === 'off') this.ambientMode = 'c418';
    else if (this.ambientMode === 'c418') this.ambientMode = 'rain';
    else this.ambientMode = 'off';
    this.ambientOn = this.ambientMode !== 'off';
    if (this.ambientOn && !this.enabled) this.enabled = true;
    if (this.ambientMode === 'c418') this._playAmbientChord();
    else if (this.ambientMode === 'rain') this._startRain();
    return this.ambientMode;
  }

  _stopRain() {
    if (this.rainSource) {
      try { this.rainSource.stop(); } catch {}
      this.rainSource = null;
    }
  }

  _startRain() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const playBuf = (buf) => {
      if (this.ambientMode !== 'rain') return;
      this._stopRain();
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = buf;
      src.loop = true;
      gain.gain.value = 0.14;
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      this.rainSource = src;
    };
    const cached = this.sfxBuffers.get('rain1');
    if (cached) {
      playBuf(cached);
      return;
    }
    fetch('./assets/minecraft/sounds/ambient/weather/rain1.ogg')
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((ab) => (ab ? ctx.decodeAudioData(ab) : null))
      .then((decoded) => {
        if (decoded) {
          this.sfxBuffers.set('rain1', decoded);
          playBuf(decoded);
        }
      })
      .catch(() => {});
  }

  villager() {
    this._playRealOgg('villager', './assets/minecraft/sounds/mob/villager/idle1.ogg', 0.22, 0.96 + Math.random() * 0.08);
  }

  chestClose() {
    this._playRealOgg('chestClose', './assets/minecraft/sounds/block/close.ogg', 0.18, 1.0);
  }

  mobHit() {
    if (this._playRealOgg('mobHit', './assets/minecraft/sounds/mob/endermen/hit1.ogg', 0.22, 0.9 + Math.random() * 0.2)) return;
    this.bow();
  }

  mobDeath() {
    if (this._playRealOgg('mobDeath', './assets/minecraft/sounds/mob/endermen/death.ogg', 0.2, 1.05)) return;
    this.success(3);
  }

  // Minecraft TNT Boom & Shockwave
  explosion() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const duration = 0.55;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 1.8);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(420, now);
    flt.frequency.exponentialRampToValueAtTime(65, now + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    noise.connect(flt);
    flt.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  // Trident Channeling Lightning Strike
  lightning() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.28);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  _playAmbientChord() {
    if (this.ambientMode !== 'c418') return;
    const ctx = this._ensureCtx();
    if (ctx) {
      const scale = [220.0, 246.94, 293.66, 329.63, 392.0, 440.0, 587.33]; // A minor / D pentatonic
      const root = scale[Math.floor(Math.random() * 4)];
      const fifth = scale[Math.min(scale.length - 1, Math.floor(Math.random() * scale.length))];
      const now = ctx.currentTime;
      [root, fifth].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const flt = ctx.createBiquadFilter();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, now + idx * 0.28);
        flt.type = 'lowpass';
        flt.frequency.value = 680;
        gain.gain.setValueAtTime(0.0001, now + idx * 0.28);
        gain.gain.linearRampToValueAtTime(0.032, now + idx * 0.28 + 0.65);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.28 + 3.8);
        osc.connect(flt);
        flt.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.28);
        osc.stop(now + idx * 0.28 + 4.0);
      });
    }
    this.ambientTimer = setTimeout(() => this._playAmbientChord(), 4200 + Math.random() * 2800);
  }

  _initVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const load = () => {
      const list = window.speechSynthesis.getVoices();
      if (list && list.length) this.voices = list;
    };
    load();
    window.speechSynthesis.addEventListener?.('voiceschanged', load);
    window.speechSynthesis.onvoiceschanged = load;
  }

  _pickBestVoice(lang) {
    if (!this.voices.length && 'speechSynthesis' in window) {
      this.voices = window.speechSynthesis.getVoices() || [];
    }
    const targetFull = lang.toLowerCase();
    const targetShort = targetFull.slice(0, 2);
    const candidates = this.voices.filter((v) => {
      const vl = (v.lang || '').toLowerCase().replace('_', '-');
      return vl === targetFull || vl.startsWith(targetShort + '-');
    });
    if (!candidates.length) return null;
    const score = (v) => {
      const name = (v.name || '').toLowerCase();
      const vl = (v.lang || '').toLowerCase().replace('_', '-');
      let s = 0;
      if (vl === targetFull) s += 30;
      if (name.includes('natural')) s += 50;
      if (name.includes('google')) s += 45;
      if (name.includes('online')) s += 35;
      if (name.includes('neural')) s += 40;
      if (name.includes('microsoft')) s += 10;
      if (v.localService === false) s += 15;
      return s;
    };
    candidates.sort((a, b) => score(b) - score(a));
    return candidates[0];
  }

  toggleRate() {
    this.rate = this.rate < 0.85 ? 1.0 : 0.75;
    this.tick(this.rate < 0.85 ? 480 : 720);
    return this.rate;
  }

  getVoiceLabel(lang, wordId = null) {
    if (wordId) {
      const map = { de: 'Katja Neural', en: 'Aria Neural', ru: 'Svetlana Neural' };
      return map[lang.slice(0, 2)] || 'Neural HD';
    }
    const v = this._pickBestVoice(lang);
    if (!v) return 'Ses Yok';
    return v.name.replace(/Microsoft |Google |Online \(Natural\) - /gi, '').slice(0, 18);
  }

  _ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) this.click();
    return this.enabled;
  }

  // Subtle Minecraft stone slot tick
  tick(freq = 580) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.5, now + 0.028);
    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = 1400;
    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
    osc.connect(flt);
    flt.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.036);
  }

  // Classic Minecraft Stone Button Click (real click.ogg with procedural fallback)
  click() {
    if (this._playRealOgg('click', './assets/minecraft/sounds/random/click.ogg', 0.26, 0.96 + Math.random() * 0.08)) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.045);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  // Physical Book & Quill parchment page-turn rustle
  pageFlip(pitch = 1.0) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const duration = 0.25;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.55;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(720 * pitch, now);
    filter.frequency.exponentialRampToValueAtTime(2200 * pitch, now + 0.12);
    filter.frequency.exponentialRampToValueAtTime(860 * pitch, now + duration);
    filter.Q.value = 1.5;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  // Authentic Minecraft XP Orb Pickup Ding
  success(streak = 1) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = 780 * Math.pow(1.045, Math.min(streak, 10));
    [base, base * 1.33].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.055);
      gain.gain.setValueAtTime(0.001, now + idx * 0.055);
      gain.gain.linearRampToValueAtTime(0.11, now + idx * 0.055 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.24);
    });
  }

  // Minecraft Note Block Pluck
  noteBlock(freq = 523.25) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  // Minecraft Anvil Metallic Forge Clang (layered with real piston mechanical thump)
  anvil() {
    this._playRealOgg('piston', './assets/minecraft/sounds/tile/piston/out.ogg', 0.14, 1.15);
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [520, 785, 1180].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.94, now + 0.28);
      gain.gain.setValueAtTime(0.08 / (i + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.32);
    });
  }

  // Minecraft Bow & Arrow Twang
  bow() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + 0.12);
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = 640;
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(flt);
    flt.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  // Minecraft Wooden Chest Flip Snap (real block/open.ogg with procedural fallback)
  chest() {
    if (this._playRealOgg('chest', './assets/minecraft/sounds/block/open.ogg', 0.22, 0.95 + Math.random() * 0.1)) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.08);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  // Backwards-compatible alias for bow/laser
  laser() {
    this.bow();
  }

  // Minecraft Shield / Hurt Thud
  error() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.16);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  // Minecraft Level-Up Chime Arpeggio
  fanfare() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [392.0, 523.25, 659.25, 783.99, 1046.5];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.06);
      gain.gain.setValueAtTime(0.001, now + i * 0.06);
      gain.gain.linearRampToValueAtTime(0.09, now + i * 0.06 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 0.48);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.52);
    });
  }

  // Nether/Biome Portal Whoosh (real endermen/portal.ogg with procedural fallback)
  whoosh() {
    if (this._playRealOgg('portal', './assets/minecraft/sounds/mob/endermen/portal.ogg', 0.22, 1.0)) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const duration = 0.3;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(200, now);
    filter.frequency.exponentialRampToValueAtTime(1200, now + 0.14);
    filter.frequency.exponentialRampToValueAtTime(180, now + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  speak(text, lang = 'en-US', wordId = null) {
    if (wordId) {
      return this._playCachedMP3(wordId, `./audio/${encodeURIComponent(wordId)}.mp3`, text, lang);
    }
    return this._speakBrowserFallback(text, lang);
  }

  speakExample(text, lang = 'en-US', wordId = null) {
    if (wordId) {
      const key = `ex-${wordId}`;
      return this._playCachedMP3(key, `./audio/${encodeURIComponent(key)}.mp3`, text, lang);
    }
    return this._speakBrowserFallback(text, lang);
  }

  _playCachedMP3(cacheKey, url, fallbackText, lang) {
    try {
      if (this.currentAudio) {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      }
      let audio = this.audioCache.get(cacheKey);
      if (!audio) {
        audio = new Audio(url);
        audio.preload = 'auto';
        this.audioCache.set(cacheKey, audio);
      }
      audio.preservesPitch = true;
      audio.playbackRate = this.rate;
      audio.currentTime = 0;
      this.currentAudio = audio;
      audio.play().catch(() => {
        this._speakBrowserFallback(fallbackText, lang);
      });
      return true;
    } catch (_) {
      return this._speakBrowserFallback(fallbackText, lang);
    }
  }

  _speakBrowserFallback(text, lang = 'en-US') {
    if (!('speechSynthesis' in window)) return false;
    try {
      const voice = this._pickBestVoice(lang);
      if (!voice) {
        const langNames = { de: 'Almanca', en: 'İngilizce', ru: 'Rusça' };
        const label = langNames[lang.slice(0, 2)] || lang;
        this.onVoiceWarning?.(
          `Tarayıcıda ${label} cümle sesi yok — kelime telaffuzları gömülü Neural MP3 ile çalar.`
        );
        return false;
      }
      const doSpeak = () => {
        const utter = new SpeechSynthesisUtterance(text);
        utter.voice = voice;
        utter.lang = voice.lang || lang;
        utter.rate = this.rate;
        utter.pitch = 1.0;
        window.speechSynthesis.speak(utter);
      };
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
        setTimeout(doSpeak, 60);
      } else {
        doSpeak();
      }
      return true;
    } catch (_) {
      return false;
    }
  }
}

export const sfx = new SoundEngine();
