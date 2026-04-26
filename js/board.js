export function drawCell(ctx, x, y, size, color, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(x + 1, y + 1, size - 2, 4);
  ctx.fillRect(x + 1, y + 1, 4, size - 2);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(x + 1, y + size - 4, size - 2, 3);
  ctx.globalAlpha = 1;
}

export class Board {
  constructor(cols = 10, rows = 20) {
    this.cols = cols;
    this.rows = rows;
    this.grid = this._empty();
  }

  _empty() {
    return Array.from({ length: this.rows }, () => Array(this.cols).fill(null));
  }

  reset() {
    this.grid = this._empty();
  }

  isValidPosition(piece, dx = 0, dy = 0) {
    for (let r = 0; r < piece.shape.length; r++) {
      for (let c = 0; c < piece.shape[r].length; c++) {
        if (!piece.shape[r][c]) continue;
        const nx = piece.x + c + dx;
        const ny = piece.y + r + dy;
        if (nx < 0 || nx >= this.cols || ny >= this.rows) return false;
        if (ny >= 0 && this.grid[ny][nx]) return false;
      }
    }
    return true;
  }

  lockPiece(piece) {
    for (let r = 0; r < piece.shape.length; r++) {
      for (let c = 0; c < piece.shape[r].length; c++) {
        if (!piece.shape[r][c]) continue;
        const x = piece.x + c;
        const y = piece.y + r;
        if (y >= 0) this.grid[y][x] = piece.color;
      }
    }
  }

  getFullLines() {
    const full = [];
    for (let r = 0; r < this.rows; r++) {
      if (this.grid[r].every(cell => cell !== null)) full.push(r);
    }
    return full;
  }

  clearLines(rows) {
    for (const r of [...rows].sort((a, b) => b - a)) {
      this.grid.splice(r, 1);
      this.grid.unshift(Array(this.cols).fill(null));
    }
    return rows.length;
  }

  draw(ctx, cellSize, flashRows = []) {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const color = this.grid[r][c];
        if (color) {
          if (flashRows.includes(r)) {
            ctx.fillStyle = '#ffffff';
            ctx.globalAlpha = 0.9;
            ctx.fillRect(c * cellSize, r * cellSize, cellSize, cellSize);
            ctx.globalAlpha = 1;
          } else {
            drawCell(ctx, c * cellSize, r * cellSize, cellSize, color);
          }
        } else {
          ctx.fillStyle = '#0a0a12';
          ctx.fillRect(c * cellSize + 1, r * cellSize + 1, cellSize - 2, cellSize - 2);
        }
      }
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let r = 0; r <= this.rows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * cellSize);
      ctx.lineTo(this.cols * cellSize, r * cellSize);
      ctx.stroke();
    }
    for (let c = 0; c <= this.cols; c++) {
      ctx.beginPath();
      ctx.moveTo(c * cellSize, 0);
      ctx.lineTo(c * cellSize, this.rows * cellSize);
      ctx.stroke();
    }
  }
}
