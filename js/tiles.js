const boardEl = document.getElementById("tileBoard");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const statusEl = document.getElementById("status");
const restartButton = document.getElementById("restart");
const bestKey = "pixel-party-tiles-best";

let board;
let score;
let best = Number(localStorage.getItem(bestKey) || 0);
let locked = false;

function resetTiles() {
  board = Array.from({ length: 4 }, () => Array(4).fill(0));
  score = 0;
  locked = false;
  statusEl.textContent = "";
  addTile();
  addTile();
  render();
}

function addTile() {
  const empty = [];
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      if (!board[y][x]) empty.push({ x, y });
    }
  }
  if (!empty.length) return;
  const pick = empty[Math.floor(Math.random() * empty.length)];
  board[pick.y][pick.x] = Math.random() < 0.9 ? 2 : 4;
}

function render() {
  boardEl.innerHTML = "";
  for (const row of board) {
    for (const value of row) {
      const cell = document.createElement("div");
      cell.className = `tile-cell${value ? ` filled tile-${Math.min(value, 2048)}` : ""}`;
      cell.textContent = value || "";
      boardEl.append(cell);
    }
  }
  scoreEl.textContent = score;
  bestEl.textContent = best;
}

function slideLine(line) {
  const numbers = line.filter(Boolean);
  const merged = [];
  let gained = 0;
  for (let i = 0; i < numbers.length; i++) {
    if (numbers[i] === numbers[i + 1]) {
      const value = numbers[i] * 2;
      merged.push(value);
      gained += value;
      i++;
    } else {
      merged.push(numbers[i]);
    }
  }
  while (merged.length < 4) merged.push(0);
  return { line: merged, gained };
}

function move(direction) {
  if (locked) return;
  const before = JSON.stringify(board);
  let gained = 0;

  if (direction === "left" || direction === "right") {
    board = board.map((row) => {
      const source = direction === "left" ? row : [...row].reverse();
      const result = slideLine(source);
      gained += result.gained;
      return direction === "left" ? result.line : result.line.reverse();
    });
  } else {
    for (let x = 0; x < 4; x++) {
      const column = [board[0][x], board[1][x], board[2][x], board[3][x]];
      const source = direction === "up" ? column : column.reverse();
      const result = slideLine(source);
      gained += result.gained;
      const output = direction === "up" ? result.line : result.line.reverse();
      for (let y = 0; y < 4; y++) board[y][x] = output[y];
    }
  }

  if (before === JSON.stringify(board)) return;
  score += gained;
  if (score > best) {
    best = score;
    localStorage.setItem(bestKey, String(best));
  }
  addTile();
  render();
  if (board.some((row) => row.includes(2048))) statusEl.textContent = "2048 lit up. Keep climbing.";
  if (!canMove()) {
    locked = true;
    statusEl.textContent = "Board jammed. Hit Restart for a fresh party.";
  }
}

function canMove() {
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const value = board[y][x];
      if (!value) return true;
      if (board[y][x + 1] === value || (board[y + 1] && board[y + 1][x] === value)) return true;
    }
  }
  return false;
}

window.addEventListener("keydown", (event) => {
  const map = {
    arrowup: "up",
    w: "up",
    arrowdown: "down",
    s: "down",
    arrowleft: "left",
    a: "left",
    arrowright: "right",
    d: "right"
  };
  const direction = map[event.key.toLowerCase()];
  if (direction) {
    event.preventDefault();
    move(direction);
  }
  if (event.key.toLowerCase() === "r") resetTiles();
});

let touchStart = null;
boardEl.addEventListener("pointerdown", (event) => {
  touchStart = { x: event.clientX, y: event.clientY };
  boardEl.setPointerCapture(event.pointerId);
});

boardEl.addEventListener("pointerup", (event) => {
  if (!touchStart) return;
  const dx = event.clientX - touchStart.x;
  const dy = event.clientY - touchStart.y;
  touchStart = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
  move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
});

restartButton.addEventListener("click", resetTiles);
resetTiles();
