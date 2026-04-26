const LINE_SCORES = [0, 100, 300, 500, 800];

export class ScoreManager {
  constructor() {
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.highScore = this._load();
  }

  addLines(count) {
    const pts = (LINE_SCORES[count] ?? 0) * this.level;
    this.score += pts;
    this.lines += count;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this._save();
    }
    return pts;
  }

  checkLevelUp() {
    const next = Math.floor(this.lines / 10) + 1;
    if (next !== this.level) {
      this.level = next;
      return true;
    }
    return false;
  }

  getFallInterval() {
    return Math.max(100, 1000 - (this.level - 1) * 90);
  }

  reset() {
    this.score = 0;
    this.lines = 0;
    this.level = 1;
  }

  _save() {
    try { localStorage.setItem('tetris-hs', String(this.highScore)); } catch (_) {}
  }

  _load() {
    try { return parseInt(localStorage.getItem('tetris-hs') ?? '0', 10) || 0; } catch (_) { return 0; }
  }
}
