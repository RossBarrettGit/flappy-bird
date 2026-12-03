const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const startButton = document.getElementById("startButton");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const GROUND_HEIGHT = 112;
const PIPE_WIDTH = 78;
const PIPE_GAP = 188;
const PIPE_SPACING = 260;

let state = "ready";
let score = 0;
let best = Number(localStorage.getItem("flappyBest") || 0);
let groundOffset = 0;
let lastTime = 0;
let pipeTimer = 0;

const bird = {
  x: 105,
  y: 345,
  width: 42,
  height: 32,
  velocity: 0,
  rotation: 0,
};

let pipes = [];

function resetGame() {
  state = "playing";
  score = 0;
  bird.y = 345;
  bird.velocity = -7.2;
  bird.rotation = -0.35;
  pipes = [];
  pipeTimer = 0;
  startButton.classList.add("hidden");
}

function flap() {
  if (state === "ready") {
    resetGame();
    return;
  }
  if (state === "playing") {
    bird.velocity = -7.2;
  } else if (state === "gameover") {
    resetGame();
  }
}

function spawnPipe() {
  const groundTop = HEIGHT - GROUND_HEIGHT;
  const margin = 85;
  const gapTop = margin + Math.random() * (groundTop - margin * 2 - PIPE_GAP);
  pipes.push({
    x: WIDTH + 20,
    gapTop,
    passed: false,
  });
}

function update(delta) {
  const step = Math.min(delta / 16.667, 2);

  if (state === "ready") {
    bird.y = 345 + Math.sin(performance.now() / 220) * 7;
  } else if (state === "playing") {
    bird.velocity += 0.42 * step;
    bird.y += bird.velocity * step;
    bird.rotation = Math.max(-0.42, Math.min(1.15, bird.velocity / 8));

    groundOffset = (groundOffset + 2.7 * step) % 48;
    pipeTimer += step;
    if (pipeTimer >= PIPE_SPACING / 2.7) {
      spawnPipe();
      pipeTimer = 0;
    }

    for (const pipe of pipes) {
      pipe.x -= 2.7 * step;
      if (!pipe.passed && pipe.x + PIPE_WIDTH < bird.x) {
        pipe.passed = true;
        score++;
      }
    }
    pipes = pipes.filter((pipe) => pipe.x + PIPE_WIDTH > -10);

    if (checkCollision()) {
      endGame();
    }
  } else if (state === "gameover") {
    if (bird.y + bird.height < HEIGHT - GROUND_HEIGHT) {
      bird.velocity += 0.45 * step;
      bird.y += bird.velocity * step;
      bird.rotation = Math.min(1.35, bird.rotation + 0.08 * step);
    } else {
      bird.y = HEIGHT - GROUND_HEIGHT - bird.height;
    }
  }
}

function checkCollision() {
  const padding = 5;
  const bx = bird.x + padding;
  const by = bird.y + padding;
  const bw = bird.width - padding * 2;
  const bh = bird.height - padding * 2;

  if (by < 0 || by + bh > HEIGHT - GROUND_HEIGHT) {
    return true;
  }

  for (const pipe of pipes) {
    if (bx + bw > pipe.x && bx < pipe.x + PIPE_WIDTH) {
      if (by < pipe.gapTop || by + bh > pipe.gapTop + PIPE_GAP) {
        return true;
      }
    }
  }
  return false;
}

function endGame() {
  state = "gameover";
  bird.velocity = -3.5;
  if (score > best) {
    best = score;
    localStorage.setItem("flappyBest", String(best));
  }
  startButton.textContent = "TRY AGAIN";
  startButton.classList.remove("hidden");
}

function drawSky() {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, "#4ec0ca");
  gradient.addColorStop(1, "#a9edf0");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = "rgba(255,255,255,0.72)";
  drawCloud(45, 135, 0.9);
  drawCloud(300, 82, 0.65);
  drawCloud(230, 230, 0.55);

  ctx.fillStyle = "#7ed658";
  ctx.beginPath();
  ctx.moveTo(0, 590);
  ctx.lineTo(70, 520);
  ctx.lineTo(140, 590);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(105, 590);
  ctx.lineTo(205, 500);
  ctx.lineTo(305, 590);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(270, 590);
  ctx.lineTo(365, 515);
  ctx.lineTo(440, 590);
  ctx.closePath();
  ctx.fill();
}

function drawCloud(x, y, scale) {
  ctx.beginPath();
  ctx.arc(x, y, 22 * scale, 0, Math.PI * 2);
  ctx.arc(x + 24 * scale, y - 10 * scale, 28 * scale, 0, Math.PI * 2);
  ctx.arc(x + 55 * scale, y, 24 * scale, 0, Math.PI * 2);
  ctx.rect(x - 3 * scale, y, 61 * scale, 22 * scale);
  ctx.fill();
}

function drawPipes() {
  for (const pipe of pipes) {
    drawPipe(pipe.x, 0, pipe.gapTop, true);
    drawPipe(pipe.x, pipe.gapTop + PIPE_GAP, HEIGHT - GROUND_HEIGHT - (pipe.gapTop + PIPE_GAP), false);
  }
}

function drawPipe(x, y, height, top) {
  const lipHeight = 34;
  const lipY = top ? y + height - lipHeight : y;

  ctx.fillStyle = "#74b816";
  ctx.fillRect(x, y, PIPE_WIDTH, height);
  ctx.fillStyle = "#9ae21a";
  ctx.fillRect(x + 8, y, 13, height);
  ctx.fillStyle = "#55960d";
  ctx.fillRect(x + PIPE_WIDTH - 12, y, 12, height);

  ctx.fillStyle = "#74b816";
  ctx.fillRect(x - 5, lipY, PIPE_WIDTH + 10, lipHeight);
  ctx.fillStyle = "#9ae21a";
  ctx.fillRect(x + 3, lipY, 13, lipHeight);
  ctx.fillStyle = "#55960d";
  ctx.fillRect(x + PIPE_WIDTH - 5, lipY, 12, lipHeight);

  ctx.strokeStyle = "#3e6f09";
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, PIPE_WIDTH, height);
  ctx.strokeRect(x - 5, lipY, PIPE_WIDTH + 10, lipHeight);
}

function drawGround() {
  const y = HEIGHT - GROUND_HEIGHT;
  ctx.fillStyle = "#ded895";
  ctx.fillRect(0, y, WIDTH, GROUND_HEIGHT);

  ctx.fillStyle = "#73bf32";
  ctx.fillRect(0, y, WIDTH, 26);
  ctx.fillStyle = "#91df3f";
  ctx.fillRect(0, y, WIDTH, 12);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y + 26, WIDTH, 22);
  ctx.clip();
  ctx.fillStyle = "#8f7133";
  for (let x = -48 - groundOffset; x < WIDTH + 48; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, y + 26);
    ctx.lineTo(x + 24, y + 26);
    ctx.lineTo(x + 12, y + 48);
    ctx.lineTo(x - 12, y + 48);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.fillStyle = "#d6bd78";
  ctx.fillRect(0, y + 48, WIDTH, GROUND_HEIGHT - 48);
  ctx.fillStyle = "rgba(120,91,51,0.15)";
  for (let x = -20 - groundOffset; x < WIDTH; x += 38) {
    ctx.fillRect(x, y + 68, 22, 4);
  }
}

function drawBird() {
  ctx.save();
  ctx.translate(bird.x + bird.width / 2, bird.y + bird.height / 2);
  ctx.rotate(bird.rotation);

  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.ellipse(-14, 3, 12, 8, -0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f7c52b";
  ctx.strokeStyle = "#3d3421";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(10, -7, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#3d3421";
  ctx.stroke();

  ctx.fillStyle = "#202020";
  ctx.beginPath();
  ctx.arc(13, -7, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f49a26";
  ctx.beginPath();
  ctx.moveTo(12, 3);
  ctx.lineTo(30, 8);
  ctx.lineTo(12, 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawTitle() {
  ctx.textAlign = "center";
  ctx.lineJoin = "round";
  ctx.font = "900 58px Arial";
  ctx.strokeStyle = "#4a3a20";
  ctx.lineWidth = 9;
  ctx.strokeText("FLAPPY BIRD", WIDTH / 2, 168);
  ctx.fillStyle = "#fff";
  ctx.fillText("FLAPPY BIRD", WIDTH / 2, 168);

  ctx.font = "700 22px Arial";
  ctx.strokeStyle = "#4a3a20";
  ctx.lineWidth = 5;
  ctx.strokeText("Tap to flap", WIDTH / 2, 215);
  ctx.fillStyle = "#fff";
  ctx.fillText("Tap to flap", WIDTH / 2, 215);
}

function drawScore() {
  if (state === "playing") {
    ctx.textAlign = "center";
    ctx.font = "900 54px Arial";
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#4a3a20";
    ctx.strokeText(String(score), WIDTH / 2, 82);
    ctx.fillStyle = "#fff";
    ctx.fillText(String(score), WIDTH / 2, 82);
  }
}

function drawGameOver() {
  ctx.fillStyle = "rgba(0,0,0,0.16)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.textAlign = "center";
  ctx.font = "900 48px Arial";
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#4a3a20";
  ctx.strokeText("GAME OVER", WIDTH / 2, 230);
  ctx.fillStyle = "#fff";
  ctx.fillText("GAME OVER", WIDTH / 2, 230);

  const panelX = 82;
  const panelY = 260;
  const panelW = 268;
  const panelH = 150;
  ctx.fillStyle = "#ded895";
  ctx.strokeStyle = "#5a492a";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(panelX, panelY, panelW, panelH, 12);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "right";
  ctx.font = "800 18px Arial";
  ctx.fillStyle = "#806b36";
  ctx.fillText("SCORE", panelX + panelW - 28, panelY + 42);
  ctx.fillText("BEST", panelX + panelW - 28, panelY + 92);

  ctx.font = "900 36px Arial";
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#5a492a";
  ctx.lineWidth = 5;
  ctx.strokeText(String(score), panelX + panelW - 28, panelY + 72);
  ctx.fillText(String(score), panelX + panelW - 28, panelY + 72);
  ctx.strokeText(String(best), panelX + panelW - 28, panelY + 122);
  ctx.fillText(String(best), panelX + panelW - 28, panelY + 122);
}

function draw() {
  drawSky();
  drawPipes();
  drawGround();
  drawBird();

  if (state === "ready") {
    drawTitle();
  } else if (state === "gameover") {
    drawGameOver();
  }
  drawScore();
}

function loop(time) {
  const delta = time - lastTime || 16.667;
  lastTime = time;
  update(delta);
  draw();
  requestAnimationFrame(loop);
}

canvas.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  flap();
});

document.addEventListener("keydown", (event) => {
  if (event.code === "Space" || event.code === "ArrowUp") {
    event.preventDefault();
    flap();
  }
});

startButton.addEventListener("click", flap);

requestAnimationFrame(loop);
