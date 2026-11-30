const introScreen = document.querySelector("#introScreen");
const selectScreen = document.querySelector("#selectScreen");
const gameScreen = document.querySelector("#gameScreen");
const tvButton = document.querySelector("#tvButton");
const centerTvMedia = document.querySelector("#centerTvMedia");
const centerTvVideo = document.querySelector("#centerTvVideo");
const centerTvSwitch = document.querySelector("#centerTvSwitch");
const playButton = document.querySelector("#playButton");
const heroCards = [...document.querySelectorAll(".hero-card")];
const canvas = document.querySelector("#gameCanvas");
const ctx = canvas.getContext("2d");
const heartsText = document.querySelector("#hearts");
const itemCountText = document.querySelector("#itemCount");
const cookieCountText = document.querySelector("#cookieCount");
const scoreText = document.querySelector("#score");
const itemButton = document.querySelector("#itemButton");
const resultPanel = document.querySelector("#resultPanel");
const resultEyebrow = document.querySelector("#resultEyebrow");
const resultTitle = document.querySelector("#resultTitle");
const resultScore = document.querySelector("#resultScore");
const restartButton = document.querySelector("#restartButton");
const changeHeroButton = document.querySelector("#changeHeroButton");
const homeButton = document.querySelector("#homeButton");

const W = canvas.width;
const H = canvas.height;

const heroSheet = new Image();
const levelImage = new Image();

function loadGameImage(image, source) {
  return new Promise((resolve, reject) => {
    image.addEventListener("load", resolve, { once: true });
    image.addEventListener("error", reject, { once: true });
    image.src = source;
  });
}

const assetReady = Promise.all([
  loadGameImage(heroSheet, "assets/heroes-sprite-v2.png"),
  loadGameImage(levelImage, "assets/pixel-city-level-v2.png")
]);

const heroes = [
  { name: "MINJI", hair: "#17253d", eye: "#4384ef", band: "#4384ef", trail: "#4777ff", clip: "#b4f5ff" },
  { name: "HANNI", hair: "#71318f", eye: "#ff4fa3", band: "#a64df2", trail: "#ff4fa3", clip: "#ffe55e" },
  { name: "DANIELLE", hair: "#f27a24", eye: "#a75aef", band: "#a75aef", trail: "#ff983d", clip: "#4bdff2" },
  { name: "HAERIN", hair: "#242632", eye: "#72b84a", band: "#72b84a", trail: "#73e2b0", clip: "#ffdc47" },
  { name: "HYEIN", hair: "#9c2d31", eye: "#f4c337", band: "#f4c337", trail: "#ffd54a", clip: "#ff7aa9" }
];

let selectedHero = 0;
let animationFrame = 0;
const keys = new Set();

const game = {
  running: false,
  lastTime: 0,
  elapsed: 0,
  score: 0,
  cookies: 0,
  life: 3,
  item: 1,
  speed: 290,
  spawnTimer: 0,
  cookieTimer: 0,
  scroll: 0,
  burst: 0,
  hazards: [],
  pickups: [],
  particles: [],
  clouds: [],
  player: {
    x: 225,
    y: 330,
    targetX: 225,
    targetY: 330,
    invincible: 0
  }
};

function drawHeroFromSheet(target, heroIndex, x, y, width, height) {
  if (!heroSheet.complete || !heroSheet.naturalWidth) return;
  const cellWidth = heroSheet.naturalWidth / heroes.length;
  const sourceY = heroSheet.naturalHeight * 0.2;
  const sourceHeight = heroSheet.naturalHeight * 0.6;
  target.drawImage(
    heroSheet,
    cellWidth * heroIndex,
    sourceY,
    cellWidth,
    sourceHeight,
    x,
    y,
    width,
    height
  );
}

function drawHeroPreview(canvasElement, heroIndex) {
  const preview = canvasElement.getContext("2d");
  preview.imageSmoothingEnabled = false;
  preview.clearRect(0, 0, 96, 96);
  drawHeroFromSheet(preview, heroIndex, 4, 4, 88, 88);
}

heroCards.forEach((card, index) => {
  card.addEventListener("click", () => {
    selectedHero = index;
    heroCards.forEach((item, i) => item.classList.toggle("selected", i === index));
  });
});

async function toggleCenterTelevision() {
  if (centerTvVideo.paused) {
    try {
      await centerTvVideo.play();
      centerTvMedia.classList.add("on");
      centerTvSwitch.setAttribute("aria-pressed", "true");
    } catch (error) {
      console.warn("The center television could not start playing.", error);
    }
  } else {
    centerTvVideo.pause();
    centerTvSwitch.setAttribute("aria-pressed", "false");
  }
}

centerTvSwitch.addEventListener("click", toggleCenterTelevision);
centerTvMedia.addEventListener("click", toggleCenterTelevision);

tvButton.addEventListener("click", () => {
  introScreen.classList.add("entering");
  window.setTimeout(() => {
    introScreen.classList.add("hidden");
    selectScreen.classList.remove("hidden");
  }, 850);
});

playButton.addEventListener("click", async () => {
  await assetReady;
  selectScreen.classList.add("hidden");
  gameScreen.classList.remove("hidden");
  startGame();
});

restartButton.addEventListener("click", () => assetReady.then(startGame));

changeHeroButton.addEventListener("click", () => {
  game.running = false;
  cancelAnimationFrame(animationFrame);
  resultPanel.classList.add("hidden");
  gameScreen.classList.add("hidden");
  selectScreen.classList.remove("hidden");
});

homeButton.addEventListener("click", () => {
  game.running = false;
  cancelAnimationFrame(animationFrame);
  resultPanel.classList.add("hidden");
  gameScreen.classList.add("hidden");
  selectScreen.classList.add("hidden");
  introScreen.classList.remove("hidden", "entering");
  resetGame();
  updateHud();
  draw();
});

itemButton.addEventListener("click", useItem);

window.addEventListener("keydown", (event) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
    event.preventDefault();
  }
  keys.add(event.code);
  if (event.code === "Space") useItem();
});

window.addEventListener("keyup", (event) => keys.delete(event.code));

function pointerToGame(event) {
  if (!game.running) return;
  const rect = canvas.getBoundingClientRect();
  game.player.targetX = (event.clientX - rect.left) / rect.width * W - 45;
  game.player.targetY = (event.clientY - rect.top) / rect.height * H - 34;
}

canvas.addEventListener("pointerdown", pointerToGame);
canvas.addEventListener("pointermove", (event) => {
  if (event.pointerType === "touch" || event.buttons) pointerToGame(event);
});

function resetGame() {
  game.elapsed = 0;
  game.score = 0;
  game.cookies = 0;
  game.life = 3;
  game.item = 1;
  game.speed = 290;
  game.spawnTimer = 1.2;
  game.cookieTimer = 2.4;
  game.scroll = 0;
  game.burst = 0;
  game.hazards = [];
  game.pickups = [];
  game.particles = [];
  game.clouds = Array.from({ length: 8 }, (_, index) => ({
    x: index * 210 + Math.random() * 100,
    y: 90 + Math.random() * 420,
    size: 35 + Math.random() * 45,
    speed: 18 + Math.random() * 22
  }));
  Object.assign(game.player, {
    x: 225,
    y: 330,
    targetX: 225,
    targetY: 330,
    invincible: 0,
    sprinting: false
  });
}

function startGame() {
  cancelAnimationFrame(animationFrame);
  resetGame();
  updateHud();
  resultPanel.classList.add("hidden");
  game.running = true;
  game.lastTime = performance.now();
  animationFrame = requestAnimationFrame(loop);
}

function loop(now) {
  if (!game.running) return;
  const dt = Math.min((now - game.lastTime) / 1000, 0.034);
  game.lastTime = now;
  update(dt);
  draw();
  animationFrame = requestAnimationFrame(loop);
}

function update(dt) {
  game.elapsed += dt;
  game.score += dt * 70;
  game.speed = Math.min(430, 290 + game.elapsed * 2.1);
  game.scroll += game.speed * dt;
  game.burst = Math.max(0, game.burst - dt);

  const player = game.player;
  const move = 370 * dt;
  if (keys.has("ArrowUp") || keys.has("KeyW")) player.targetY -= move;
  if (keys.has("ArrowDown") || keys.has("KeyS")) player.targetY += move;
  if (keys.has("ArrowLeft") || keys.has("KeyA")) player.targetX -= move;
  if (keys.has("ArrowRight") || keys.has("KeyD")) player.targetX += move;

  player.sprinting = keys.has("ArrowRight") || keys.has("KeyD") || player.targetX > player.x + 55;
  if (player.sprinting) game.scroll += game.speed * dt * 0.5;

  player.targetX = clamp(player.targetX, 80, 730);
  player.targetY = clamp(player.targetY, 95, 570);
  player.x += (player.targetX - player.x) * Math.min(1, dt * 9);
  player.y += (player.targetY - player.y) * Math.min(1, dt * 9);
  player.invincible = Math.max(0, player.invincible - dt);

  game.spawnTimer -= dt;
  if (game.spawnTimer <= 0) {
    spawnHazard();
    game.spawnTimer = Math.max(1.35, 2 - game.elapsed * 0.004) + Math.random() * 0.75;
    game.cookieTimer = Math.max(game.cookieTimer, 0.95);
  }

  game.cookieTimer -= dt;
  if (game.cookieTimer <= 0) {
    spawnCookieLine();
    game.cookieTimer = 2.1 + Math.random() * 1.2;
    game.spawnTimer = Math.max(game.spawnTimer, 1.15);
  }

  for (const cloud of game.clouds) {
    cloud.x -= cloud.speed * dt;
    if (cloud.x < -180) {
      cloud.x = W + Math.random() * 220;
      cloud.y = 70 + Math.random() * 430;
    }
  }

  for (const hazard of game.hazards) {
    hazard.x -= game.speed * dt * (player.sprinting ? 1.2 : 1);
    hazard.phase += dt * 4;
    if (hazard.type === "robot") hazard.y += Math.sin(hazard.phase) * 20 * dt;
  }
  for (const pickup of game.pickups) {
    pickup.x -= game.speed * dt * (player.sprinting ? 1.2 : 1);
    pickup.phase += dt * 6;
  }
  for (const particle of game.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
  }

  const playerBox = { x: player.x + 19, y: player.y + 12, w: 65, h: 49 };

  if (player.invincible <= 0) {
    for (const hazard of game.hazards) {
      if (!hazard.hit && overlaps(playerBox, hazardBox(hazard))) {
        hazard.hit = true;
        hurtPlayer();
        break;
      }
    }
  }

  for (const pickup of game.pickups) {
    if (!pickup.got && overlaps(playerBox, { x: pickup.x - 15, y: pickup.y - 15, w: 30, h: 30 })) {
      pickup.got = true;
      game.cookies += 1;
      game.score += 160;
      makeBurst(pickup.x, pickup.y, "#ffdf4c", 12);
    }
  }

  game.hazards = game.hazards.filter(item => item.x + item.w > -80 && !item.hit);
  game.pickups = game.pickups.filter(item => item.x > -50 && !item.got);
  game.particles = game.particles.filter(item => item.life > 0);

  if (game.elapsed >= 52) endGame(true);
  updateHud();
}

function spawnHazard() {
  const robot = Math.random() < 0.58;
  if (robot) {
    game.hazards.push({
      type: "robot",
      x: W + 90,
      y: 125 + Math.random() * 410,
      w: 72,
      h: 76,
      phase: Math.random() * Math.PI * 2,
      hit: false
    });
  } else {
    game.hazards.push({
      type: "platform",
      x: W + 70,
      y: 120 + Math.random() * 420,
      w: 210 + Math.random() * 120,
      h: 45,
      phase: 0,
      hit: false
    });
  }
}

function spawnCookieLine() {
  const count = 2 + Math.floor(Math.random() * 3);
  const y = 130 + Math.random() * 430;
  for (let i = 0; i < count; i++) {
    game.pickups.push({
      x: W + 100 + i * 76,
      y: y + Math.sin(i * 0.9) * 34,
      phase: i,
      got: false
    });
  }
}

function hurtPlayer() {
  game.life -= 1;
  game.player.invincible = 1.35;
  makeBurst(game.player.x + 45, game.player.y + 35, "#ff4f78", 18);
  if (game.life <= 0) endGame(false);
}

function useItem() {
  if (!game.running || game.item <= 0) return;
  game.item -= 1;
  game.burst = 0.9;
  game.score += game.hazards.length * 80;
  for (const hazard of game.hazards) {
    makeBurst(hazard.x + hazard.w / 2, hazard.y + hazard.h / 2, "#7ff4ff", 7);
  }
  game.hazards = [];
  updateHud();
}

function endGame(win) {
  if (!game.running) return;
  game.running = false;
  resultEyebrow.textContent = win ? "STAGE CLEAR" : "GAME OVER";
  resultTitle.textContent = win ? "YOU DID IT!" : "TRY AGAIN!";
  resultScore.textContent = `SCORE ${formatScore(game.score)} • COOKIE ${game.cookies}`;
  resultPanel.classList.remove("hidden");
}

function updateHud() {
  heartsText.innerHTML = Array.from({ length: 3 }, (_, index) =>
    `<span class="heart ${index < game.life ? "filled" : "empty"}">♥</span>`
  ).join("");
  itemCountText.textContent = `×${game.item}`;
  cookieCountText.textContent = game.cookies;
  scoreText.textContent = formatScore(game.score);
}

function formatScore(value) {
  return String(Math.floor(value)).padStart(6, "0");
}

function hazardBox(hazard) {
  if (hazard.type === "robot") {
    return { x: hazard.x + 8, y: hazard.y + 6, w: 56, h: 64 };
  }
  return { x: hazard.x, y: hazard.y, w: hazard.w, h: hazard.h };
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function makeBurst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    game.particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 260,
      vy: (Math.random() - 0.5) * 260,
      life: 0.45 + Math.random() * 0.5,
      color,
      size: 4 + Math.random() * 7
    });
  }
}

function draw() {
  ctx.imageSmoothingEnabled = false;
  if (levelImage.complete && levelImage.naturalWidth) {
    const backgroundX = -((game.scroll * 0.28) % W);
    const sourceWidth = levelImage.naturalWidth * 0.94;
    ctx.drawImage(levelImage, 0, 0, sourceWidth, levelImage.naturalHeight, backgroundX, 0, W, H);
    ctx.drawImage(levelImage, 0, 0, sourceWidth, levelImage.naturalHeight, backgroundX + W, 0, W, H);
  } else {
    ctx.fillStyle = "#59d5ed";
    ctx.fillRect(0, 0, W, H);
  }

  for (const pickup of game.pickups) drawCookie(pickup);
  for (const hazard of game.hazards) {
    if (hazard.type === "robot") drawRobot(hazard);
    else drawPlatform(hazard);
  }

  drawPlayer();
  drawParticles();

  if (game.burst > 0) {
    const radius = (1 - game.burst / 0.9) * 900;
    ctx.strokeStyle = `rgba(130, 248, 255, ${game.burst})`;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(game.player.x + 45, game.player.y + 35, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawSky() {
  ctx.fillStyle = "#83dce9";
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "rgba(255,255,255,.18)";
  for (let y = 20; y < 300; y += 18) {
    for (let x = (y / 18 % 2) * 8; x < W; x += 18) ctx.fillRect(x, y, 3, 3);
  }
}

function drawCityLayer(offset, baseline, color, depth) {
  const spacing = 120 * depth + 35;
  const total = spacing * 13;
  for (let i = 0; i < 15; i++) {
    const seed = i % 13;
    const width = 72 + (seed * 29 % 75) * depth;
    const height = 110 + (seed * 53 % 230) * depth;
    let x = seed * spacing - (offset % total);
    if (x < -180) x += total;
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), baseline - height, Math.floor(width), Math.floor(height));
    ctx.fillStyle = "rgba(255,255,255,.35)";
    for (let wx = x + 16; wx < x + width - 10; wx += 28) {
      for (let wy = baseline - height + 22; wy < baseline - 22; wy += 36) {
        ctx.fillRect(Math.floor(wx), Math.floor(wy), 8, 16);
      }
    }
  }
}

function drawClouds() {
  ctx.fillStyle = "rgba(255,255,255,.8)";
  for (const cloud of game.clouds) {
    const x = Math.floor(cloud.x);
    const y = Math.floor(cloud.y);
    const s = Math.floor(cloud.size);
    ctx.fillRect(x, y, s * 2, s / 2);
    ctx.fillRect(x + s * .35, y - s * .35, s * .8, s * .65);
    ctx.fillRect(x + s, y - s * .2, s * .65, s * .5);
  }
}

function drawPixelStars() {
  const colors = ["#ff6db0", "#ffe15a", "#5af0a8", "#8d67ef"];
  for (let i = 0; i < 16; i++) {
    const x = (i * 157 - game.scroll * .08) % (W + 60);
    const y = 105 + (i * 83) % 410;
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(x, y + 5, 15, 5);
    ctx.fillRect(x + 5, y, 5, 15);
  }
}

function drawPlatform(p) {
  const x = Math.floor(p.x);
  const y = Math.floor(p.y);
  ctx.fillStyle = "#1b2848";
  ctx.fillRect(x - 3, y - 3, p.w + 6, p.h + 6);
  ctx.fillStyle = "#cbd5e3";
  ctx.fillRect(x, y, p.w, p.h);
  ctx.fillStyle = "#f4f7fb";
  ctx.fillRect(x + 8, y + 6, p.w - 16, 8);
  ctx.fillStyle = "#94a1b8";
  ctx.fillRect(x + 8, y + 23, p.w - 16, 8);
  for (let line = 22; line < p.w; line += 48) {
    ctx.fillStyle = "#71819f";
    ctx.fillRect(x + line, y + 32, 22, 4);
  }
}

function drawRobot(r) {
  const x = Math.floor(r.x);
  const y = Math.floor(r.y);
  ctx.fillStyle = "#161c39";
  ctx.fillRect(x + 12, y + 8, 50, 55);
  ctx.fillStyle = "#dbe5ee";
  ctx.fillRect(x + 16, y + 11, 42, 45);
  ctx.fillStyle = "#ff7fc0";
  ctx.fillRect(x + 17, y, 11, 19);
  ctx.fillRect(x + 46, y, 11, 19);
  ctx.fillStyle = "#fff";
  ctx.fillRect(x + 20, y + 19, 32, 19);
  ctx.fillStyle = "#2a3158";
  ctx.fillRect(x + 34, y + 19, 18, 17);
  ctx.fillStyle = "#62d8f0";
  ctx.fillRect(x + 38, y + 22, 8, 7);
  ctx.fillStyle = "#f4577f";
  ctx.fillRect(x + 23, y + 43, 25, 7);
  ctx.fillStyle = "#161c39";
  ctx.fillRect(x + 20, y + 58, 12, 12);
  ctx.fillRect(x + 45, y + 58, 12, 12);
}

function drawCookie(c) {
  const bob = Math.sin(c.phase) * 5;
  const x = Math.floor(c.x);
  const y = Math.floor(c.y + bob);
  ctx.fillStyle = "#41233b";
  ctx.fillRect(x - 15, y - 12, 30, 24);
  ctx.fillRect(x - 12, y - 15, 24, 30);
  ctx.fillStyle = "#d7783e";
  ctx.fillRect(x - 12, y - 10, 24, 20);
  ctx.fillRect(x - 9, y - 13, 18, 26);
  ctx.fillStyle = "#6d3540";
  ctx.fillRect(x - 7, y - 7, 4, 4);
  ctx.fillRect(x + 4, y - 4, 4, 4);
  ctx.fillRect(x - 2, y + 5, 4, 4);
}

function drawPlayer() {
  const player = game.player;
  if (player.invincible > 0 && Math.floor(player.invincible * 12) % 2 === 0) return;
  const x = Math.floor(player.x);
  const y = Math.floor(player.y + Math.sin(game.elapsed * 8) * 4);
  ctx.globalAlpha = 1;
  drawHeroFromSheet(ctx, selectedHero, x, y - 18, 112, 112);
}

function drawParticles() {
  for (const particle of game.particles) {
    ctx.globalAlpha = Math.min(1, particle.life * 2);
    ctx.fillStyle = particle.color;
    ctx.fillRect(Math.floor(particle.x), Math.floor(particle.y), particle.size, particle.size);
  }
  ctx.globalAlpha = 1;
}

function drawForegroundClouds() {
  ctx.fillStyle = "#eaf8fb";
  const offset = -(game.scroll * .55 % 180);
  for (let x = offset - 120; x < W + 180; x += 150) {
    ctx.fillRect(x, 650, 190, 70);
    ctx.beginPath();
    ctx.arc(x + 55, 650, 50, Math.PI, 0);
    ctx.arc(x + 120, 650, 65, Math.PI, 0);
    ctx.fill();
  }
  ctx.strokeStyle = "#55c6e7";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 651);
  for (let x = 0; x < W + 120; x += 90) {
    ctx.quadraticCurveTo(x + 45, 600, x + 90, 651);
  }
  ctx.stroke();
}

// Draw previews and the first game frame as soon as the image assets are ready.
resetGame();
updateHud();
assetReady.then(() => {
  heroCards.forEach((card, index) => drawHeroPreview(card.querySelector("canvas"), index));
  draw();
});
