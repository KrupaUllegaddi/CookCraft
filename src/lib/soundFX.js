// Zero-dependency Web Audio API 8-bit chiptune sound effects synthesizer

const MUTE_STORAGE_KEY = 'cookcraft_sfx_muted';

class SoundFXEngine {
  constructor() {
    this.ctx = null;
    this.muted = this._loadMuted();
  }

  _loadMuted() {
    try {
      return localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }

  isMuted() {
    return this.muted;
  }

  setMuted(nextMuted) {
    this.muted = Boolean(nextMuted);
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, String(this.muted));
    } catch {
      // Ignore storage failures
    }
    return this.muted;
  }

  toggleMuted() {
    const next = this.setMuted(!this.muted);
    if (!next) {
      this.click();
    }
    return next;
  }

  _getContext() {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _playTone({
    freq = 440,
    endFreq = null,
    duration = 0.08,
    type = 'square',
    volume = 0.07,
    delay = 0,
  }) {
    const ctx = this._getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq && endFreq > 0) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.015);
    } catch {
      // Ignore audio errors on locked contexts
    }
  }

  // Crisp 8-bit button tap
  click() {
    this._playTone({
      freq: 640,
      endFreq: 920,
      duration: 0.045,
      type: 'square',
      volume: 0.05,
    });
  }

  // Swinging mini-fridge door open/close chime
  fridgeDoor(opening = true) {
    if (opening) {
      this._playTone({ freq: 523.25, duration: 0.07, type: 'triangle', volume: 0.09, delay: 0 });
      this._playTone({ freq: 659.25, duration: 0.07, type: 'triangle', volume: 0.09, delay: 0.065 });
      this._playTone({ freq: 880.0, duration: 0.12, type: 'square', volume: 0.05, delay: 0.13 });
    } else {
      this._playTone({ freq: 440, endFreq: 196, duration: 0.11, type: 'triangle', volume: 0.09, delay: 0 });
      this._playTone({ freq: 146.83, duration: 0.07, type: 'square', volume: 0.045, delay: 0.08 });
    }
  }

  // Ascending retro laser sweep when scanning ingredients
  scanBeam() {
    this._playTone({
      freq: 260,
      endFreq: 1380,
      duration: 0.34,
      type: 'square',
      volume: 0.055,
      delay: 0,
    });
    this._playTone({
      freq: 390,
      endFreq: 1760,
      duration: 0.28,
      type: 'triangle',
      volume: 0.065,
      delay: 0.08,
    });
  }

  // Woody pop when placing an ingredient on the 3x3 Crafting Table
  craftPlace() {
    this._playTone({
      freq: 210,
      endFreq: 490,
      duration: 0.065,
      type: 'triangle',
      volume: 0.11,
      delay: 0,
    });
    this._playTone({
      freq: 520,
      duration: 0.035,
      type: 'square',
      volume: 0.04,
      delay: 0.025,
    });
  }

  // 4-note RPG level-up fanfare (C5-E5-G5-C6) when claiming XP or crafting a dish
  craftSuccess() {
    const notes = [
      { freq: 523.25, delay: 0, duration: 0.09 }, // C5
      { freq: 659.25, delay: 0.09, duration: 0.09 }, // E5
      { freq: 783.99, delay: 0.18, duration: 0.09 }, // G5
      { freq: 1046.5, delay: 0.27, duration: 0.24 }, // C6
    ];
    notes.forEach((n) => {
      this._playTone({
        freq: n.freq,
        duration: n.duration,
        type: 'square',
        volume: 0.065,
        delay: n.delay,
      });
      this._playTone({
        freq: n.freq / 2,
        duration: n.duration,
        type: 'triangle',
        volume: 0.075,
        delay: n.delay,
      });
    });
  }

  // Short 8-bit chirp/alert when tapping the Chef Mascot
  mascotChirp(isAlert = true) {
    if (isAlert) {
      this._playTone({ freq: 784, duration: 0.06, type: 'square', volume: 0.055, delay: 0 });
      this._playTone({ freq: 1046.5, duration: 0.09, type: 'square', volume: 0.06, delay: 0.065 });
    } else {
      this._playTone({ freq: 523.25, duration: 0.06, type: 'triangle', volume: 0.08, delay: 0 });
      this._playTone({ freq: 659.25, duration: 0.08, type: 'triangle', volume: 0.08, delay: 0.065 });
    }
  }
}

export const sfx = new SoundFXEngine();
export default sfx;
