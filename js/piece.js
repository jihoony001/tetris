export const COLORS = {
  I: '#00f0f0',
  O: '#f0f000',
  T: '#a000f0',
  S: '#00f000',
  Z: '#f00000',
  J: '#0000f0',
  L: '#f0a000',
};

export const SHAPES = {
  I: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],
  O: [[1,1],[1,1]],
  T: [[0,1,0],[1,1,1],[0,0,0]],
  S: [[0,1,1],[1,1,0],[0,0,0]],
  Z: [[1,1,0],[0,1,1],[0,0,0]],
  J: [[1,0,0],[1,1,1],[0,0,0]],
  L: [[0,0,1],[1,1,1],[0,0,0]],
};

export const PIECE_TYPES = Object.keys(SHAPES);

export class Piece {
  constructor(type) {
    this.type = type;
    this.color = COLORS[type];
    this.shape = SHAPES[type].map(r => [...r]);
    this.x = type === 'O' ? 4 : 3;
    this.y = 0;
  }

  rotate() {
    const rows = this.shape.length;
    const cols = this.shape[0].length;
    const rotated = [];
    for (let i = 0; i < cols; i++) {
      rotated[i] = [];
      for (let j = 0; j < rows; j++) {
        rotated[i][j] = this.shape[rows - 1 - j][i];
      }
    }
    this.shape = rotated;
  }

  getGhostY(board) {
    let dy = 0;
    while (board.isValidPosition(this, 0, dy + 1)) dy++;
    return this.y + dy;
  }
}
