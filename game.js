/* ==========================================================================
   HEXA STACK RUSH 3D — Complete 100% Client-Side Game Engine
   • Levels 1–5 Free | Levels 6–500 Rewarded Ad Unlock
   • Every Power-Up, Spin, Skin, 2X Coins & Share Bonus Gated Behind Ads
   • Strict Mobile Data / Wi-Fi ON Check
   ========================================================================== */

const TOTAL_LEVELS = 500;
const FREE_LEVELS_LIMIT = 5;

// Replace these Google Test IDs with your own AdMob IDs before Play Store upload
const ADMOB_CONFIG = {
  appId: "ca-app-pub-3940256099942544~3347511713",
  bannerId: "ca-app-pub-3940256099942544/6300978111",
  interstitialId: "ca-app-pub-3940256099942544/1033173712",
  rewardedId: "ca-app-pub-3940256099942544/5224354917",
  appOpenId: "ca-app-pub-3940256099942544/9257395921"
};

const TILE_THEMES = {
  candy: {
    name: "Glossy Candy (Default)",
    roughness: 0.25,
    metalness: 0.1,
    colors: [0xff2a6d, 0x05d9e8, 0xffbe0b, 0x8338ec, 0x06d6a0, 0xff6b35, 0x3a86ff]
  },
  neon: {
    name: "Cyber Neon 3D",
    roughness: 0.15,
    metalness: 0.5,
    colors: [0xff007f, 0x00f5d4, 0xfee440, 0x9b5de5, 0x00bbf9, 0xf15bb5, 0x38b000]
  },
  gold: {
    name: "Royal Gold & Ruby",
    roughness: 0.2,
    metalness: 0.78,
    colors: [0xffd700, 0xe63946, 0x2a9d8f, 0x457b9d, 0xf4a261, 0x9d4edd, 0x00b4d8]
  },
  glass: {
    name: "Frosted Crystal",
    roughness: 0.1,
    metalness: 0.25,
    colors: [0xff758f, 0x48cae4, 0xffd166, 0xb5179e, 0x52b788, 0xf77f00, 0x4cc9f0]
  }
};

/* ---------------- Persistent LocalStorage ---------------- */
const defaultState = {
  currentLevel: 1,
  unlockedMaxLevel: FREE_LEVELS_LIMIT, // Levels 1-5 Free; Levels 6-500 Rewarded Ad
  coins: 100,
  soundEnabled: true,
  activeTheme: "candy",
  unlockedThemes: ["candy"]
};

let state = { ...defaultState, ...JSON.parse(localStorage.getItem("hexaStackRushV2") || "{}") };
function saveState() {
  localStorage.setItem("hexaStackRushV2", JSON.stringify(state));
  updateHud();
}

/* ---------------- Zero-Server Web Audio SFX & Music ---------------- */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.bgmInterval = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    this.startAmbientLoop();
  }

  playTone(freq, type = "sine", duration = 0.16, gainVal = 0.15) {
    if (!state.soundEnabled) return;
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playPlace() {
    this.playTone(290, "triangle", 0.12, 0.18);
  }

  playStackMerge(step = 0) {
    const scale = [440, 493.88, 554.37, 659.25, 739.99, 880, 987.77];
    this.playTone(scale[step % scale.length], "sine", 0.18, 0.16);
  }

  playClearPop() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, "triangle", 0.24, 0.16), idx * 50);
    });
  }
  startAmbientLoop() {
    if (this.bgmInterval) return;
    const notes = [261.63, 329.63, 392.0, 493.88, 392.0, 329.63];
    let step = 0;
    this.bgmInterval = setInterval(() => {
      if (!state.soundEnabled || document.hidden) return;
      if (this.ctx && this.ctx.state === "running") {
        this.playTone(notes[step % notes.length], "sine", 0.42, 0.025);
        step++;
      }
    }, 680);
  }
}
const sfx = new SoundEngine();

/* ---------------- Mobile Data / Wi-Fi ON Check ---------------- */
async function verifyInternetConnection() {
  const overlay = document.getElementById("offlineOverlay");
  if (!navigator.onLine) {
    overlay.classList.remove("hidden");
    return false;
  }
  try {
    await fetch("https://www.gstatic.com/generate_204", { mode: "no-cors", cache: "no-store" });
    overlay.classList.add("hidden");
    return true;
  } catch (e) {
    overlay.classList.remove("hidden");
    return false;
  }
}

window.addEventListener("online", verifyInternetConnection);
window.addEventListener("offline", () => {
  document.getElementById("offlineOverlay").classList.remove("hidden");
});
setInterval(verifyInternetConnection, 10000);

/* ---------------- AdMob + Web Portal Unified Bridge ---------------- */
const AdBridge = {
  async initBanner() {
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob) {
      try {
        const { AdMob } = window.Capacitor.Plugins;
        await AdMob.initialize({ initializeForTesting: false });
        await AdMob.showBanner({
          adId: ADMOB_CONFIG.bannerId,
          adSize: "BANNER",
          position: "BOTTOM_CENTER",
          margin: 0
        });
      } catch (e) {
        console.warn("Banner init note:", e);
      }
    }
  },

  async showRewarded(rewardTag, onRewardEarned) {
    const online = await verifyInternetConnection();
    if (!online) return;

    // 1. Android Capacitor AdMob Plugin
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob) {
      try {
        const { AdMob } = window.Capacitor.Plugins;
        await AdMob.prepareRewardVideoAd({ adId: ADMOB_CONFIG.rewardedId });
        const result = await AdMob.showRewardVideoAd();
        if (result) {
          onRewardEarned();
        }
        return;
      } catch (err) {
        console.warn("AdMob Rewarded fallback:", err);
      }
    }

    // 2. Web Gaming Portals (CrazyGames / GameDistribution / GameMonetize)
    if (window.CrazyGames && window.CrazyGames.SDK) {
      window.CrazyGames.SDK.ad.requestAd("rewarded", {
        adFinished: () => onRewardEarned(),
        adError: () => onRewardEarned()
      });
      return;
    }

    // 3. Browser Preview Simulation
    const btn = document.activeElement;
    const oldText = btn && btn.tagName === "BUTTON" ? btn.innerText : "";
    if (btn && btn.tagName === "BUTTON") {
      btn.disabled = true;
      btn.innerText = "Loading Ad...";
    }
    setTimeout(() => {
      if (btn && btn.tagName === "BUTTON") {
        btn.disabled = false;
        btn.innerText = oldText;
      }
      onRewardEarned();
    }, 1000);
  },

  showInterstitialIfDue(completedLevel) {
    // Play Store Safe: Interstitial every 3 completed levels
    if (completedLevel % 3 !== 0) return;
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob) {
      const { AdMob } = window.Capacitor.Plugins;
      AdMob.prepareInterstitial({ adId: ADMOB_CONFIG.interstitialId })
        .then(() => AdMob.showInterstitial())
        .catch(() => {});
    }
  }
};

/* ---------------- Generic Feature Ad-Lock Gate ---------------- */
let pendingFeatureAction = null;

function openFeatureAdGate(icon, title, description, onUnlockedCallback) {
  document.getElementById("featureAdIcon").innerText = icon;
  document.getElementById("featureAdTitle").innerText = title;
  document.getElementById("featureAdDesc").innerText = description;
  pendingFeatureAction = onUnlockedCallback;
  document.getElementById("featureAdModal").classList.remove("hidden");
}

document.getElementById("confirmFeatureAdBtn").onclick = () => {
  const action = pendingFeatureAction;
  document.getElementById("featureAdModal").classList.add("hidden");
  pendingFeatureAction = null;
  if (action) {
    AdBridge.showRewarded("feature_unlock", action);
  }
};

document.getElementById("cancelFeatureAdBtn").onclick = () => {
  pendingFeatureAction = null;
  document.getElementById("featureAdModal").classList.add("hidden");
};

/* ---------------- 500 Levels Generator ---------------- */
function getLevelConfig(levelNum) {
  const lvl = Math.max(1, Math.min(TOTAL_LEVELS, levelNum));
  const colorCount = Math.min(7, 3 + Math.floor((lvl - 1) / 20));
  const targetTiles = 25 + Math.floor((lvl - 1) * 0.45);
  const prefilledCount = Math.min(8, 2 + (lvl % 6));
  return { level: lvl, colorCount, targetTiles, prefilledCount };
}

/* ---------------- Three.js 3D Scene & Board ---------------- */
let scene, camera, renderer, raycaster, pointer;
let boardCells = [];
let trayStacks = [null, null, null];
let selectedTrayIdx = 0;
let clearedCount = 0;
let levelScore = 0;
let comboCount = 0;
let hammerMode = false;
let undoSnapshot = null;
let hintRingMesh = null;
let pendingUnlockLevel = null;
let doubleClaimedThisWin = false;
let wheelRotation = 0;

const HEX_RADIUS = 0.90;
const TILE_HEIGHT = 0.24;

function axialToWorld(q, r) {
  const x = HEX_RADIUS * 1.78 * (q + r * 0.5);
  const z = HEX_RADIUS * 1.54 * r;
  return { x, z };
}

function initThree() {
  const container = document.getElementById("canvasContainer");
  scene = new THREE.Scene();

  camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);
  camera.position.set(0, 12.2, 9.4);
  camera.lookAt(0, 0, 0.4);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xffffff, 0.74));
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.85);
  dirLight.position.set(6, 14, 8);
  scene.add(dirLight);

  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();

  window.addEventListener("resize", () => {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  });

  renderer.domElement.addEventListener("pointerdown", onBoardPointerDown);
  animate();
}

function createHexMesh(colorHex, height = TILE_HEIGHT, isBase = false) {
  const theme = TILE_THEMES[state.activeTheme] || TILE_THEMES.candy;
  const geo = new THREE.CylinderGeometry(HEX_RADIUS * 0.88, HEX_RADIUS * 0.92, height, 6);
  const mat = isBase
    ? new THREE.MeshStandardMaterial({ color: 0x1e294b, roughness: 0.7, metalness: 0.15 })
    : new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: theme.roughness,
        metalness: theme.metalness
      });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.y = Math.PI / 6;
  return mesh;
}

function clearHintRing() {
  if (hintRingMesh) {
    scene.remove(hintRingMesh);
    hintRingMesh = null;
  }
}

function addHexCell(q, r) {
  if (boardCells.some(c => c.q === q && c.r === r)) return false;
  const { x, z } = axialToWorld(q, r);
  const baseMesh = createHexMesh(0x1e294b, 0.16, true);
  baseMesh.position.set(x, 0, z);
  scene.add(baseMesh);

  const cell = { q, r, x, z, baseMesh, stack: [] };
  baseMesh.userData = { cell };
  boardCells.push(cell);
  return true;
}

function buildLevel(levelNum) {
  clearHintRing();
  boardCells.forEach(cell => {
    scene.remove(cell.baseMesh);
    cell.stack.forEach(t => scene.remove(t.mesh));
  });
  boardCells = [];

  const cfg = getLevelConfig(levelNum);
  clearedCount = 0;
  levelScore = 0;
  comboCount = 0;
  hammerMode = false;
  undoSnapshot = null;
  document.getElementById("puHammer").classList.remove("active-mode");

  // 19-cell core hexagonal grid (Radius 2)
  const radius = 2;
  for (let q = -radius; q <= radius; q++) {
    const r1 = Math.max(-radius, -q - radius);
    const r2 = Math.min(radius, -q + radius);
    for (let r = r1; r <= r2; r++) {
      if (levelNum > 10 && Math.abs(q) === 2 && Math.abs(r) === 2 && (q + r + levelNum) % 5 === 0) {
        continue;
      }
      addHexCell(q, r);
    }
  }

  const shuffled = [...boardCells].sort(() => Math.random() - 0.5);
  for (let i = 0; i < Math.min(cfg.prefilledCount, shuffled.length - 4); i++) {
    pushColorsToCell(shuffled[i], generateStackColors(cfg.colorCount, 3));
  }

  refillSpawnTray();
  updateHud();
}

function generateStackColors(colorCount, maxLen = 5) {
  const len = 2 + Math.floor(Math.random() * (maxLen - 1));
  const c1 = Math.floor(Math.random() * colorCount);
  const c2 = Math.floor(Math.random() * colorCount);
  const split = Math.max(1, Math.floor(len * 0.6));
  const arr = [];
  for (let i = 0; i < len; i++) {
    arr.push(i < split ? c1 : c2);
  }
  return arr;
}

function pushColorsToCell(cell, colorIndices) {
  const theme = TILE_THEMES[state.activeTheme] || TILE_THEMES.candy;
  colorIndices.forEach(cIdx => {
    const hexColor = theme.colors[cIdx % theme.colors.length];
    const mesh = createHexMesh(hexColor, TILE_HEIGHT, false);
    const yPos = 0.12 + cell.stack.length * (TILE_HEIGHT + 0.02) + TILE_HEIGHT / 2;
    mesh.position.set(cell.x, yPos, cell.z);
    mesh.userData = { cell };
    scene.add(mesh);
    cell.stack.push({ colorIdx: cIdx, mesh });
  });
}

function rebuildCellStackPositions(cell) {
  cell.stack.forEach((item, idx) => {
    item.mesh.position.set(
      cell.x,
      0.12 + idx * (TILE_HEIGHT + 0.02) + TILE_HEIGHT / 2,
      cell.z
    );
  });
}

function saveUndoSnapshot() {
  undoSnapshot = {
    cells: boardCells.map(c => ({
      q: c.q,
      r: c.r,
      colors: c.stack.map(s => s.colorIdx)
    })),
    tray: trayStacks.map(t => (t ? [...t] : null)),
    selectedTrayIdx,
    clearedCount,
    levelScore
  };
}

function restoreUndoSnapshot() {
  if (!undoSnapshot) return;
  clearHintRing();
  boardCells.forEach(cell => {
    cell.stack.forEach(t => scene.remove(t.mesh));
    cell.stack = [];
    const saved = undoSnapshot.cells.find(sc => sc.q === cell.q && sc.r === cell.r);
    if (saved && saved.colors.length) {
      pushColorsToCell(cell, saved.colors);
    }
  });
  trayStacks = undoSnapshot.tray.map(t => (t ? [...t] : null));
  selectedTrayIdx = undoSnapshot.selectedTrayIdx;
  clearedCount = undoSnapshot.clearedCount;
  levelScore = undoSnapshot.levelScore;
  undoSnapshot = null;
  renderTray();
  updateHud();
}

/* ---------------- Spawn Tray UI ---------------- */
function refillSpawnTray() {
  const cfg = getLevelConfig(state.currentLevel);
  for (let i = 0; i < 3; i++) {
    trayStacks[i] = generateStackColors(cfg.colorCount, 5);
  }
  selectedTrayIdx = 0;
  renderTray();
}

function renderTray() {
  const trayEl = document.getElementById("spawnTray");
  const theme = TILE_THEMES[state.activeTheme] || TILE_THEMES.candy;
  trayEl.innerHTML = "";

  trayStacks.forEach((stackColors, idx) => {
    const slot = document.createElement("div");
    slot.className = "tray-slot" +
      (stackColors === null ? " empty" : "") +
      (selectedTrayIdx === idx && stackColors !== null ? " selected" : "");

    if (stackColors) {
      stackColors.forEach(cIdx => {
        const chip = document.createElement("div");
        chip.className = "mini-hex-chip";
        chip.style.background = "#" + theme.colors[cIdx % theme.colors.length].toString(16).padStart(6, "0");
        slot.appendChild(chip);
      });
      const label = document.createElement("div");
      label.className = "tray-count";
      label.innerText = `${stackColors.length} tiles`;
      slot.appendChild(label);

      slot.onclick = () => {
        sfx.init();
        selectedTrayIdx = idx;
        renderTray();
      };
    }
    trayEl.appendChild(slot);
  });
}

/* ---------------- Board Interaction & Merging ---------------- */
function onBoardPointerDown(event) {
  sfx.init();
  clearHintRing();

  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const targets = [];
  boardCells.forEach(c => {
    targets.push(c.baseMesh);
    c.stack.forEach(s => targets.push(s.mesh));
  });

  const hits = raycaster.intersectObjects(targets);
  if (!hits.length) return;

  const clickedCell = hits[0].object.userData.cell;
  if (!clickedCell) return;

  // Smash Hammer Mode
  if (hammerMode) {
    if (clickedCell.stack.length > 0) {
      clickedCell.stack.forEach(s => scene.remove(s.mesh));
      clickedCell.stack = [];
      hammerMode = false;
      document.getElementById("puHammer").classList.remove("active-mode");
      document.getElementById("helperHint").innerText = "Stack smashed! Keep sorting.";
      sfx.playClearPop();
    }
    return;
  }

  if (clickedCell.stack.length > 0) return;
  const stackColors = trayStacks[selectedTrayIdx];
  if (!stackColors) return;

  saveUndoSnapshot();
  pushColorsToCell(clickedCell, stackColors);
  sfx.playPlace();
  if (navigator.vibrate) navigator.vibrate(15);

  trayStacks[selectedTrayIdx] = null;
  const nextAvail = trayStacks.findIndex(s => s !== null);
  if (nextAvail !== -1) {
    selectedTrayIdx = nextAvail;
  } else {
    refillSpawnTray();
  }
  renderTray();

  resolveMergesFromCell(clickedCell);
}

function getNeighbors(cell) {
  const dirs = [
    [1, 0], [1, -1], [0, -1],
    [-1, 0], [-1, 1], [0, 1]
  ];
  return dirs
    .map(([dq, dr]) => boardCells.find(c => c.q === cell.q + dq && c.r === cell.r + dr))
    .filter(Boolean);
}

function getTopColorRun(cell) {
  if (!cell.stack.length) return { colorIdx: null, count: 0 };
  const topColor = cell.stack[cell.stack.length - 1].colorIdx;
  let count = 0;
  for (let i = cell.stack.length - 1; i >= 0; i--) {
    if (cell.stack[i].colorIdx === topColor) count++;
    else break;
  }
  return { colorIdx: topColor, count };
}

function resolveMergesFromCell(startCell) {
  let queue = [startCell];
  let mergeStep = 0;
  let anyClearedThisTurn = false;

  while (queue.length > 0) {
    const active = queue.shift();
    if (!active.stack.length) continue;

    const topInfo = getTopColorRun(active);
    const neighbors = getNeighbors(active);

    neighbors.forEach(nb => {
      if (!nb.stack.length) return;
      const nbTop = getTopColorRun(nb);
      if (nbTop.colorIdx === topInfo.colorIdx) {
        const moved = nb.stack.splice(nb.stack.length - nbTop.count, nbTop.count);
        moved.forEach(item => {
          item.mesh.userData = { cell: active };
          active.stack.push(item);
        });
        rebuildCellStackPositions(nb);
        rebuildCellStackPositions(active);
        sfx.playStackMerge(mergeStep++);
        if (nb.stack.length > 0) queue.push(nb);
      }
    });

    const updatedTop = getTopColorRun(active);
    if (updatedTop.count >= 10) {
      const removed = active.stack.splice(active.stack.length - updatedTop.count, updatedTop.count);
      removed.forEach(item => scene.remove(item.mesh));
      rebuildCellStackPositions(active);

      anyClearedThisTurn = true;
      comboCount++;
      const gained = updatedTop.count * comboCount;
      clearedCount += updatedTop.count;
      levelScore += gained * 10;

      sfx.playClearPop();
      if (navigator.vibrate) navigator.vibrate([25, 30, 40]);

      if (comboCount >= 2) {
        const cb = document.getElementById("comboBanner");
        cb.innerText = `COMBO x${comboCount}! +${gained * 10}`;
        cb.classList.remove("hidden");
        setTimeout(() => cb.classList.add("hidden"), 1100);
      }

      if (active.stack.length > 0) queue.push(active);
    }
  }

  if (!anyClearedThisTurn) comboCount = 0;
  updateHud();
  checkWinOrLose();
}

function checkWinOrLose() {
  const cfg = getLevelConfig(state.currentLevel);
  if (clearedCount >= cfg.targetTiles) {
    doubleClaimedThisWin = false;
    state.coins += 50;
    saveState();
    sfx.playWin();
    document.getElementById("winLvlNum").innerText = state.currentLevel;
    document.getElementById("winScore").innerText = levelScore;
    document.getElementById("doubleCoinsAdBtn").disabled = false;
    document.getElementById("doubleCoinsAdBtn").innerText = "🎬 Watch Ad: Claim 2X Coins (+100)";
    document.getElementById("winModal").classList.remove("hidden");
    AdBridge.showInterstitialIfDue(state.currentLevel);
    return;
  }

  const hasEmptyCell = boardCells.some(c => c.stack.length === 0);
  if (!hasEmptyCell) {
    document.getElementById("loseModal").classList.remove("hidden");
  }
}

/* ---------------- HUD & Level Unlock System ---------------- */
function updateHud() {
  const cfg = getLevelConfig(state.currentLevel);
  document.getElementById("hudLevelText").innerText = `LVL ${state.currentLevel}`;
  document.getElementById("hudCoins").innerText = state.coins;
  document.getElementById("hudCleared").innerText = clearedCount;
  document.getElementById("hudTarget").innerText = cfg.targetTiles;

  const pct = Math.min(100, Math.round((clearedCount / cfg.targetTiles) * 100));
  document.getElementById("hudProgressFill").style.width = `${pct}%`;
  document.getElementById("soundBtn").innerText = state.soundEnabled ? "🔊" : "🔇";
}

function requestStartLevel(targetLevel) {
  if (targetLevel <= state.unlockedMaxLevel) {
    state.currentLevel = targetLevel;
    saveState();
    document.getElementById("levelsModal").classList.add("hidden");
    document.getElementById("winModal").classList.add("hidden");
    document.getElementById("loseModal").classList.add("hidden");
    buildLevel(targetLevel);
  } else {
    // Levels 6 - 500 require watching a Rewarded Ad
    pendingUnlockLevel = targetLevel;
    document.getElementById("unlockLvlNum").innerText = targetLevel;
    document.getElementById("unlockLvlNum2").innerText = targetLevel;
    document.getElementById("unlockModal").classList.remove("hidden");
  }
}

document.getElementById("watchUnlockAdBtn").onclick = () => {
  if (!pendingUnlockLevel) return;
  AdBridge.showRewarded(`unlock_level_${pendingUnlockLevel}`, () => {
    state.unlockedMaxLevel = Math.max(state.unlockedMaxLevel, pendingUnlockLevel);
    state.currentLevel = pendingUnlockLevel;
    saveState();
    document.getElementById("unlockModal").classList.add("hidden");
    document.getElementById("levelsModal").classList.add("hidden");
    document.getElementById("winModal").classList.add("hidden");
    buildLevel(pendingUnlockLevel);
  });
};

document.getElementById("closeUnlockBtn").onclick = () => {
  document.getElementById("unlockModal").classList.add("hidden");
};

document.getElementById("nextLevelBtn").onclick = () => {
  const next = Math.min(TOTAL_LEVELS, state.currentLevel + 1);
  document.getElementById("winModal").classList.add("hidden");
  requestStartLevel(next);
};

document.getElementById("doubleCoinsAdBtn").onclick = () => {
  if (doubleClaimedThisWin) return;
  AdBridge.showRewarded("double_coins", () => {
    doubleClaimedThisWin = true;
    state.coins += 50; // Total +100 for this level
    saveState();
    const btn = document.getElementById("doubleCoinsAdBtn");
    btn.disabled = true;
    btn.innerText = "✅ 2X Coins Claimed (+100)!";
  });
};

/* ---------------- 6 Ad-Locked Power-Up Buttons ---------------- */
document.getElementById("puUndo").onclick = () => {
  if (!undoSnapshot) {
    document.getElementById("helperHint").innerText = "Place a stack first before using Undo!";
    return;
  }
  openFeatureAdGate("↩️", "Undo Last Move", "Watch a short rewarded ad to undo your previous stack placement.", () => {
    restoreUndoSnapshot();
    sfx.playPlace();
    document.getElementById("helperHint").innerText = "Last move undone!";
  });
};

document.getElementById("puHint").onclick = () => {
  openFeatureAdGate("💡", "Smart Move Hint", "Watch a short rewarded ad to highlight the best matching hex slot.", () => {
    const stack = trayStacks[selectedTrayIdx];
    const emptyCells = boardCells.filter(c => c.stack.length === 0);
    if (!stack || !emptyCells.length) return;

    const topColor = stack[stack.length - 1];
    let bestCell = emptyCells[0];
    for (const cell of emptyCells) {
      const hasMatch = getNeighbors(cell).some(nb => nb.stack.length > 0 && getTopColorRun(nb).colorIdx === topColor);
      if (hasMatch) {
        bestCell = cell;
        break;
      }
    }

    clearHintRing();
    const ringGeo = new THREE.RingGeometry(0.45, 0.78, 6);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffbe0b, side: THREE.DoubleSide });
    hintRingMesh = new THREE.Mesh(ringGeo, ringMat);
    hintRingMesh.rotation.x = -Math.PI / 2;
    hintRingMesh.position.set(bestCell.x, 0.14, bestCell.z);
    scene.add(hintRingMesh);
    document.getElementById("helperHint").innerText = "Tap the glowing gold hex slot!";
  });
};

document.getElementById("puHammer").onclick = () => {
  const occupied = boardCells.some(c => c.stack.length > 0);
  if (!occupied) {
    document.getElementById("helperHint").innerText = "No stacks on board to smash!";
    return;
  }
  openFeatureAdGate("🔨", "Smash Hammer", "Watch a short rewarded ad, then tap any stack on the board to destroy it.", () => {
    hammerMode = true;
    document.getElementById("puHammer").classList.add("active-mode");
    document.getElementById("helperHint").innerText = "Tap any 3D stack on the board to smash it!";
  });
};

document.getElementById("puShuffle").onclick = () => {
  openFeatureAdGate("🔀", "Shuffle Tray", "Watch a short rewarded ad to replace your 3 bottom stacks with fresh colors.", () => {
    refillSpawnTray();
    sfx.playPlace();
    document.getElementById("helperHint").innerText = "New stacks shuffled!";
  });
};

document.getElementById("puClearColor").onclick = () => {
  const occupied = boardCells.filter(c => c.stack.length > 0);
  if (!occupied.length) return;
  openFeatureAdGate("✨", "Color Bomb", "Watch a short rewarded ad to clear an entire color from the 3D board!", () => {
    const targetColor = occupied[0].stack[occupied[0].stack.length - 1].colorIdx;
    let removedTotal = 0;
    boardCells.forEach(cell => {
      const kept = [];
      cell.stack.forEach(item => {
        if (item.colorIdx === targetColor) {
          scene.remove(item.mesh);
          removedTotal++;
        } else {
          kept.push(item);
        }
      });
      cell.stack = kept;
      rebuildCellStackPositions(cell);
    });
    clearedCount += removedTotal;
    sfx.playClearPop();
    updateHud();
    checkWinOrLose();
  });
};

document.getElementById("puExtraPad").onclick = () => {
  openFeatureAdGate("➕", "Extra Hex Slot", "Watch a short rewarded ad to unlock an extra hex pad on your board!", () => {
    const outerRing = [
      [3, 0], [0, 3], [-3, 0], [0, -3], [3, -3], [-3, 3], [2, 1], [-2, -1]
    ];
    for (const [q, r] of outerRing) {
      if (addHexCell(q, r)) {
        sfx.playPlace();
        document.getElementById("helperHint").innerText = "Extra hex pad added to board!";
        return;
      }
    }
    document.getElementById("helperHint").innerText = "Maximum board pads already unlocked!";
  });
};

/* ---------------- Revive & Restart ---------------- */
document.getElementById("reviveAdBtn").onclick = () => {
  AdBridge.showRewarded("revive_smash_3", () => {
    const occupied = boardCells.filter(c => c.stack.length > 0).slice(0, 3);
    occupied.forEach(cell => {
      cell.stack.forEach(item => scene.remove(item.mesh));
      cell.stack = [];
    });
    document.getElementById("loseModal").classList.add("hidden");
    sfx.playClearPop();
  });
};

document.getElementById("restartLvlBtn").onclick = () => {
  document.getElementById("loseModal").classList.add("hidden");
  buildLevel(state.currentLevel);
};

/* ---------------- Ad-Locked Share & Earn ---------------- */
function triggerAdGatedShare() {
  openFeatureAdGate("📤", "Share & Earn +50 Coins", "Watch a short rewarded ad to share your score and claim +50 bonus coins!", async () => {
    state.coins += 50;
    saveState();
    const shareText = `🏆 I reached Level ${state.currentLevel} (Score: ${levelScore}) in Hexa Stack Rush 3D! Can you beat my 3D sorting record?`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Hexa Stack Rush 3D", text: shareText });
        return;
      } catch (e) {}
    }
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(shareText);
      alert("Score copied & +50 Coins added! Paste and share with your friends.");
    }
  });
}

document.getElementById("shareTopBtn").onclick = triggerAdGatedShare;
document.getElementById("shareWinBtn").onclick = triggerAdGatedShare;

/* ---------------- 500 Levels Drawer (5 Range Tabs x 100 Levels) ---------------- */
function renderLevelsRange(startLvl, endLvl) {
  const grid = document.getElementById("levelsGrid");
  grid.innerHTML = "";
  for (let i = startLvl; i <= endLvl; i++) {
    const btn = document.createElement("button");
    const isUnlocked = i <= state.unlockedMaxLevel;
    btn.className = "lvl-cell " +
      (i === state.currentLevel ? "current" : isUnlocked ? "unlocked" : "locked");
    btn.innerHTML = isUnlocked ? `<span>${i}</span>` : `<span>🔒</span><small>${i}</small>`;
    btn.onclick = () => requestStartLevel(i);
    grid.appendChild(btn);
  }
}

document.getElementById("levelsMenuBtn").onclick = () => {
  const tabsEl = document.getElementById("levelRangeTabs");
  tabsEl.innerHTML = "";
  const ranges = [
    [1, 100], [101, 200], [201, 300], [301, 400], [401, 500]
  ];
  const activeRangeIdx = Math.floor((state.currentLevel - 1) / 100);

  ranges.forEach(([s, e], idx) => {
    const tab = document.createElement("button");
    tab.className = "range-tab" + (idx === activeRangeIdx ? " active" : "");
    tab.innerText = `${s}-${e}`;
    tab.onclick = () => {
      document.querySelectorAll(".range-tab").forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      renderLevelsRange(s, e);
    };
    tabsEl.appendChild(tab);
  });

  renderLevelsRange(ranges[activeRangeIdx][0], ranges[activeRangeIdx][1]);
  document.getElementById("levelsModal").classList.remove("hidden");
};

document.getElementById("closeLevelsBtn").onclick = () => {
  document.getElementById("levelsModal").classList.add("hidden");
};

/* ---------------- Ad-Locked Daily Lucky Spin Wheel ---------------- */
document.getElementById("spinBtn").onclick = () => {
  document.getElementById("spinModal").classList.remove("hidden");
};

document.getElementById("closeSpinBtn").onclick = () => {
  document.getElementById("spinModal").classList.add("hidden");
};

document.getElementById("watchSpinAdBtn").onclick = () => {
  AdBridge.showRewarded("daily_spin_wheel", () => {
    wheelRotation += 1080 + Math.floor(Math.random() * 360);
    document.getElementById("wheelVisual").style.transform = `rotate(${wheelRotation}deg)`;
    const prizes = [
      { label: "🎉 You Won +100 Coins!", apply: () => { state.coins += 100; } },
      { label: "💎 Jackpot! +250 Coins!", apply: () => { state.coins += 250; } },
      { label: "🔓 Next Level Unlocked Free!", apply: () => { state.unlockedMaxLevel = Math.min(TOTAL_LEVELS, state.unlockedMaxLevel + 1); } },
      { label: "🪙 Lucky Bonus: +150 Coins!", apply: () => { state.coins += 150; } }
    ];
    const won = prizes[Math.floor(Math.random() * prizes.length)];
    setTimeout(() => {
      won.apply();
      saveState();
      sfx.playWin();
      document.getElementById("spinResultText").innerHTML = `<strong>${won.label}</strong>`;
    }, 1450);
  });
};

/* ---------------- Ad-Locked 3D Tile Skins ---------------- */
document.getElementById("skinBtn").onclick = () => {
  const list = document.getElementById("skinsList");
  list.innerHTML = "";
  Object.entries(TILE_THEMES).forEach(([key, theme]) => {
    const row = document.createElement("div");
    row.className = "skin-item";
    const owned = state.unlockedThemes.includes(key);
    const active = state.activeTheme === key;

    const btn = document.createElement("button");
    btn.className = active ? "btn-primary" : owned ? "btn-secondary" : "btn-ad";
    btn.style.width = "auto";
    btn.style.padding = "7px 12px";
    btn.style.margin = "0";
    btn.innerText = active ? "Equipped" : owned ? "Equip" : "🎬 Watch Ad";

    btn.onclick = () => {
      if (owned) {
        state.activeTheme = key;
        saveState();
        buildLevel(state.currentLevel);
        document.getElementById("skinsModal").classList.add("hidden");
      } else {
        AdBridge.showRewarded(`unlock_skin_${key}`, () => {
          state.unlockedThemes.push(key);
          state.activeTheme = key;
          saveState();
          buildLevel(state.currentLevel);
          document.getElementById("skinsModal").classList.add("hidden");
        });
      }
    };

    row.innerHTML = `<div><strong>${theme.name}</strong></div>`;
    row.appendChild(btn);
    list.appendChild(row);
  });
  document.getElementById("skinsModal").classList.remove("hidden");
};

document.getElementById("closeSkinsBtn").onclick = () => {
  document.getElementById("skinsModal").classList.add("hidden");
};

/* ---------------- Sound & Privacy Info ---------------- */
document.getElementById("soundBtn").onclick = () => {
  state.soundEnabled = !state.soundEnabled;
  if (state.soundEnabled) sfx.init();
  saveState();
};

document.getElementById("infoBtn").onclick = () => {
  document.getElementById("infoModal").classList.remove("hidden");
};
document.getElementById("closeInfoBtn").onclick = () => {
  document.getElementById("infoModal").classList.add("hidden");
};
document.getElementById("closeInfoOkBtn").onclick = () => {
  document.getElementById("infoModal").classList.add("hidden");
};
document.getElementById("retryNetBtn").onclick = verifyInternetConnection;

/* ---------------- 3D Animation Loop ---------------- */
function animate() {
  requestAnimationFrame(animate);
  if (hintRingMesh) {
    hintRingMesh.rotation.z += 0.04;
  }
  renderer.render(scene, camera);
}

/* ---------------- Boot ---------------- */
window.addEventListener("DOMContentLoaded", async () => {
  initThree();
  buildLevel(state.currentLevel);
  await verifyInternetConnection();
  AdBridge.initBanner();
});
