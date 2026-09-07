import "./style.css";

const GRID = 20; // cells per row/column
const TICK_MS = 110; // movement speed
const BEST_KEY = "neon-snake-best";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayHint = document.getElementById("overlay-hint");
const startBtn = document.getElementById("start-btn");

const cell = canvas.width / GRID;

const state = {
  snake: [],
  dir: { x: 1, y: 0 },
  nextDir: { x: 1, y: 0 },
  food: { x: 0, y: 0 },
  score: 0,
  best: Number(localStorage.getItem(BEST_KEY)) || 0,
  running: false,
  paused: false,
  timer: null,
};

bestEl.textContent = String(state.best);

function reset() {
  const mid = Math.floor(GRID / 2);
  state.snake = [
    { x: mid - 1, y: mid },
    { x: mid - 2, y: mid },
    { x: mid - 3, y: mid },
  ];
  state.dir = { x: 1, y: 0 };
  state.nextDir = { x: 1, y: 0 };
  state.score = 0;
  scoreEl.textContent = "0";
  placeFood();
}

function placeFood() {
  while (true) {
    const pos = {
      x: Math.floor(Math.random() * GRID),
      y: Math.floor(Math.random() * GRID),
    };
    const onSnake = state.snake.some((s) => s.x === pos.x && s.y === pos.y);
    if (!onSnake) {
      state.food = pos;
      return;
    }
  }
}

function start() {
  reset();
  state.running = true;
  state.paused = false;
  overlay.classList.add("hidden");
  clearInterval(state.timer);
  state.timer = setInterval(tick, TICK_MS);
  draw();
}

function gameOver() {
  state.running = false;
  clearInterval(state.timer);
  if (state.score > state.best) {
    state.best = state.score;
    localStorage.setItem(BEST_KEY, String(state.best));
    bestEl.textContent = String(state.best);
  }
  overlayTitle.textContent = "Game Over";
  overlayHint.innerHTML = `You scored <strong>${state.score}</strong>.<br />Press Space or Enter to play again.`;
  overlay.classList.remove("hidden");
}

function togglePause() {
  if (!state.running) return;
  state.paused = !state.paused;
  if (state.paused) {
    overlayTitle.textContent = "Paused";
    overlayHint.innerHTML = "Press P to resume.";
    overlay.classList.remove("hidden");
  } else {
    overlay.classList.add("hidden");
  }
}

function tick() {
  if (state.paused) return;

  state.dir = state.nextDir;
  const head = state.snake[0];
  const next = { x: head.x + state.dir.x, y: head.y + state.dir.y };

  const hitWall = next.x < 0 || next.y < 0 || next.x >= GRID || next.y >= GRID;
  const hitSelf = state.snake.some((s) => s.x === next.x && s.y === next.y);
  if (hitWall || hitSelf) {
    gameOver();
    return;
  }

  state.snake.unshift(next);

  if (next.x === state.food.x && next.y === state.food.y) {
    state.score += 1;
    scoreEl.textContent = String(state.score);
    placeFood();
  } else {
    state.snake.pop();
  }

  draw();
}

function roundedRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function draw() {
  ctx.fillStyle = "#070912";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(120, 140, 255, 0.08)";
  ctx.lineWidth = 1;
  for (let i = 1; i < GRID; i++) {
    ctx.beginPath();
    ctx.moveTo(i * cell, 0);
    ctx.lineTo(i * cell, canvas.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * cell);
    ctx.lineTo(canvas.width, i * cell);
    ctx.stroke();
  }

  const pad = 2;
  ctx.save();
  ctx.shadowColor = "#ff2ec4";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#ff2ec4";
  roundedRect(
    state.food.x * cell + pad,
    state.food.y * cell + pad,
    cell - pad * 2,
    cell - pad * 2,
    5,
  );
  ctx.fill();
  ctx.restore();

  state.snake.forEach((seg, i) => {
    const isHead = i === 0;
    ctx.save();
    ctx.shadowColor = isHead ? "#00e5ff" : "#39ff14";
    ctx.shadowBlur = isHead ? 18 : 10;
    ctx.fillStyle = isHead ? "#00e5ff" : "#39ff14";
    roundedRect(
      seg.x * cell + pad,
      seg.y * cell + pad,
      cell - pad * 2,
      cell - pad * 2,
      6,
    );
    ctx.fill();
    ctx.restore();
  });
}

function setDirection(x, y) {
  // Prevent reversing directly into the snake's neck.
  if (state.dir.x === -x && state.dir.y === -y) return;
  state.nextDir = { x, y };
}

const keyMap = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  w: [0, -1],
  s: [0, 1],
  a: [-1, 0],
  d: [1, 0],
};

window.addEventListener("keydown", (e) => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;

  if (key === " " || key === "Enter") {
    e.preventDefault();
    if (!state.running) start();
    return;
  }

  if (key === "p") {
    togglePause();
    return;
  }

  const move = keyMap[key];
  if (move && state.running && !state.paused) {
    e.preventDefault();
    setDirection(move[0], move[1]);
  }
});

startBtn.addEventListener("click", start);

// Initial render so the board is not blank before the first game.
reset();
draw();
overlay.classList.remove("hidden");
