const canvas = document.getElementById("breakoutCanvas");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const livesEl = document.getElementById("lives");
const restartButton = document.getElementById("restart");

const paddle = { w: 116, h: 16, x: 302, y: 470, speed: 520 };
const ball = { x: 360, y: 345, r: 9, vx: 235, vy: -250 };
const keys = new Set();
let bricks;
let score;
let lives;
let running;
let message;
let lastTime;

function resetBreakout() {
  score = 0;
  lives = 3;
  running = true;
  message = "Click or press Space to launch";
  paddle.x = (canvas.width - paddle.w) / 2;
  resetBall();
  bricks = [];
  const colors = ["#ff3da6", "#ffe14f", "#36f6ff", "#72ff6a", "#ff8a36"];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 9; col++) {
      bricks.push({
        x: 42 + col * 70,
        y: 54 + row * 34,
        w: 56,
        h: 22,
        color: colors[row],
        alive: true
      });
    }
  }
  updateHud();
}

function resetBall() {
  ball.x = canvas.width / 2;
  ball.y = 346;
  ball.vx = Math.random() > 0.5 ? 235 : -235;
  ball.vy = -250;
  running = false;
}

function updateHud() {
  scoreEl.textContent = score;
  livesEl.textContent = lives;
}

function launch() {
  if (!running && lives > 0 && bricks.some((brick) => brick.alive)) {
    running = true;
    message = "";
  }
}

function update(dt) {
  if (keys.has("arrowleft") || keys.has("a")) paddle.x -= paddle.speed * dt;
  if (keys.has("arrowright") || keys.has("d")) paddle.x += paddle.speed * dt;
  paddle.x = clamp(paddle.x, 16, canvas.width - paddle.w - 16);

  if (!running) {
    ball.x = paddle.x + paddle.w / 2;
    ball.y = paddle.y - 18;
    return;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  if (ball.x < ball.r || ball.x > canvas.width - ball.r) ball.vx *= -1;
  if (ball.y < ball.r) ball.vy *= -1;

  if (
    ball.y + ball.r > paddle.y &&
    ball.y - ball.r < paddle.y + paddle.h &&
    ball.x > paddle.x &&
    ball.x < paddle.x + paddle.w &&
    ball.vy > 0
  ) {
    const hit = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
    ball.vx = hit * 380;
    ball.vy = -Math.abs(ball.vy) - 9;
  }

  for (const brick of bricks) {
    if (!brick.alive) continue;
    if (ball.x + ball.r < brick.x || ball.x - ball.r > brick.x + brick.w || ball.y + ball.r < brick.y || ball.y - ball.r > brick.y + brick.h) continue;
    brick.alive = false;
    score += 25;
    ball.vy *= -1;
    updateHud();
    break;
  }

  if (ball.y > canvas.height + 24) {
    lives -= 1;
    updateHud();
    if (lives <= 0) {
      running = false;
      message = "Game Over";
    } else {
      message = "Ball escaped. Launch again.";
      resetBall();
    }
  }

  if (!bricks.some((brick) => brick.alive)) {
    running = false;
    message = "Wall cleared";
  }
}

function draw() {
  ctx.fillStyle = "#070713";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawGrid();

  for (const brick of bricks) {
    if (!brick.alive) continue;
    ctx.fillStyle = brick.color;
    ctx.shadowColor = brick.color;
    ctx.shadowBlur = 10;
    ctx.fillRect(brick.x, brick.y, brick.w, brick.h);
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ctx.fillRect(brick.x, brick.y + brick.h - 5, brick.w, 5);
  }

  ctx.fillStyle = "#ffe14f";
  ctx.fillRect(paddle.x, paddle.y, paddle.w, paddle.h);
  ctx.fillStyle = "#ff3da6";
  ctx.fillRect(paddle.x + 14, paddle.y - 6, paddle.w - 28, 6);

  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "#36f6ff";
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  if (message) {
    ctx.fillStyle = "rgba(7,7,19,0.62)";
    ctx.fillRect(0, 216, canvas.width, 92);
    ctx.fillStyle = "#ffe14f";
    ctx.textAlign = "center";
    ctx.font = "52px Courier New, monospace";
    ctx.fillText(message, canvas.width / 2, 274);
  }
}

function drawGrid() {
  ctx.strokeStyle = "rgba(255,255,255,0.055)";
  for (let x = 0; x < canvas.width; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
}

function loop(now) {
  const dt = Math.min(0.033, (now - lastTime) / 1000 || 0);
  lastTime = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

function pointerToCanvas(event) {
  const rect = canvas.getBoundingClientRect();
  return ((event.clientX - rect.left) / rect.width) * canvas.width;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  keys.add(key);
  if (key === " " || key === "enter") launch();
  if (key === "r") resetBreakout();
  if (key.startsWith("arrow")) event.preventDefault();
});

window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));

canvas.addEventListener("pointermove", (event) => {
  paddle.x = clamp(pointerToCanvas(event) - paddle.w / 2, 16, canvas.width - paddle.w - 16);
});
canvas.addEventListener("pointerdown", launch);
restartButton.addEventListener("click", resetBreakout);

resetBreakout();
lastTime = performance.now();
requestAnimationFrame(loop);
