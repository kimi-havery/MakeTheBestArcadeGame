// Synthesised sound effects: every sound is built from oscillators and
// filtered noise at run time, so the game ships no audio files at all.
// Audio starts only after a user gesture; in screenshot mode it stays off.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  /** Create the context on first gesture; safe to call any time. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freqFrom, freqTo, seconds, type, volume) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqFrom, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t0 + seconds);
      gain.gain.setValueAtTime(volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + seconds + 0.02);
    } catch {
      // Sound is garnish: a failed blip never stops the game.
    }
  }

  _noise(seconds, volume, cutoff) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const length = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t0);
    } catch {
      // As above: never let audio break play.
    }
  }

  shoot() {
    this._tone(880, 320, 0.08, 'square', 0.12);
  }

  explosion(big) {
    this._noise(big ? 0.5 : 0.28, big ? 0.5 : 0.3, big ? 900 : 1400);
    this._tone(big ? 160 : 220, 40, big ? 0.45 : 0.25, 'sawtooth', 0.2);
  }

  pickup() {
    this._tone(660, 1320, 0.09, 'sine', 0.22);
  }

  graze() {
    this._tone(1400, 1900, 0.05, 'sine', 0.1);
  }

  nova() {
    this._tone(180, 2400, 0.6, 'sawtooth', 0.25);
    this._noise(0.7, 0.35, 2400);
  }

  hit() {
    this._tone(300, 60, 0.35, 'sawtooth', 0.35);
    this._noise(0.3, 0.3, 800);
  }

  waveClear() {
    this._tone(523, 523, 0.12, 'triangle', 0.2);
    setTimeout(() => this._tone(659, 659, 0.12, 'triangle', 0.2), 110);
    setTimeout(() => this._tone(784, 784, 0.2, 'triangle', 0.22), 220);
  }
}
