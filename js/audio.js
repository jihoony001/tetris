export class AudioManager {
  constructor() {
    this._ctx = null;
    this.muted = false;
  }

  unlock() {
    if (!this._ctx) {
      this._ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this._ctx.state === 'suspended') this._ctx.resume();
  }

  _tone(freq, dur, type = 'square', vol = 0.08) {
    if (this.muted || !this._ctx) return;
    const osc = this._ctx.createOscillator();
    const gain = this._ctx.createGain();
    osc.connect(gain);
    gain.connect(this._ctx.destination);
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, this._ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this._ctx.currentTime + dur);
    osc.start();
    osc.stop(this._ctx.currentTime + dur);
  }

  playMove() {
    this._tone(200, 0.05, 'square', 0.05);
  }

  playLock() {
    this._tone(150, 0.12, 'square', 0.07);
  }

  playClear(lines) {
    const freqs = [330, 440, 550, 660];
    this._tone(freqs[lines - 1] ?? 660, 0.3, 'sine', 0.12);
    if (lines === 4) setTimeout(() => this._tone(880, 0.3, 'sine', 0.14), 120);
  }

  playGameOver() {
    [440, 330, 220, 110].forEach((f, i) =>
      setTimeout(() => this._tone(f, 0.3, 'sawtooth', 0.08), i * 130)
    );
  }

  setMuted(val) {
    this.muted = val;
  }
}
