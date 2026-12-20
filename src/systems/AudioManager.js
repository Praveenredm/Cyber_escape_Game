import { Howler } from 'howler';

/**
 * AudioManager integrates Howler.js global volume/mute control with a
 * zero-error procedural Web Audio synthesizer so every action, pickup,
 * shield pop, crash, and synthwave background pulse works out of the box
 * without missing MP3 files or console errors.
 */
export class AudioManager {
  constructor(settings) {
    this.soundEnabled = settings?.soundEnabled ?? true;
    this.musicEnabled = settings?.musicEnabled ?? true;
    this.masterVolume = settings?.masterVolume ?? 0.7;

    this.ctx = null;
    this.masterGain = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.isMusicPlaying = false;

    Howler.volume(this.masterVolume);
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.masterVolume;
        this.masterGain.connect(this.ctx.destination);
      } catch {
        this.ctx = null;
        return;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.musicEnabled && !this.isMusicPlaying) {
      this.startMusic();
    }
  }

  applySettings({ soundEnabled, musicEnabled, masterVolume }) {
    if (typeof soundEnabled === 'boolean') this.soundEnabled = soundEnabled;
    if (typeof musicEnabled === 'boolean') this.musicEnabled = musicEnabled;
    if (typeof masterVolume === 'number') {
      this.masterVolume = Math.max(0, Math.min(1, masterVolume));
      Howler.volume(this.masterVolume);
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.04);
      }
    }
    if (this.musicEnabled && this.ctx && !this.isMusicPlaying) {
      this.startMusic();
    } else if (!this.musicEnabled) {
      this.stopMusic();
    }
  }

  _tone({ type = 'sine', freq = 440, endFreq = null, duration = 0.12, gain = 0.18, delay = 0 }) {
    if (!this.soundEnabled || !this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Safe fallback
    }
  }

  playClick() {
    this._tone({ type: 'triangle', freq: 620, endFreq: 880, duration: 0.06, gain: 0.1 });
  }

  playLane() {
    this._tone({ type: 'sine', freq: 240, endFreq: 420, duration: 0.07, gain: 0.07 });
  }

  playJump() {
    this._tone({ type: 'triangle', freq: 190, endFreq: 520, duration: 0.16, gain: 0.14 });
  }

  playLand() {
    this._tone({ type: 'sine', freq: 135, endFreq: 55, duration: 0.1, gain: 0.12 });
  }

  playSlide() {
    this._tone({ type: 'sawtooth', freq: 260, endFreq: 110, duration: 0.18, gain: 0.06 });
  }

  playCoin(isBonus = false, combo = 1) {
    const pitchBoost = Math.min(420, Math.max(0, combo - 1) * 28);
    if (isBonus) {
      this._tone({ type: 'triangle', freq: 660 + pitchBoost * 0.5, endFreq: 1320 + pitchBoost, duration: 0.14, gain: 0.14 });
      this._tone({ type: 'sine', freq: 990 + pitchBoost * 0.6, endFreq: 1580 + pitchBoost, duration: 0.18, gain: 0.12, delay: 0.06 });
    } else {
      this._tone({ type: 'sine', freq: 740 + pitchBoost, endFreq: 1120 + pitchBoost, duration: 0.09, gain: 0.1 });
    }
  }

  playMilestone() {
    this._tone({ type: 'triangle', freq: 523.25, endFreq: 523.25, duration: 0.12, gain: 0.15 });
    this._tone({ type: 'triangle', freq: 659.25, endFreq: 659.25, duration: 0.12, gain: 0.15, delay: 0.09 });
    this._tone({ type: 'triangle', freq: 783.99, endFreq: 783.99, duration: 0.14, gain: 0.16, delay: 0.18 });
    this._tone({ type: 'sine', freq: 1046.5, endFreq: 1174.66, duration: 0.32, gain: 0.18, delay: 0.28 });
  }

  playAchievement() {
    this._tone({ type: 'sine', freq: 587.33, endFreq: 587.33, duration: 0.11, gain: 0.13 });
    this._tone({ type: 'triangle', freq: 880, endFreq: 880, duration: 0.12, gain: 0.14, delay: 0.09 });
    this._tone({ type: 'sine', freq: 1174.66, endFreq: 1318.5, duration: 0.26, gain: 0.15, delay: 0.18 });
  }

  playNewRecord() {
    // Celebratory cyber-brass victory fanfare
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    const delays = [0, 0.1, 0.2, 0.32, 0.48, 0.6];
    const durs = [0.14, 0.14, 0.16, 0.22, 0.16, 0.55];
    for (let i = 0; i < notes.length; i++) {
      this._tone({
        type: i === notes.length - 1 ? 'triangle' : 'sawtooth',
        freq: notes[i],
        endFreq: notes[i] * (i === notes.length - 1 ? 1.01 : 1),
        duration: durs[i],
        gain: i === notes.length - 1 ? 0.16 : 0.09,
        delay: delays[i]
      });
    }
    this._tone({ type: 'sine', freq: 261.63, endFreq: 261.63, duration: 0.7, gain: 0.1, delay: 0.6 });
  }

  playPowerUp() {
    this._tone({ type: 'triangle', freq: 440, endFreq: 880, duration: 0.12, gain: 0.14 });
    this._tone({ type: 'triangle', freq: 554, endFreq: 1108, duration: 0.14, gain: 0.12, delay: 0.08 });
    this._tone({ type: 'sine', freq: 659, endFreq: 1318, duration: 0.22, gain: 0.14, delay: 0.16 });
  }

  playShieldBreak() {
    this._tone({ type: 'sawtooth', freq: 680, endFreq: 140, duration: 0.28, gain: 0.16 });
  }

  playCrash() {
    this._tone({ type: 'sawtooth', freq: 180, endFreq: 38, duration: 0.42, gain: 0.24 });
    this._tone({ type: 'square', freq: 95, endFreq: 28, duration: 0.36, gain: 0.18, delay: 0.04 });
  }

  startMusic() {
    if (!this.musicEnabled || !this.ctx || this.isMusicPlaying) return;
    this.isMusicPlaying = true;
    const bassLine = [110, 110, 130.81, 110, 146.83, 146.83, 130.81, 98];
    const arpLine = [440, 523.25, 659.25, 523.25, 587.33, 659.25, 783.99, 659.25];

    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const bassFreq = bassLine[this.musicStep % bassLine.length];
      const arpFreq = arpLine[this.musicStep % arpLine.length];
      this.musicStep += 1;

      try {
        // Warm synth bass pulse
        const bOsc = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bOsc.type = 'sawtooth';
        bOsc.frequency.setValueAtTime(bassFreq * 0.5, now);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(340, now);

        bGain.gain.setValueAtTime(0.0001, now);
        bGain.gain.linearRampToValueAtTime(0.055, now + 0.02);
        bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);

        bOsc.connect(filter);
        filter.connect(bGain);
        bGain.connect(this.masterGain);
        bOsc.start(now);
        bOsc.stop(now + 0.23);

        // Subtle cyber arpeggio every other beat
        if (this.musicStep % 2 === 0) {
          const aOsc = this.ctx.createOscillator();
          const aGain = this.ctx.createGain();
          aOsc.type = 'triangle';
          aOsc.frequency.setValueAtTime(arpFreq, now);
          aGain.gain.setValueAtTime(0.0001, now);
          aGain.gain.linearRampToValueAtTime(0.022, now + 0.015);
          aGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
          aOsc.connect(aGain);
          aGain.connect(this.masterGain);
          aOsc.start(now);
          aOsc.stop(now + 0.21);
        }
      } catch {
        // Ignore transient audio scheduling error
      }
    }, 240);
  }

  stopMusic() {
    this.isMusicPlaying = false;
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  dispose() {
    this.stopMusic();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
