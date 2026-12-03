const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const startButton = document.getElementById("startButton");
const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");
const themeLabel = document.getElementById("themeLabel");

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
let isDarkMode = localStorage.getItem("flappyTheme") === "dark";

const bird = {
  x: 105,
  y: 345,
  width: 42,
  height: 32,
  velocity: 0,
  rotation: 0,
};

let pipes = [];

function updateThemeControl() {
  document.body.dataset.theme = isDarkMode ? "dark" : "light";
  themeToggle.setAttribute("aria-pressed", String(isDarkMode));
  themeToggle.setAttribute("aria-label", `Switch to ${isDarkMode ? "light" : "dark"} mode`);
  themeIcon.textContent = isDarkMode ? "☀" : "☾";
  themeLabel.textContent = isDarkMode ? "Light" : "Dark";
}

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
  gradient.addColorStop(0, isDarkMode ? "#172342" : "#4ec0ca");
  gradient.addColorStop(1, isDarkMode ? "#465879" : "#a9edf0");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  if (isDarkMode) {
    ctx.fillStyle = "rgba(255,245,200,0.8)";
    for (const [x, y, radius] of [
      [38, 72, 2], [105, 196, 1.5], [175, 90, 2], [244, 155, 1.5],
      [315, 62, 1.5], [390, 240, 2], [78, 278, 1.5], [365, 128, 1.5],
    ]) {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawCelestialBody();

  ctx.fillStyle = isDarkMode ? "rgba(196,211,235,0.36)" : "rgba(255,255,255,0.72)";
  const cloudTime = performance.now() / 1000;
  drawMovingCloud(45, 135, 0.9, 10, cloudTime);
  drawMovingCloud(300, 82, 0.65, 7, cloudTime);
  drawMovingCloud(230, 230, 0.55, 12, cloudTime);

  ctx.fillStyle = isDarkMode ? "#314b60" : "#7ed658";
  ctx.beginPath();
  ctx.moveTo(0, 590);
  ctx.lineTo(70, 520);
  ctx.lineTo(140, 590);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.fillStyle = isDarkMode ? "#263e54" : "#7ed658";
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

function drawCelestialBody() {
  const time = performance.now() / 1000;
  const x = 350;
  const y = 190 + Math.sin(time * 0.8) * 5;
  const radius = 23;
  const glow = ctx.createRadialGradient(x, y, radius * 0.6, x, y, radius * 2.8);

  if (isDarkMode) {
    glow.addColorStop(0, "rgba(255,239,178,0.2)");
    glow.addColorStop(1, "rgba(255,239,178,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius * 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(time * 0.45) * 0.08);
    ctx.fillStyle = "#fff0b3";
    ctx.shadowColor = "rgba(255,239,178,0.75)";
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(4, -radius);
    ctx.bezierCurveTo(radius * 1.05, -radius * 0.9, radius * 1.05, radius * 0.9, 4, radius);
    ctx.bezierCurveTo(-radius * 0.35, radius * 0.55, -radius * 0.35, -radius * 0.55, 4, -radius);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  const pulse = 0.5 + Math.sin(time * 1.7) * 0.08;
  glow.addColorStop(0, `rgba(255,226,102,${pulse})`);
  glow.addColorStop(1, "rgba(255,205,72,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 2.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.12);
  ctx.fillStyle = "#ffca45";
  ctx.beginPath();
  for (let ray = 0; ray < 12; ray++) {
    const angle = (ray / 12) * Math.PI * 2;
    const innerRadius = radius + 5;
    const outerRadius = ray % 2 === 0 ? radius + 12 : radius + 8;
    const rayX = Math.cos(angle);
    const rayY = Math.sin(angle);
    ctx.moveTo(rayX * innerRadius, rayY * innerRadius);
    ctx.lineTo(rayX * outerRadius, rayY * outerRadius);
  }
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.restore();

  const sunGradient = ctx.createRadialGradient(x - 7, y - 8, 2, x, y, radius);
  sunGradient.addColorStop(0, "#fff8bf");
  sunGradient.addColorStop(1, "#ffbd37");
  ctx.fillStyle = sunGradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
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

function drawMovingCloud(startX, y, scale, speed, time) {
  const travelWidth = WIDTH + 100;
  const x = ((startX - time * speed + 100) % travelWidth + travelWidth) % travelWidth - 100;
  drawCloud(x, y, scale);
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
  ctx.fillStyle = isDarkMode ? "#4c5260" : "#ded895";
  ctx.fillRect(0, y, WIDTH, GROUND_HEIGHT);

  ctx.fillStyle = isDarkMode ? "#456b53" : "#73bf32";
  ctx.fillRect(0, y, WIDTH, 26);
  ctx.fillStyle = isDarkMode ? "#668957" : "#91df3f";
  ctx.fillRect(0, y, WIDTH, 12);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y + 26, WIDTH, 22);
  ctx.clip();
  ctx.fillStyle = isDarkMode ? "#343844" : "#8f7133";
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

  ctx.fillStyle = isDarkMode ? "#55515a" : "#d6bd78";
  ctx.fillRect(0, y + 48, WIDTH, GROUND_HEIGHT - 48);
  ctx.fillStyle = isDarkMode ? "rgba(20,25,38,0.28)" : "rgba(120,91,51,0.15)";
  for (let x = -20 - groundOffset; x < WIDTH; x += 38) {
    ctx.fillRect(x, y + 68, 22, 4);
  }
}

function drawBird() {
  ctx.save();
  ctx.translate(bird.x + bird.width / 2, bird.y + bird.height / 2);
  ctx.rotate(bird.rotation);

  const outline = "#70421f";
  const wingLift = state === "playing"
    ? Math.sin(performance.now() / 65) * 4 - bird.velocity * 0.35
    : Math.sin(performance.now() / 130) * 3;

  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const tailGradient = ctx.createLinearGradient(-29, 0, -17, 0);
  tailGradient.addColorStop(0, "#f08c22");
  tailGradient.addColorStop(1, "#ffc83d");
  ctx.fillStyle = tailGradient;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-16, -4);
  ctx.quadraticCurveTo(-25, -10, -29, -8);
  ctx.quadraticCurveTo(-27, -2, -30, 2);
  ctx.quadraticCurveTo(-23, 2, -28, 8);
  ctx.quadraticCurveTo(-19, 7, -13, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "#e6841c";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-24, -4);
  ctx.lineTo(-18, 0);
  ctx.moveTo(-23, 4);
  ctx.lineTo(-17, 2);
  ctx.stroke();

  ctx.strokeStyle = outline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-5, 12);
  ctx.lineTo(-6, 17);
  ctx.lineTo(-12, 18);
  ctx.moveTo(-6, 17);
  ctx.lineTo(-2, 19);
  ctx.moveTo(7, 11);
  ctx.lineTo(7, 16);
  ctx.lineTo(2, 18);
  ctx.moveTo(7, 16);
  ctx.lineTo(12, 18);
  ctx.stroke();

  ctx.fillStyle = "#f49a26";
  ctx.beginPath();
  ctx.ellipse(-8, 18, 6, 2, -0.15, 0, Math.PI * 2);
  ctx.ellipse(8, 18, 6, 2, 0.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(-5, 2);
  ctx.rotate(wingLift * Math.PI / 180);
  const wingGradient = ctx.createLinearGradient(-12, -9, 10, 10);
  wingGradient.addColorStop(0, "#ffda58");
  wingGradient.addColorStop(1, "#ed9d1d");
  ctx.fillStyle = wingGradient;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(12, -5);
  ctx.bezierCurveTo(7, -12, -2, -12, -11, -7);
  ctx.quadraticCurveTo(-16, -2, -12, 5);
  ctx.quadraticCurveTo(-7, 10, 1, 8);
  ctx.quadraticCurveTo(8, 5, 12, -5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "rgba(181,104,24,0.65)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-8, -5);
  ctx.quadraticCurveTo(-3, -1, 1, 5);
  ctx.moveTo(-3, -7);
  ctx.quadraticCurveTo(1, -3, 5, 2);
  ctx.stroke();
  ctx.restore();

  const bodyGradient = ctx.createLinearGradient(-7, -17, 8, 17);
  bodyGradient.addColorStop(0, "#ffe875");
  bodyGradient.addColorStop(0.55, "#ffc936");
  bodyGradient.addColorStop(1, "#f19a1d");
  ctx.fillStyle = bodyGradient;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.7;
  ctx.beginPath();
  ctx.ellipse(0, 0, 21, 16, -0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "rgba(255,255,255,0.24)";
  ctx.beginPath();
  ctx.ellipse(-5, -9, 8, 3, -0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fff0c2";
  ctx.beginPath();
  ctx.ellipse(1, 7, 12, 7, 0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f28a78";
  ctx.beginPath();
  ctx.ellipse(8, 2, 3.3, 2.1, 0.1, 0, Math.PI * 2);
  ctx.fill();

  const beakGradient = ctx.createLinearGradient(13, 0, 29, 0);
  beakGradient.addColorStop(0, "#ffb52e");
  beakGradient.addColorStop(1, "#f47720");
  ctx.fillStyle = beakGradient;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(13, 0);
  ctx.quadraticCurveTo(18, -1, 28, 3);
  ctx.quadraticCurveTo(24, 7, 14, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#bd6420";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(15, 4);
  ctx.quadraticCurveTo(20, 4, 25, 4);
  ctx.stroke();

  ctx.fillStyle = "#fff";
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.ellipse(9, -7, 7, 8, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#38291e";
  ctx.beginPath();
  ctx.arc(11, -7, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(12, -8.2, 1.1, 0, Math.PI * 2);
  ctx.fill();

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
  ctx.fillStyle = isDarkMode ? "rgba(4,8,18,0.36)" : "rgba(0,0,0,0.16)";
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
  ctx.fillStyle = isDarkMode ? "#28364a" : "#ded895";
  ctx.strokeStyle = isDarkMode ? "#a5b8c5" : "#5a492a";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(panelX, panelY, panelW, panelH, 12);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "right";
  ctx.font = "800 18px Arial";
  ctx.fillStyle = isDarkMode ? "#c0cfdd" : "#806b36";
  ctx.fillText("SCORE", panelX + panelW - 28, panelY + 42);
  ctx.fillText("BEST", panelX + panelW - 28, panelY + 92);

  ctx.font = "900 36px Arial";
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = isDarkMode ? "#182435" : "#5a492a";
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

themeToggle.addEventListener("click", () => {
  isDarkMode = !isDarkMode;
  localStorage.setItem("flappyTheme", isDarkMode ? "dark" : "light");
  updateThemeControl();
});

updateThemeControl();
requestAnimationFrame(loop);
