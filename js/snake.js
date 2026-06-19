const canvas = document.getElementById("snakeCanvas");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const restartButton = document.getElementById("restart");

const grid = 20;
const cells = canvas.width / grid;
const bestKey = "pixel-party-snake-best";
let best = Number(localStorage.getItem(bestKey) || 0);
let snake;
let direction;
let nextDirection;
let snack;
let score;
let streak;
let speed;
let accumulator;
let lastTime;
let gameOver;

function resetSnake() {
  snake = [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  streak = 0;
  speed = 8;
  accumulator = 0;
  lastTime = performance.now();
  gameOver = false;
  placeSnack();
  updateScores();
}

function placeSnack() {
  do {
    snack = {
      x: Math.floor(Math.random() * cells),
      y: Math.floor(Math.random() * cells)
    };
  } while (snake.some((part) => part.x === snack.x && part.y === snack.y));
}

function updateScores() {
  scoreEl.textContent = score;
  bestEl.textContent = best;
}

function setDirection(x, y) {
  if (direction.x + x === 0 && direction.y + y === 0) return;
  nextDirection = { x, y };
}

function step() {
  direction = nextDirection;
  const head = {
    x: snake[0].x + direction.x,
    y: snake[0].y + direction.y
  };

  const wallHit = head.x < 0 || head.x >= cells || head.y < 0 || head.y >= cells;
  const tailHit = snake.some((part) => part.x === head.x && part.y === head.y);
  if (wallHit || tailHit) {
    gameOver = true;
    return;
  }

  snake.unshift(head);
  if (head.x === snack.x && head.y === snack.y) {
    streak += 1;
    score += 10 + streak * 3;
    speed = Math.min(15, speed + 0.25);
    if (score > best) {
      best = score;
      localStorage.setItem(bestKey, String(best));
    }
    placeSnack();
  } else {
    streak = Math.max(0, streak - 0.03);
    snake.pop();
  }
  updateScores();
}

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!gameOver) {
    accumulator += dt;
    while (accumulator > 1 / speed) {
      step();
      accumulator -= 1 / speed;
    }
  }
  draw();
  requestAnimationFrame(loop);
}

function draw() {
  ctx.fillStyle = "#070713";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawGrid();

  ctx.fillStyle = "#ff3da6";
  ctx.shadowColor = "#ff3da6";
  ctx.shadowBlur = 18;
  ctx.fillRect(snack.x * grid + 4, snack.y * grid + 4, grid - 8, grid - 8);
  ctx.shadowBlur = 0;

  snake.forEach((part, index) => {
    ctx.fillStyle = index === 0 ? "#ffe14f" : index % 2 ? "#72ff6a" : "#36f6ff";
    ctx.fillRect(part.x * grid + 2, part.y * grid + 2, grid - 4, grid - 4);
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ctx.fillRect(part.x * grid + 2, part.y * grid + grid - 7, grid - 4, 5);
  });

  if (gameOver) {
    ctx.fillStyle = "rgba(7,7,19,0.76)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffe14f";
    ctx.textAlign = "center";
    ctx.font = "72px Courier New, monospace";
    ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2 - 8);
    ctx.font = "30px Trebuchet MS, sans-serif";
    ctx.fillText("Press R or Restart", canvas.width / 2, canvas.height / 2 + 42);
  }
}

function drawGrid() {
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= cells; i++) {
    ctx.beginPath();
    ctx.moveTo(i * grid, 0);
    ctx.lineTo(i * grid, canvas.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * grid);
    ctx.lineTo(canvas.width, i * grid);
    ctx.stroke();
  }
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowup", "w"].includes(key)) setDirection(0, -1);
  if (["arrowdown", "s"].includes(key)) setDirection(0, 1);
  if (["arrowleft", "a"].includes(key)) setDirection(-1, 0);
  if (["arrowright", "d"].includes(key)) setDirection(1, 0);
  if (key === "r") resetSnake();
  if (key.startsWith("arrow")) event.preventDefault();
});

restartButton.addEventListener("click", resetSnake);
for (const button of document.querySelectorAll("[data-dir]")) {
  button.addEventListener("click", () => {
    const directionName = button.dataset.dir;
    if (directionName === "up") setDirection(0, -1);
    if (directionName === "down") setDirection(0, 1);
    if (directionName === "left") setDirection(-1, 0);
    if (directionName === "right") setDirection(1, 0);
  });
}
resetSnake();
requestAnimationFrame(loop);
