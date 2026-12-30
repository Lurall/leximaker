// Procedural Web Audio API SFX Engine + Web Speech API TTS
// Zero external audio downloads — 100% real-time synthesized sound design.

class SoundEngine {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.voices = [];
    this.rate = 0.94;
    this.audioCache = new Map();
    this.currentAudio = null;
    this.onVoiceWarning = null;
    this._initVoices();
  }

  toggleRate() {
    this.rate = this.rate < 0.8 ? 0.96 : 0.75;
    this.tick(this.rate < 0.8 ? 480 : 720);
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
    const targetFull = lang.toLowerCase(); // e.g. de-de, en-us, ru-ru
    const targetShort = targetFull.slice(0, 2); // de, en, ru

    const candidates = this.voices.filter((v) => {
      const vl = (v.lang || '').toLowerCase().replace('_', '-');
      return vl === targetFull || vl.startsWith(targetShort + '-');
    });

    if (!candidates.length) return null;

    // Score voices: prefer Google / Microsoft Natural / Online native voices over robotic local SAPI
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

  _ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) this.click();
    return this.enabled;
  }

  // Crisp subtle mechanical hover tick
  tick(freq = 640) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.55, now + 0.03);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  // Architectural button click
  click() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.055);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  // Realistic 3D Book Paper Page-Flip Swish (bandpass-filtered noise sweep)
  pageFlip() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const duration = 0.28;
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
    filter.frequency.setValueAtTime(700, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 0.14);
    filter.frequency.exponentialRampToValueAtTime(900, now + duration);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.09);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  // Escalating combo chime on correct answer
  success(streak = 1) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = 440 * Math.pow(1.06, Math.min(streak, 12));
    const notes = [base, base * 1.25];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.055);
      gain.gain.setValueAtTime(0.001, now + idx * 0.055);
      gain.gain.linearRampToValueAtTime(0.12, now + idx * 0.055 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.26);
    });
  }

  // Muffled low thud on wrong answer
  error() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.18);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  // Cinematic ACE / Rank-Up chord
  fanfare() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [261.63, 329.63, 392.0, 523.25, 659.25];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.05);
      gain.gain.setValueAtTime(0.001, now + i * 0.05);
      gain.gain.linearRampToValueAtTime(0.09, now + i * 0.05 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.05 + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.7);
    });
  }

  // Preymaker-style iris wipe whoosh
  whoosh() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const duration = 0.35;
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
    filter.frequency.setValueAtTime(180, now);
    filter.frequency.exponentialRampToValueAtTime(1600, now + 0.16);
    filter.frequency.exponentialRampToValueAtTime(160, now + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  // Arcade laser zap for Word Rain minigame
  laser() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.11);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1800;
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  // Studio Neural MP3 playback first (works identically in Opera GX/Chrome/Edge/Mobile!)
  // Falls back to native browser Web Speech API if an MP3 is missing.
  speak(text, lang = 'en-US', wordId = null) {
    if (wordId) {
      return this._playCachedMP3(wordId, `./audio/${encodeURIComponent(wordId)}.mp3`, text, lang);
    }
    return this._speakBrowserFallback(text, lang);
  }

  // Play studio-quality Neural MP3 for full example sentences (`ex-{wordId}.mp3`)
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
          `Tarayıcıda ${label} cümle sesi yok — kelime telaffuzları stüdyo MP3 olarak çalışır.`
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
