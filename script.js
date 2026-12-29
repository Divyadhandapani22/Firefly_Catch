(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  // HUD & Overlay elements
  const levelValueEl = document.getElementById("levelValue");
  const scoreValueEl = document.getElementById("scoreValue");
  const comboValueEl = document.getElementById("comboValue");
  const timeValueEl = document.getElementById("timeValue");
  const livesValueEl = document.getElementById("livesValue");
  const bestValueEl = document.getElementById("bestValue");

  const startOverlay = document.getElementById("startOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const gameOverOverlay = document.getElementById("gameOverOverlay");

  const startBtn = document.getElementById("startBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const muteBtn = document.getElementById("muteBtn");
  const resumeBtn = document.getElementById("resumeBtn");
  const restartFromPauseBtn = document.getElementById("restartFromPauseBtn");
  const playAgainBtn = document.getElementById("playAgainBtn");
  const nextLevelBtn = document.getElementById("nextLevelBtn");
  const mainMenuBtn = document.getElementById("mainMenuBtn");
  const levelSelectEl = document.getElementById("levelSelect");

  const finalScoreEl = document.getElementById("finalScore");
  const finalLevelsEl = document.getElementById("finalLevels");
  const finalCaughtEl = document.getElementById("finalCaught");
  const finalComboEl = document.getElementById("finalCombo");
  const newBestBadge = document.getElementById("newBestBadge");
  const endEyebrowEl = document.getElementById("endEyebrow");
  const endTitleEl = document.getElementById("endTitle");
  const endSubtitleEl = document.getElementById("endSubtitle");

  const STORAGE_KEY = "go120_firefly_best_score";
  const UNLOCKED_KEY = "go120_firefly_unlocked_level";
  const MAX_LIVES = 3;
  const LEVELS = [
    {
      level: 1,
      name: "Tutorial Meadow",
      duration: 60,
      targetCaught: 10,
      maxEntities: 5,
      speedScale: 0.6,
      allowHazards: false,
      hazardChance: 0,
      patterns: ["circular", "random"],
      hint: "Tutorial: Touch glowing fireflies to catch 10 before time runs out!",
    },
    {
      level: 2,
      name: "Twilight Canopy",
      duration: 90,
      targetCaught: 15,
      maxEntities: 11,
      speedScale: 1.0,
      allowHazards: true,
      hazardChance: 0.25,
      patterns: ["zigzag", "circular", "random", "fast"],
      hint: null,
    },
    {
      level: 3,
      name: "Midnight Vortex",
      duration: 90,
      targetCaught: 20,
      maxEntities: 15,
      speedScale: 1.25,
      allowHazards: true,
      hazardChance: 0.35,
      spawnInterval: 0.45,
      patternMin: 1.2,
      patternMax: 2.4,
      patterns: ["zigzag", "circular", "vortex", "fast"],
      hint: null,
    },
    {
      level: 4,
      name: "Storm of Sparks",
      duration: 100,
      targetCaught: 25,
      maxEntities: 20,
      speedScale: 1.55,
      hazardSpeedScale: 1.35,
      allowHazards: true,
      hazardChance: 0.44,
      spawnInterval: 0.32,
      patternMin: 0.6,
      patternMax: 1.4,
      patterns: ["vortex", "zigzag", "fast", "random"],
      hint: null,
    },
    {
      level: 5,
      name: "Eclipse Finale",
      duration: 120,
      targetCaught: 30,
      maxEntities: 26,
      speedScale: 1.9,
      hazardSpeedScale: 1.5,
      allowHazards: true,
      hazardChance: 0.48,
      spawnInterval: 0.22,
      patternMin: 0.35,
      patternMax: 0.9,
      patterns: ["vortex", "zigzag", "fast", "random", "circular"],
      hint: null,
    },
  ];
  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;

  // Game state
  let state = "start"; // "start" | "playing" | "paused" | "gameover"
  let currentLevelIndex = 0;
  let unlockedLevelIndex = Math.min(
    LEVELS.length - 1,
    Math.max(0, Number(localStorage.getItem(UNLOCKED_KEY) || 0))
  );
  let score = 0;
  let bestScore = Number(localStorage.getItem(STORAGE_KEY) || 0);
  let timeLeft = LEVELS[0].duration;
  let lives = MAX_LIVES;
  let combo = 1;
  let maxCombo = 1;
  let caughtCount = 0;
  let muted = false;
  let lastTimestamp = 0;
  let animTime = 0;
  let spawnTimer = 0;
  let powerUpTimer = 0;
  let shakeTimer = 0;
  let damageFlashTimer = 0;

  const activeBuffs = {
    scoreBoost: 0,
    speedBoost: 0,
    shield: 0,
  };

  // Player character
  const player = {
    x: WIDTH / 2,
    y: HEIGHT / 2,
    vx: 0,
    vy: 0,
    radius: 34,
    swingTimer: 0,
    speed: 420,
    facing: 1, // 1 = right, -1 = left
    bobPhase: 0,
  };

  const keys = new Set();
  const entities = [];
  const powerUps = [];
  const particles = [];
  const popups = [];
  const stars = Array.from({ length: 70 }, () => ({
    x: Math.random() * WIDTH,
    y: Math.random() * (HEIGHT * 0.72),
    r: Math.random() * 1.6 + 0.4,
    phase: Math.random() * Math.PI * 2,
  }));

  const grassBlades = Array.from({ length: 120 }, (_, i) => ({
    x: (i / 120) * WIDTH + (Math.random() * 8 - 4),
    h: 24 + Math.random() * 48,
    phase: Math.random() * Math.PI * 2,
    hue: Math.random() > 0.7 ? "#0d3b46" : "#061b26",
  }));

  const bgTrees = [
    { x: 70, w: 34, h: 250, canopy: 88 },
    { x: 190, w: 24, h: 205, canopy: 68 },
    { x: 320, w: 40, h: 270, canopy: 96 },
    { x: 520, w: 28, h: 215, canopy: 72 },
    { x: 690, w: 38, h: 260, canopy: 92 },
    { x: 845, w: 30, h: 230, canopy: 78 },
  ];

  const glowingPlants = [
    { x: 115, y: HEIGHT - 28, color: "#38bdf8", glow: "rgba(56, 189, 248, 0.35)", size: 14, kind: "mushroom" },
    { x: 245, y: HEIGHT - 24, color: "#34d399", glow: "rgba(52, 211, 153, 0.32)", size: 18, kind: "fern" },
    { x: 420, y: HEIGHT - 26, color: "#c084fc", glow: "rgba(192, 132, 252, 0.35)", size: 13, kind: "mushroom" },
    { x: 610, y: HEIGHT - 24, color: "#2dd4bf", glow: "rgba(45, 212, 191, 0.35)", size: 17, kind: "fern" },
    { x: 765, y: HEIGHT - 27, color: "#f472b6", glow: "rgba(244, 114, 182, 0.32)", size: 12, kind: "mushroom" },
    { x: 890, y: HEIGHT - 25, color: "#38bdf8", glow: "rgba(56, 189, 248, 0.35)", size: 15, kind: "fern" },
  ];

  const spores = Array.from({ length: 28 }, () => ({
    x: Math.random() * WIDTH,
    y: 90 + Math.random() * (HEIGHT - 130),
    r: 1 + Math.random() * 1.8,
    speed: 8 + Math.random() * 14,
    phase: Math.random() * Math.PI * 2,
  }));

  // Web Audio API synth for zero-dependency arcade SFX & ambient background music
  let audioCtx = null;
  let musicInterval = null;
  let musicStep = 0;
  const MELODY_NOTES = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 349.23];

  function ensureAudioCtx() {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      audioCtx = new AudioContext();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playTone(freq, duration, type = "sine", volume = 0.12) {
    if (muted) return;
    const ctxAudio = ensureAudioCtx();
    if (!ctxAudio) return;
    const osc = ctxAudio.createOscillator();
    const gain = ctxAudio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctxAudio.currentTime);
    gain.gain.setValueAtTime(volume, ctxAudio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctxAudio.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctxAudio.destination);
    osc.start();
    osc.stop(ctxAudio.currentTime + duration);
  }

  function startMusic() {
    if (muted || musicInterval) return;
    ensureAudioCtx();
    musicInterval = setInterval(() => {
      if (muted || state !== "playing") return;
      const note = MELODY_NOTES[musicStep % MELODY_NOTES.length];
      musicStep += 1;
      playTone(note, 0.45, "sine", 0.035);
    }, 480);
  }

  function stopMusic() {
    if (musicInterval) {
      clearInterval(musicInterval);
      musicInterval = null;
    }
  }

  function getLevelConfig() {
    return LEVELS[currentLevelIndex] || LEVELS[0];
  }

  function renderLevelSelect() {
    if (!levelSelectEl) return;
    levelSelectEl.innerHTML = "";
    LEVELS.forEach((lvl, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `level-btn${idx === currentLevelIndex ? " active" : ""}`;
      btn.disabled = idx > unlockedLevelIndex;
      btn.textContent = idx <= unlockedLevelIndex ? `Lv ${lvl.level}` : `Lv ${lvl.level} 🔒`;
      btn.title = `${lvl.name} (Goal: ${lvl.targetCaught} fireflies)`;
      btn.addEventListener("click", () => {
        currentLevelIndex = idx;
        renderLevelSelect();
      });
      levelSelectEl.appendChild(btn);
    });
  }

  function updateHud() {
    levelValueEl.textContent = getLevelConfig().level;
    scoreValueEl.textContent = score;
    comboValueEl.textContent = `x${combo}`;
    timeValueEl.textContent = Math.max(0, Math.ceil(timeLeft));
    livesValueEl.textContent = lives;
    bestValueEl.textContent = bestScore;
  }

  function showOverlay(target) {
    [startOverlay, pauseOverlay, gameOverOverlay].forEach((el) => el.classList.remove("active"));
    if (target) target.classList.add("active");
  }

  function resetGame() {
    const lvl = getLevelConfig();
    score = 0;
    timeLeft = lvl.duration;
    lives = MAX_LIVES;
    combo = 1;
    maxCombo = 1;
    caughtCount = 0;
    spawnTimer = 0;
    powerUpTimer = 4;
    shakeTimer = 0;
    damageFlashTimer = 0;
    activeBuffs.scoreBoost = 0;
    activeBuffs.speedBoost = 0;
    activeBuffs.shield = 0;
    entities.length = 0;
    powerUps.length = 0;
    particles.length = 0;
    popups.length = 0;
    player.x = WIDTH / 2;
    player.y = HEIGHT / 2;
    player.vx = 0;
    player.vy = 0;
    player.swingTimer = 0;
    player.facing = 1;

    for (let i = 0; i < 6; i++) {
      spawnEntity();
    }
    updateHud();
  }

  function startGame() {
    resetGame();
    state = "playing";
    showOverlay(null);
    lastTimestamp = performance.now();
    startMusic();
  }

  function togglePause() {
    if (state === "playing") {
      state = "paused";
      stopMusic();
      showOverlay(pauseOverlay);
    } else if (state === "paused") {
      state = "playing";
      showOverlay(null);
      lastTimestamp = performance.now();
      startMusic();
    }
  }

  function endGame(reason = "time") {
    state = "gameover";
    stopMusic();
    const lvl = getLevelConfig();
    const won = reason === "goal" || (reason === "time" && caughtCount >= lvl.targetCaught);
    const isNewBest = score > bestScore;
    if (isNewBest) {
      bestScore = score;
      localStorage.setItem(STORAGE_KEY, String(bestScore));
    }
    updateHud();
    if (reason === "lives") {
      endEyebrowEl.textContent = "OUT OF LIVES";
      endTitleEl.textContent = "Don't Give Up!";
      endSubtitleEl.textContent = "Those red hazards are tricky! Take a breath and try again — you've got this!";
    } else if (won && currentLevelIndex === LEVELS.length - 1) {
      endEyebrowEl.textContent = "ULTIMATE VICTORY";
      endTitleEl.textContent = "Forest Master!";
      endSubtitleEl.textContent = "Amazing reflexes! You conquered all 5 levels of GO120 Firefly Catch!";
    } else {
      endEyebrowEl.textContent = won ? "LEVEL COMPLETE" : "TIME'S UP";
      endTitleEl.textContent = won ? "Awesome Job!" : "So Close!";
      endSubtitleEl.textContent = won
        ? `You caught ${lvl.targetCaught} fireflies and cleared ${lvl.name}!`
        : `You caught ${caughtCount} of ${lvl.targetCaught} fireflies. Keep practicing — you're getting faster!`;
    }
    const completedLevels = won ? currentLevelIndex + 1 : currentLevelIndex;
    finalScoreEl.textContent = score;
    finalLevelsEl.textContent = `${completedLevels} / ${LEVELS.length}`;
    finalCaughtEl.textContent = caughtCount;
    finalComboEl.textContent = `x${maxCombo}`;
    newBestBadge.classList.toggle("hidden", !isNewBest);

    const hasNextLevel = won && currentLevelIndex + 1 < LEVELS.length;
    if (hasNextLevel && currentLevelIndex + 1 > unlockedLevelIndex) {
      unlockedLevelIndex = currentLevelIndex + 1;
      localStorage.setItem(UNLOCKED_KEY, String(unlockedLevelIndex));
      renderLevelSelect();
    }
    nextLevelBtn.classList.toggle("hidden", !hasNextLevel);
    playAgainBtn.textContent = won && !hasNextLevel ? "Play Again" : "Retry Level";
    playAgainBtn.classList.toggle("primary-btn", !hasNextLevel);
    playAgainBtn.classList.toggle("secondary-btn", hasNextLevel);

    showOverlay(gameOverOverlay);
    playTone(won ? 523.25 : 196, 0.25, "triangle", 0.14);
  }

  function spawnEntity() {
    const lvl = getLevelConfig();
    const roll = Math.random();
    let type = "gold";
    if (lvl.allowHazards && roll < (lvl.hazardChance || 0.15)) type = "moth";
    else if (roll > 0.91) type = "ruby";
    else if (roll > 0.58) type = "cyan";

    const configs = {
      gold: { r: 12, points: 10, color: "#fbbf24", glow: "rgba(251,191,36,0.45)", speed: 65, ttl: 10 },
      cyan: { r: 11, points: 25, color: "#38bdf8", glow: "rgba(56,189,248,0.5)", speed: 125, ttl: 8 },
      ruby: { r: 10, points: 50, color: "#fb7185", glow: "rgba(251,113,133,0.55)", speed: 155, ttl: 5.5 },
      moth: { r: 14, points: -15, color: "#ef4444", glow: "rgba(239,68,68,0.48)", speed: 105, ttl: 9 },
    };

    const cfg = configs[type];
    const heading = Math.random() * Math.PI * 2;
    const patterns = lvl.patterns;
    const pattern = patterns[Math.floor(Math.random() * patterns.length)];
    entities.push({
      type,
      x: 48 + Math.random() * (WIDTH - 96),
      y: 48 + Math.random() * (HEIGHT - 120),
      heading,
      baseSpeed: cfg.speed * lvl.speedScale * (type === "moth" ? lvl.hazardSpeedScale || 1 : 1),
      pattern,
      patternTimer: 3 + Math.random() * 3,
      turnRate: (Math.random() - 0.5) * 2.4,
      turnTimer: 0.6 + Math.random() * 1.4,
      r: cfg.r,
      points: cfg.points,
      color: cfg.color,
      glow: cfg.glow,
      ttl: cfg.ttl,
      wobble: Math.random() * Math.PI * 2,
    });
  }

  function emitParticles(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 140;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 2 + Math.random() * 2.5,
        color,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
      });
    }
  }

  function addPopup(x, y, text, color) {
    popups.push({ x, y, text, color, life: 0.85 });
  }

  function catchEntity(index) {
    const e = entities[index];
    entities.splice(index, 1);

    if (e.type === "moth") {
      if (activeBuffs.shield > 0) {
        emitParticles(e.x, e.y, "#34d399", 18);
        addPopup(e.x, e.y - 10, "SHIELDED!", "#34d399");
        playTone(660, 0.12, "sine", 0.1);
        return;
      }
      score = Math.max(0, score + e.points);
      lives = Math.max(0, lives - 1);
      combo = 1;
      shakeTimer = 0.25;
      damageFlashTimer = 0.28;
      emitParticles(e.x, e.y, "#ef4444", 22);
      addPopup(e.x, e.y - 10, `-1 LIFE!`, "#f87171");
      playTone(130, 0.2, "sawtooth", 0.14);
      if (lives <= 0) {
        updateHud();
        endGame("lives");
        return;
      }
    } else {
      const boostMult = activeBuffs.scoreBoost > 0 ? 2 : 1;
      const gained = e.points * combo * boostMult;
      score += gained;
      caughtCount += 1;
      combo = Math.min(8, combo + 1);
      maxCombo = Math.max(maxCombo, combo);
      player.swingTimer = 0.14;
      const lvl = getLevelConfig();
      emitParticles(e.x, e.y, e.color, 16);
      const cheer =
        caughtCount === Math.ceil(lvl.targetCaught / 2)
          ? "HALFWAY THERE!"
          : caughtCount === lvl.targetCaught - 1
          ? "1 MORE!"
          : combo >= 5
          ? "UNSTOPPABLE!"
          : "";
      addPopup(e.x, e.y - 10, cheer ? `+${gained} ${cheer}` : `+${gained}${combo > 2 ? ` x${combo}` : ""}`, e.color);
      playTone(420 + combo * 55, 0.12, "sine", 0.12);
      if (caughtCount >= lvl.targetCaught) {
        updateHud();
        endGame("goal");
        return;
      }
    }
    updateHud();
  }

  function triggerCatch() {
    if (state !== "playing") return;
    player.swingTimer = 0.18;

    let hitSomething = false;
    for (let i = entities.length - 1; i >= 0; i--) {
      const e = entities[i];
      if (Math.hypot(e.x - player.x, e.y - player.y) <= player.radius + e.r) {
        hitSomething = true;
        catchEntity(i);
      }
    }

    if (!hitSomething) {
      combo = 1;
      playTone(220, 0.05, "triangle", 0.04);
      updateHud();
    }
  }

  function update(dt) {
    if (state !== "playing") return;

    animTime += dt;
    timeLeft -= dt;
    if (timeLeft <= 0) {
      timeLeft = 0;
      endGame();
      return;
    }

    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
    if (damageFlashTimer > 0) damageFlashTimer = Math.max(0, damageFlashTimer - dt);
    if (player.swingTimer > 0) player.swingTimer = Math.max(0, player.swingTimer - dt);
    if (activeBuffs.scoreBoost > 0) activeBuffs.scoreBoost = Math.max(0, activeBuffs.scoreBoost - dt);
    if (activeBuffs.speedBoost > 0) activeBuffs.speedBoost = Math.max(0, activeBuffs.speedBoost - dt);
    if (activeBuffs.shield > 0) activeBuffs.shield = Math.max(0, activeBuffs.shield - dt);

    // Responsive keyboard movement (WASD + Arrow keys) with smooth acceleration
    let moveX = 0;
    let moveY = 0;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) moveX -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) moveX += 1;
    if (keys.has("ArrowUp") || keys.has("KeyW")) moveY -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) moveY += 1;

    const currentSpeed = player.speed * (activeBuffs.speedBoost > 0 ? 1.45 : 1);
    if (moveX !== 0 || moveY !== 0) {
      const len = Math.hypot(moveX, moveY);
      const targetVx = (moveX / len) * currentSpeed;
      const targetVy = (moveY / len) * currentSpeed;
      const accel = Math.min(1, dt * 14);
      player.vx += (targetVx - player.vx) * accel;
      player.vy += (targetVy - player.vy) * accel;
      if (moveX !== 0) player.facing = moveX > 0 ? 1 : -1;
    } else {
      const damping = Math.max(0, 1 - dt * 12);
      player.vx *= damping;
      player.vy *= damping;
    }

    player.x = Math.max(player.radius, Math.min(WIDTH - player.radius, player.x + player.vx * dt));
    player.y = Math.max(player.radius, Math.min(HEIGHT - 44, player.y + player.vy * dt));
    player.bobPhase += dt * (4 + Math.hypot(player.vx, player.vy) * 0.015);

    // Spawn fireflies
    const lvl = getLevelConfig();
    spawnTimer += dt;
    const spawnInterval = lvl.spawnInterval || 0.65;
    if (spawnTimer >= spawnInterval && entities.length < lvl.maxEntities) {
      spawnTimer = 0;
      spawnEntity();
    }

    // Update entities
    for (let i = entities.length - 1; i >= 0; i--) {
      const e = entities[i];
      e.ttl -= dt;
      if (e.ttl <= 0) {
        entities.splice(i, 1);
        continue;
      }
      e.wobble += dt * 4.5;
      e.patternTimer -= dt;
      if (e.patternTimer <= 0) {
        const lvlCfg = getLevelConfig();
        const patterns = lvlCfg.patterns;
        e.pattern = patterns[Math.floor(Math.random() * patterns.length)];
        const minP = lvlCfg.patternMin || 3;
        const maxP = lvlCfg.patternMax || 6;
        e.patternTimer = minP + Math.random() * (maxP - minP);
      }

      if (e.pattern === "circular") {
        e.heading += 2.4 * dt;
      } else if (e.pattern === "vortex") {
        e.heading += 3.0 * dt;
      } else if (e.pattern === "random") {
        e.turnTimer -= dt;
        if (e.turnTimer <= 0) {
          e.turnTimer = 0.35 + Math.random() * 0.9;
          e.turnRate = (Math.random() - 0.5) * 4.5;
        }
        e.heading += e.turnRate * dt;
      } else {
        e.turnTimer -= dt;
        if (e.turnTimer <= 0) {
          e.turnTimer = 0.6 + Math.random() * 1.2;
          e.turnRate = (Math.random() - 0.5) * 2.0;
        }
        e.heading += e.turnRate * dt;
      }

      // Softly steer back into playable arena near edges
      const margin = 46;
      if (e.x < margin || e.x > WIDTH - margin || e.y < margin || e.y > HEIGHT - 76) {
        const toCenter = Math.atan2(HEIGHT * 0.45 - e.y, WIDTH * 0.5 - e.x);
        const diff = Math.atan2(Math.sin(toCenter - e.heading), Math.cos(toCenter - e.heading));
        e.heading += diff * Math.min(1, dt * 4.5);
      }

      const speedMult = e.pattern === "fast" ? 1.65 : e.pattern === "vortex" ? 1.25 : 1;
      const speedPulse = e.baseSpeed * speedMult * (0.85 + 0.2 * Math.sin(e.wobble * 0.8));
      const perp = e.heading + Math.PI / 2;
      const zigOffset =
        e.pattern === "zigzag" || e.pattern === "vortex" ? Math.sin(e.wobble * 2.6) * 110 : 0;

      e.x += (Math.cos(e.heading) * speedPulse + Math.cos(perp) * zigOffset) * dt;
      e.y += (Math.sin(e.heading) * speedPulse + Math.sin(perp) * zigOffset) * dt;

      e.x = Math.max(24, Math.min(WIDTH - 24, e.x));
      e.y = Math.max(24, Math.min(HEIGHT - 64, e.y));

      // Catch firefly/moth on direct touch using squared-distance collision
      const dx = e.x - player.x;
      const dy = e.y - player.y;
      const rSum = player.radius + e.r;
      if (dx * dx + dy * dy <= rSum * rSum) {
        catchEntity(i);
        continue;
      }

      // Ambient glowing particle trail for fireflies
      if (e.type !== "moth" && Math.random() < dt * 10) {
        particles.push({
          x: e.x + (Math.random() - 0.5) * 6,
          y: e.y + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 18,
          vy: -10 - Math.random() * 18,
          r: 1.2 + Math.random() * 1.4,
          color: e.color,
          life: 0.35 + Math.random() * 0.2,
          maxLife: 0.55,
        });
      }
    }

    // Spawn bonus power-ups
    powerUpTimer -= dt;
    if (powerUpTimer <= 0 && powerUps.length < 2) {
      powerUpTimer = 11 + Math.random() * 5;
      const types = lvl.allowHazards ? ["score", "speed", "shield"] : ["score", "speed"];
      const kind = types[Math.floor(Math.random() * types.length)];
      powerUps.push({
        kind,
        x: 60 + Math.random() * (WIDTH - 120),
        y: 60 + Math.random() * (HEIGHT - 140),
        r: 15,
        ttl: 9,
        phase: Math.random() * Math.PI * 2,
      });
    }

    for (let i = powerUps.length - 1; i >= 0; i--) {
      const pu = powerUps[i];
      pu.ttl -= dt;
      if (pu.ttl <= 0) {
        powerUps.splice(i, 1);
        continue;
      }
      const pdx = pu.x - player.x;
      const pdy = pu.y - player.y;
      const pSum = player.radius + pu.r;
      if (pdx * pdx + pdy * pdy <= pSum * pSum) {
        powerUps.splice(i, 1);
        if (pu.kind === "score") {
          activeBuffs.scoreBoost = 8;
          emitParticles(pu.x, pu.y, "#fde047", 18);
          addPopup(pu.x, pu.y - 12, "2X SCORE!", "#fde047");
        } else if (pu.kind === "speed") {
          activeBuffs.speedBoost = 7;
          emitParticles(pu.x, pu.y, "#38bdf8", 18);
          addPopup(pu.x, pu.y - 12, "SPEED BOOST!", "#38bdf8");
        } else {
          activeBuffs.shield = 8;
          emitParticles(pu.x, pu.y, "#34d399", 18);
          addPopup(pu.x, pu.y - 12, "SHIELD ON!", "#34d399");
        }
        playTone(740, 0.16, "triangle", 0.12);
      }
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    // Update popups
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.life -= dt;
      pop.y -= 36 * dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }

    updateHud();
  }

  function draw(now) {
    ctx.save();
    if (shakeTimer > 0) {
      const mag = 6 * (shakeTimer / 0.22);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // Night sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, "#040714");
    sky.addColorStop(0.5, "#0b1736");
    sky.addColorStop(0.85, "#0d2238");
    sky.addColorStop(1, "#05111a");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle aurora / magical mist
    const mist = ctx.createRadialGradient(WIDTH * 0.65, HEIGHT * 0.25, 20, WIDTH * 0.65, HEIGHT * 0.25, 360);
    mist.addColorStop(0, "rgba(56, 189, 248, 0.12)");
    mist.addColorStop(0.5, "rgba(168, 85, 247, 0.06)");
    mist.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Glowing moon
    const moonX = WIDTH * 0.82;
    const moonY = 92;
    const moonGlow = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 95);
    moonGlow.addColorStop(0, "rgba(254, 249, 195, 0.35)");
    moonGlow.addColorStop(1, "rgba(254, 249, 195, 0)");
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 95, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fef9c3";
    ctx.beginPath();
    ctx.arc(moonX, moonY, 26, 0, Math.PI * 2);
    ctx.fill();

    // Twinkling stars
    const t = animTime;
    for (const s of stars) {
      const alpha = 0.35 + 0.55 * Math.sin(t * 2 + s.phase);
      ctx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant forest ridge
    ctx.fillStyle = "#061122";
    ctx.beginPath();
    ctx.moveTo(0, HEIGHT);
    for (let x = 0; x <= WIDTH; x += 48) {
      const ridgeY = HEIGHT - 115 - Math.sin(x * 0.015) * 26 - Math.cos(x * 0.04) * 14;
      ctx.lineTo(x, ridgeY);
    }
    ctx.lineTo(WIDTH, HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Mid-ground forest trees
    for (const tree of bgTrees) {
      ctx.fillStyle = "#071626";
      ctx.fillRect(tree.x - tree.w * 0.22, HEIGHT - tree.h, tree.w * 0.44, tree.h);
      ctx.fillStyle = "#081c2e";
      ctx.beginPath();
      ctx.arc(tree.x, HEIGHT - tree.h, tree.canopy * 0.58, 0, Math.PI * 2);
      ctx.arc(tree.x - tree.canopy * 0.36, HEIGHT - tree.h + 18, tree.canopy * 0.42, 0, Math.PI * 2);
      ctx.arc(tree.x + tree.canopy * 0.36, HEIGHT - tree.h + 18, tree.canopy * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating magical forest spores
    for (const sp of spores) {
      const driftY = (sp.y - t * sp.speed) % (HEIGHT - 90);
      const yPos = driftY < 40 ? HEIGHT - 90 + driftY : driftY;
      const xPos = sp.x + Math.sin(t * 1.2 + sp.phase) * 10;
      ctx.fillStyle = "rgba(167, 243, 208, 0.35)";
      ctx.beginPath();
      ctx.arc(xPos, yPos, sp.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Entities (Glowing Fireflies & Shadow Moths)
    for (const e of entities) {
      const pulse = 1 + 0.16 * Math.sin(t * 7 + e.wobble);
      const wingFlap = Math.sin(t * 28 + e.wobble) * 0.55;

      ctx.save();
      ctx.translate(e.x, e.y);

      // Outer radial glow
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, e.r * 2.6 * pulse);
      halo.addColorStop(0, e.glow);
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 2.6 * pulse, 0, Math.PI * 2);
      ctx.fill();

      if (e.type === "moth") {
        // Distinct glowing red dangerous hazard
        ctx.fillStyle = "rgba(239, 68, 68, 0.85)";
        ctx.beginPath();
        ctx.ellipse(-7, -2, 9, 5, -0.4 + wingFlap * 0.5, 0, Math.PI * 2);
        ctx.ellipse(7, -2, 9, 5, 0.4 - wingFlap * 0.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#991b1b";
        ctx.beginPath();
        ctx.ellipse(0, 0, 4.5, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Animated translucent firefly wings
        ctx.fillStyle = "rgba(224, 242, 254, 0.72)";
        ctx.beginPath();
        ctx.ellipse(-6, -4, 7.5, 3.6, -0.5 + wingFlap, 0, Math.PI * 2);
        ctx.ellipse(6, -4, 7.5, 3.6, 0.5 - wingFlap, 0, Math.PI * 2);
        ctx.fill();

        // Glowing firefly body
        ctx.fillStyle = e.color;
        ctx.beginPath();
        ctx.arc(0, 0, e.r * 0.72, 0, Math.PI * 2);
        ctx.fill();

        // Bright white-hot core for high contrast against night sky
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(0, 0, e.r * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }

      // Tutorial hint banner for Level 1
    if (state === "playing" && getLevelConfig().hint) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.fillRect(WIDTH / 2 - 280, 14, 560, 28);
      ctx.font = "600 13px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#bae6fd";
      ctx.fillText(getLevelConfig().hint, WIDTH / 2, 33);
    }

    // Active power-up timers
    var buffList = [];
    if (activeBuffs.scoreBoost > 0) buffList.push(`2X SCORE ${Math.ceil(activeBuffs.scoreBoost)}s`);
    if (activeBuffs.speedBoost > 0) buffList.push(`SPEED ${Math.ceil(activeBuffs.speedBoost)}s`);
    if (activeBuffs.shield > 0) buffList.push(`SHIELD ${Math.ceil(activeBuffs.shield)}s`);
    if (buffList.length > 0) {
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.textAlign = "right";
      ctx.fillStyle = "#fde047";
      ctx.fillText(buffList.join("  |  "), WIDTH - 16, 26);
    }

    if (damageFlashTimer > 0) {
      ctx.fillStyle = `rgba(239, 68, 68, ${(damageFlashTimer / 0.28) * 0.28})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    ctx.restore();
    }

    // Bonus power-ups
    for (const pu of powerUps) {
      const bob = Math.sin(t * 4 + pu.phase) * 4;
      const colors = {
        score: { main: "#fde047", glow: "rgba(253, 224, 71, 0.35)", label: "2X" },
        speed: { main: "#38bdf8", glow: "rgba(56, 189, 248, 0.35)", label: "SPD" },
        shield: { main: "#34d399", glow: "rgba(52, 211, 153, 0.35)", label: "SHD" },
      }[pu.kind];

      ctx.save();
      ctx.translate(pu.x, pu.y + bob);
      ctx.fillStyle = colors.glow;
      ctx.beginPath();
      ctx.arc(0, 0, pu.r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = colors.main;
      ctx.lineWidth = 2.5;
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.beginPath();
      ctx.arc(0, 0, pu.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = colors.main;
      ctx.font = "bold 10px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(colors.label, 0, 1);
      ctx.restore();
    }

    // Particles
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Meadow grass silhouette
    ctx.fillStyle = "#030b12";
    ctx.fillRect(0, HEIGHT - 26, WIDTH, 26);
    ctx.lineWidth = 3;
    for (const g of grassBlades) {
      const sway = Math.sin(t * 1.6 + g.phase) * 6;
      ctx.strokeStyle = g.hue;
      ctx.beginPath();
      ctx.moveTo(g.x, HEIGHT);
      ctx.quadraticCurveTo(g.x + sway * 0.5, HEIGHT - g.h * 0.5, g.x + sway, HEIGHT - g.h);
      ctx.stroke();
    }

    // Glowing bioluminescent plants & mushrooms
    for (const plant of glowingPlants) {
      const pulse = 0.85 + 0.2 * Math.sin(t * 2.4 + plant.x);
      ctx.fillStyle = plant.glow;
      ctx.beginPath();
      ctx.arc(plant.x, plant.y - 6, plant.size * 2.1 * pulse, 0, Math.PI * 2);
      ctx.fill();

      if (plant.kind === "mushroom") {
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(plant.x - 2, plant.y - 6, 4, 12);
        ctx.fillStyle = plant.color;
        ctx.beginPath();
        ctx.arc(plant.x, plant.y - 7, plant.size * 0.75, Math.PI, 0);
        ctx.fill();
      } else {
        ctx.strokeStyle = plant.color;
        ctx.lineWidth = 2.2;
        for (let b = -1; b <= 1; b++) {
          ctx.beginPath();
          ctx.moveTo(plant.x, plant.y + 4);
          ctx.quadraticCurveTo(plant.x + b * 10, plant.y - plant.size * 0.7, plant.x + b * 14, plant.y - plant.size);
          ctx.stroke();
        }
      }
    }

    // Floating score popups
    ctx.font = "bold 16px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    for (const pop of popups) {
      ctx.globalAlpha = Math.min(1, pop.life * 1.4);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;

    // Animated player character (Forest Sprite with glowing net)
    const bobY = Math.sin(player.bobPhase) * 3.5;
    const tilt = (player.vx / player.speed) * 0.18;
    const swingProgress = player.swingTimer > 0 ? 1 - player.swingTimer / 0.18 : 0;
    const swingScale = player.swingTimer > 0 ? 1 + Math.sin(swingProgress * Math.PI) * 0.25 : 1;

    ctx.save();
    ctx.translate(player.x, player.y + bobY);
    ctx.rotate(tilt);

    // Soft character aura
    const aura = ctx.createRadialGradient(0, 0, 6, 0, 0, 48);
    aura.addColorStop(0, "rgba(125, 211, 252, 0.22)");
    aura.addColorStop(1, "rgba(125, 211, 252, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.fill();

    // Fluttering sprite wings
    const wingFlap = Math.sin(t * 14) * 0.35;
    ctx.fillStyle = "rgba(186, 230, 253, 0.55)";
    ctx.save();
    ctx.rotate(-0.4 + wingFlap);
    ctx.beginPath();
    ctx.ellipse(-10 * player.facing, -4, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tutorial hint banner for Level 1
    if (state === "playing" && getLevelConfig().hint) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.fillRect(WIDTH / 2 - 280, 14, 560, 28);
      ctx.font = "600 13px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#bae6fd";
      ctx.fillText(getLevelConfig().hint, WIDTH / 2, 33);
    }

    // Active power-up timers
    var buffList = [];
    if (activeBuffs.scoreBoost > 0) buffList.push(`2X SCORE ${Math.ceil(activeBuffs.scoreBoost)}s`);
    if (activeBuffs.speedBoost > 0) buffList.push(`SPEED ${Math.ceil(activeBuffs.speedBoost)}s`);
    if (activeBuffs.shield > 0) buffList.push(`SHIELD ${Math.ceil(activeBuffs.shield)}s`);
    if (buffList.length > 0) {
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.textAlign = "right";
      ctx.fillStyle = "#fde047";
      ctx.fillText(buffList.join("  |  "), WIDTH - 16, 26);
    }

    if (damageFlashTimer > 0) {
      ctx.fillStyle = `rgba(239, 68, 68, ${(damageFlashTimer / 0.28) * 0.28})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    ctx.restore();

    // Cloak / body
    ctx.fillStyle = "#0ea5e9";
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(11, 14);
    ctx.lineTo(-11, 14);
    ctx.closePath();
    ctx.fill();

    // Head
    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.arc(0, -14, 8, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(3 * player.facing, -15, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Glowing catch net ring
    ctx.strokeStyle = player.swingTimer > 0 ? "#fde047" : "#7dd3fc";
    ctx.lineWidth = player.swingTimer > 0 ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius * swingScale, 0, Math.PI * 2);
    ctx.stroke();

    if (activeBuffs.shield > 0) {
      ctx.strokeStyle = "rgba(52, 211, 153, 0.85)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, player.radius + 7, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Tutorial hint banner for Level 1
    if (state === "playing" && getLevelConfig().hint) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.fillRect(WIDTH / 2 - 280, 14, 560, 28);
      ctx.font = "600 13px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#bae6fd";
      ctx.fillText(getLevelConfig().hint, WIDTH / 2, 33);
    }

    // Active power-up timers
    var buffList = [];
    if (activeBuffs.scoreBoost > 0) buffList.push(`2X SCORE ${Math.ceil(activeBuffs.scoreBoost)}s`);
    if (activeBuffs.speedBoost > 0) buffList.push(`SPEED ${Math.ceil(activeBuffs.speedBoost)}s`);
    if (activeBuffs.shield > 0) buffList.push(`SHIELD ${Math.ceil(activeBuffs.shield)}s`);
    if (buffList.length > 0) {
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.textAlign = "right";
      ctx.fillStyle = "#fde047";
      ctx.fillText(buffList.join("  |  "), WIDTH - 16, 26);
    }

    if (damageFlashTimer > 0) {
      ctx.fillStyle = `rgba(239, 68, 68, ${(damageFlashTimer / 0.28) * 0.28})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    ctx.restore();

    // Tutorial hint banner for Level 1
    if (state === "playing" && getLevelConfig().hint) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.fillRect(WIDTH / 2 - 280, 14, 560, 28);
      ctx.font = "600 13px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#bae6fd";
      ctx.fillText(getLevelConfig().hint, WIDTH / 2, 33);
    }

    // Active power-up timers
    var buffList = [];
    if (activeBuffs.scoreBoost > 0) buffList.push(`2X SCORE ${Math.ceil(activeBuffs.scoreBoost)}s`);
    if (activeBuffs.speedBoost > 0) buffList.push(`SPEED ${Math.ceil(activeBuffs.speedBoost)}s`);
    if (activeBuffs.shield > 0) buffList.push(`SHIELD ${Math.ceil(activeBuffs.shield)}s`);
    if (buffList.length > 0) {
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.textAlign = "right";
      ctx.fillStyle = "#fde047";
      ctx.fillText(buffList.join("  |  "), WIDTH - 16, 26);
    }

    if (damageFlashTimer > 0) {
      ctx.fillStyle = `rgba(239, 68, 68, ${(damageFlashTimer / 0.28) * 0.28})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    ctx.restore();
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
    lastTimestamp = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  function setPointerPos(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const nextX = ((clientX - rect.left) / rect.width) * WIDTH;
    const nextY = ((clientY - rect.top) / rect.height) * HEIGHT;
    if (Math.abs(nextX - player.x) > 1) {
      player.facing = nextX > player.x ? 1 : -1;
    }
    player.x = Math.max(player.radius, Math.min(WIDTH - player.radius, nextX));
    player.y = Math.max(player.radius, Math.min(HEIGHT - 44, nextY));
  }

  // Event listeners
  canvas.addEventListener("mousemove", (e) => setPointerPos(e.clientX, e.clientY));
  canvas.addEventListener("mousedown", (e) => {
    setPointerPos(e.clientX, e.clientY);
    triggerCatch();
  });
  canvas.addEventListener(
    "touchstart",
    (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      setPointerPos(touch.clientX, touch.clientY);
      triggerCatch();
    },
    { passive: false }
  );
  canvas.addEventListener(
    "touchmove",
    (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      setPointerPos(touch.clientX, touch.clientY);
    },
    { passive: false }
  );

  window.addEventListener("keydown", (e) => {
    keys.add(e.code);
    if (e.code === "Space") {
      e.preventDefault();
      triggerCatch();
    } else if (e.code === "KeyP" || e.code === "Escape") {
      togglePause();
    } else if (e.code === "KeyM") {
      muted = !muted;
      muteBtn.textContent = `Sound: ${muted ? "OFF" : "ON"}`;
      if (muted) stopMusic();
      else if (state === "playing") startMusic();
    }
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));

  startBtn.addEventListener("click", () => {
    startGame();
  });
  nextLevelBtn.addEventListener("click", () => {
    if (currentLevelIndex + 1 < LEVELS.length) {
      currentLevelIndex += 1;
      startGame();
    }
  });
  playAgainBtn.addEventListener("click", () => {
    if (currentLevelIndex + 1 >= LEVELS.length && caughtCount >= getLevelConfig().targetCaught) {
      currentLevelIndex = 0;
    }
    startGame();
  });
  mainMenuBtn.addEventListener("click", () => {
    state = "start";
    stopMusic();
    renderLevelSelect();
    showOverlay(startOverlay);
  });
  resumeBtn.addEventListener("click", togglePause);
  restartFromPauseBtn.addEventListener("click", startGame);
  pauseBtn.addEventListener("click", togglePause);
  muteBtn.addEventListener("click", () => {
    muted = !muted;
    muteBtn.textContent = `Sound: ${muted ? "OFF" : "ON"}`;
    if (muted) stopMusic();
    else if (state === "playing") startMusic();
  });

  // Initial render
  renderLevelSelect();
  updateHud();
  lastTimestamp = performance.now();
  requestAnimationFrame(loop);
})();
