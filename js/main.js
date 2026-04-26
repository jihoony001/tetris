import { Piece, PIECE_TYPES } from './piece.js';
import { Board, drawCell } from './board.js';
import { ScoreManager } from './score.js';
import { AudioManager } from './audio.js';

const COLS = 10;
const ROWS = 20;

class Game {
  constructor() {
    this.boardCanvas = document.getElementById('board');
    this.ctx = this.boardCanvas.getContext('2d');
    this.nextCanvas = document.getElementById('next-canvas');
    this.nextCtx = this.nextCanvas.getContext('2d');
    this.holdCanvas = document.getElementById('hold-canvas');
    this.holdCtx = this.holdCanvas.getContext('2d');

    this.board = new Board(COLS, ROWS);
    this.score = new ScoreManager();
    this.audio = new AudioManager();

    this.state = 'idle';
    this.current = null;
    this.next = null;
    this.held = null;
    this.canHold = true;

    this.lastTime = 0;
    this.dropCounter = 0;
    this.flashRows = [];
    this.flashTimer = 0;
    this.animId = null;

    this.cellSize = 30;
    this.miniSize = 22;

    window.addEventListener('resize', () => this._resize());
    this._resize();
    this._initEvents();
    this._updateUI();
  }

  _resize() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const mobile = vw < 640;

    let cell;
    if (mobile) {
      const byW = Math.floor((vw - 16) / COLS);
      const byH = Math.floor((vh - 175) / ROWS);
      cell = Math.max(16, Math.min(byW, byH));
    } else {
      const byH = Math.floor((vh - 40) * 0.92 / ROWS);
      const byW = Math.floor((vw - 300) / COLS);
      cell = Math.max(24, Math.min(byH, byW, 48));
    }

    this.cellSize = cell;
    this.miniSize = Math.max(15, Math.round(cell * 0.7));

    this.boardCanvas.width = COLS * cell;
    this.boardCanvas.height = ROWS * cell;

    const mw = this.miniSize * 5;
    const mh = Math.round(this.miniSize * 4.6);
    this.nextCanvas.width = mw;
    this.nextCanvas.height = mh;
    this.holdCanvas.width = mw;
    this.holdCanvas.height = mh;

    const panelW = mobile ? COLS * cell : Math.max(100, cell * 4);
    document.getElementById('side-left').style.width = panelW + 'px';
    document.getElementById('side-right').style.width = panelW + 'px';
    if (mobile) {
      document.getElementById('mobile-controls').style.width = (COLS * cell) + 'px';
    }

    this._render();
  }

  _initEvents() {
    document.addEventListener('keydown', e => this._onKey(e));

    const c = this.boardCanvas;
    let sx, sy, st, lastTap = 0;

    c.addEventListener('touchstart', e => {
      e.preventDefault();
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      st = Date.now();
    }, { passive: false });

    c.addEventListener('touchend', e => {
      e.preventDefault();
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const now = Date.now();

      if (dist < 15 && now - st < 250) {
        if (now - lastTap < 300) { this._hardDrop(); lastTap = 0; return; }
        lastTap = now;
        this._rotate();
        return;
      }
      if (Math.abs(dx) > Math.abs(dy)) {
        dx > 0 ? this._move(1) : this._move(-1);
      } else {
        dy > 0 ? this._softDrop() : this._hold();
      }
    }, { passive: false });

    c.addEventListener('touchmove', e => e.preventDefault(), { passive: false });

    document.getElementById('btn-start').addEventListener('click', () => this.start());
    document.getElementById('btn-pause').addEventListener('click', () => this._togglePause());
    document.getElementById('btn-mute').addEventListener('click', () => this._toggleMute());

    const mb = id => document.getElementById(id);
    mb('btn-mleft')?.addEventListener('click', () => this._move(-1));
    mb('btn-mright')?.addEventListener('click', () => this._move(1));
    mb('btn-mrotate')?.addEventListener('click', () => this._rotate());
    mb('btn-mdown')?.addEventListener('click', () => this._softDrop());
    mb('btn-mhold')?.addEventListener('click', () => this._hold());
    mb('btn-mdrop')?.addEventListener('click', () => this._hardDrop());
  }

  start() {
    this.board.reset();
    this.score.reset();
    this.held = null;
    this.canHold = true;
    this.flashRows = [];
    this.flashTimer = 0;
    this.next = new Piece(this._rand());
    this.state = 'playing';
    this.audio.unlock();
    this._spawn();
    this._updateUI();
    this._hide('overlay');
    document.getElementById('btn-pause').disabled = false;
    document.getElementById('btn-start').textContent = 'RESTART';
    if (this.animId) cancelAnimationFrame(this.animId);
    this.lastTime = performance.now();
    this.dropCounter = 0;
    this.animId = requestAnimationFrame(t => this._loop(t));
  }

  _rand() {
    return PIECE_TYPES[Math.floor(Math.random() * PIECE_TYPES.length)];
  }

  _spawn() {
    this.current = this.next;
    this.next = new Piece(this._rand());
    this.canHold = true;
    if (!this.board.isValidPosition(this.current)) {
      this._gameOver();
    }
  }

  _loop(time) {
    if (this.state !== 'playing') return;
    const delta = time - this.lastTime;
    this.lastTime = time;
    this.dropCounter += delta;

    if (this.flashTimer > 0) {
      this.flashTimer -= delta;
      if (this.flashTimer <= 0) {
        this.flashTimer = 0;
        const count = this.board.clearLines(this.flashRows);
        this.flashRows = [];
        this.score.addLines(count);
        this.score.checkLevelUp();
        this.audio.playClear(count);
        this._updateUI();
        this._spawn();
      }
    } else if (this.dropCounter >= this.score.getFallInterval()) {
      this.dropCounter = 0;
      this._drop();
    }

    this._render();
    this.animId = requestAnimationFrame(t => this._loop(t));
  }

  _drop() {
    if (this.board.isValidPosition(this.current, 0, 1)) {
      this.current.y++;
    } else {
      this._lock();
    }
  }

  _lock() {
    this.board.lockPiece(this.current);
    this.audio.playLock();
    this.dropCounter = 0;
    const full = this.board.getFullLines();
    if (full.length) {
      this.flashRows = full;
      this.flashTimer = 250;
    } else {
      this._spawn();
    }
  }

  _move(dir) {
    if (this.state !== 'playing' || this.flashTimer > 0) return;
    if (this.board.isValidPosition(this.current, dir, 0)) {
      this.current.x += dir;
      this.audio.playMove();
    }
  }

  _rotate() {
    if (this.state !== 'playing' || this.flashTimer > 0) return;
    const saved = this.current.shape.map(r => [...r]);
    this.current.rotate();
    const kicks = [0, 1, -1, 2, -2];
    for (const k of kicks) {
      if (this.board.isValidPosition(this.current, k, 0)) {
        this.current.x += k;
        this.audio.playMove();
        return;
      }
    }
    this.current.shape = saved;
  }

  _softDrop() {
    if (this.state !== 'playing' || this.flashTimer > 0) return;
    if (this.board.isValidPosition(this.current, 0, 1)) {
      this.current.y++;
      this.score.score++;
      this.dropCounter = 0;
      this._updateUI();
    }
  }

  _hardDrop() {
    if (this.state !== 'playing' || this.flashTimer > 0) return;
    let dropped = 0;
    while (this.board.isValidPosition(this.current, 0, 1)) {
      this.current.y++;
      dropped++;
    }
    this.score.score += dropped * 2;
    this._updateUI();
    this._lock();
  }

  _hold() {
    if (this.state !== 'playing' || !this.canHold || this.flashTimer > 0) return;
    this.canHold = false;
    if (this.held) {
      const t = this.held.type;
      this.held = new Piece(this.current.type);
      this.current = new Piece(t);
    } else {
      this.held = new Piece(this.current.type);
      this._spawn();
      return;
    }
    this.audio.playMove();
  }

  _togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this._show('overlay');
      document.getElementById('overlay-title').textContent = 'PAUSED';
      document.getElementById('btn-start').textContent = 'RESUME';
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this._hide('overlay');
      document.getElementById('btn-start').textContent = 'RESTART';
      this.lastTime = performance.now();
      this.animId = requestAnimationFrame(t => this._loop(t));
    }
  }

  _toggleMute() {
    const btn = document.getElementById('btn-mute');
    const nowMuted = btn.dataset.muted !== 'true';
    this.audio.setMuted(nowMuted);
    btn.dataset.muted = String(nowMuted);
    btn.textContent = nowMuted ? '🔇 MUTED' : '🔊 SOUND';
  }

  _gameOver() {
    this.state = 'gameover';
    this.audio.playGameOver();
    this._show('overlay');
    document.getElementById('overlay-title').textContent = 'GAME OVER';
    document.getElementById('btn-start').textContent = 'PLAY AGAIN';
    document.getElementById('btn-pause').disabled = true;
  }

  _updateUI() {
    document.getElementById('score').textContent = this.score.score.toLocaleString();
    document.getElementById('highscore').textContent = this.score.highScore.toLocaleString();
    document.getElementById('level').textContent = this.score.level;
    document.getElementById('lines').textContent = this.score.lines;
  }

  _render() {
    const ctx = this.ctx;
    const cell = this.cellSize;
    ctx.clearRect(0, 0, this.boardCanvas.width, this.boardCanvas.height);
    this.board.draw(ctx, cell, this.flashRows);

    if (this.current && this.state === 'playing') {
      const gy = this.current.getGhostY(this.board);
      if (gy !== this.current.y) {
        for (let r = 0; r < this.current.shape.length; r++) {
          for (let c = 0; c < this.current.shape[r].length; c++) {
            if (!this.current.shape[r][c]) continue;
            const py = gy + r;
            if (py >= 0) drawCell(ctx, (this.current.x + c) * cell, py * cell, cell, this.current.color, 0.2);
          }
        }
      }
      for (let r = 0; r < this.current.shape.length; r++) {
        for (let c = 0; c < this.current.shape[r].length; c++) {
          if (!this.current.shape[r][c]) continue;
          const py = this.current.y + r;
          if (py >= 0) drawCell(ctx, (this.current.x + c) * cell, py * cell, cell, this.current.color);
        }
      }
    }

    this._renderMini(this.nextCtx, this.nextCanvas, this.next);
    this._renderMini(this.holdCtx, this.holdCanvas, this.held);
  }

  _renderMini(ctx, canvas, piece) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#0a0a12';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (!piece) return;
    const m = this.miniSize;
    const ox = Math.floor((canvas.width - piece.shape[0].length * m) / 2);
    const oy = Math.floor((canvas.height - piece.shape.length * m) / 2);
    for (let r = 0; r < piece.shape.length; r++) {
      for (let c = 0; c < piece.shape[r].length; c++) {
        if (!piece.shape[r][c]) continue;
        drawCell(ctx, ox + c * m, oy + r * m, m, piece.color);
      }
    }
  }

  _show(id) { document.getElementById(id).classList.remove('hidden'); }
  _hide(id) { document.getElementById(id).classList.add('hidden'); }

  _onKey(e) {
    if (this.state !== 'playing') {
      if (e.key === 'p' || e.key === 'P') this._togglePause();
      if (e.key === 'Enter') this.start();
      return;
    }
    switch (e.key) {
      case 'ArrowLeft':  e.preventDefault(); this._move(-1); break;
      case 'ArrowRight': e.preventDefault(); this._move(1);  break;
      case 'ArrowDown':  e.preventDefault(); this._softDrop(); break;
      case 'ArrowUp':    e.preventDefault(); this._rotate();   break;
      case 'z': case 'Z': this._rotate(); break;
      case ' ':            e.preventDefault(); this._hardDrop(); break;
      case 'c': case 'C': this._hold(); break;
      case 'p': case 'P': this._togglePause(); break;
    }
  }
}

new Game();
