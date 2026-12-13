// audio.js — tiny synthesized sound effects (WebAudio, no assets).
// Created lazily on the first user gesture; M toggles mute.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext ?? window.webkitAudioContext;
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  tone(freq, dur, type = 'sine', gain = 0.12, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  click() { this.tone(660, 0.06, 'triangle', 0.08); }
  select() { this.tone(520, 0.07, 'triangle', 0.09); this.tone(780, 0.08, 'triangle', 0.07, 0.05); }
  move() { this.tone(330, 0.08, 'triangle', 0.08); this.tone(440, 0.08, 'triangle', 0.07, 0.06); }
  hit() { this.tone(180, 0.14, 'sawtooth', 0.12); this.tone(90, 0.18, 'square', 0.08, 0.02); }
  fire() { this.tone(220, 0.25, 'sawtooth', 0.1); this.tone(440, 0.2, 'triangle', 0.08, 0.05); }
  heal() { this.tone(523, 0.12, 'sine', 0.1); this.tone(659, 0.12, 'sine', 0.1, 0.09); this.tone(784, 0.2, 'sine', 0.1, 0.18); }
  kill() { this.tone(392, 0.12, 'triangle', 0.1); this.tone(311, 0.12, 'triangle', 0.1, 0.1); this.tone(233, 0.25, 'triangle', 0.1, 0.2); }
  turn() { this.tone(587, 0.1, 'triangle', 0.09); this.tone(880, 0.14, 'triangle', 0.09, 0.08); }
  win() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.11, i * 0.12));
  }
  lose() {
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.1, i * 0.14));
  }
}
