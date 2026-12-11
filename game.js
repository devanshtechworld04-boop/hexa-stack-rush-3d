/* ==========================================================================
   HEXA STACK RUSH 3D v2.1 — Strict Ad-Verified Production Build
   • Local Three.js 3D Engine (Instant Board & Tray Rendering)
   • Strict AdMob Verification: Zero Coins / Zero Unlocks Until Ad Completes
   • 6-Option Spin Wheel • 9 3D Themes • Levels 1–5 Free, 6–500 Ad-Gated
   ========================================================================== */

const TOTAL_LEVELS = 500;
const FREE_LEVELS_LIMIT = 5;

const ADMOB_CONFIG = {
  appId: "ca-app-pub-1635608292099840~5993152451",
  appOpenId: "ca-app-pub-1635608292099840/3579963294",
  bannerId: "ca-app-pub-1635608292099840/8595265067",
  interstitialId: "ca-app-pub-1635608292099840/5969101728",
  nativeAdvancedId: "ca-app-pub-1635608292099840/4893044966",
  rewardedId: "ca-app-pub-1635608292099840/5610009072",
  rewardedInterstitialId: "ca-app-pub-1635608292099840/1862335754"
};

const TILE_THEMES = {
  candy: {
    name: "1. Glossy Candy (Default)",
    roughness: 0.25,
    metalness: 0.1,
    colors: [0xff2a6d, 0x05d9e8, 0xffbe0b, 0x8338ec, 0x06d6a0, 0xff6b35, 0x3a86ff]
  },
  neon: {
    name: "2. Cyber Neon 3D",
    roughness: 0.15,
    metalness: 0.5,
    colors: [0xff007f, 0x00f5d4, 0xfee440, 0x9b5de5, 0x00bbf9, 0xf15bb5, 0x38b000]
  },
  gold: {
    name: "3. Royal Gold & Ruby",
    roughness: 0.2,
    metalness: 0.78,
    colors: [0xffd700, 0xe63946, 0x2a9d8f, 0x457b9d, 0xf4a261, 0x9d4edd, 0x00b4d8]
  },
  glass: {
    name: "4. Frosted Crystal",
    roughness: 0.1,
    metalness: 0.25,
    colors: [0xff758f, 0x48cae4, 0xffd166, 0xb5179e, 0x52b788, 0xf77f00, 0x4cc9f0]
  },
  emerald: {
    name: "5. Emerald Matrix 3D",
    roughness: 0.18,
    metalness: 0.6,
    colors: [0x10b981, 0x34d399, 0x059669, 0xa7f3d0, 0xfbbf24, 0x06b6d4, 0x6ee7b7]
  },
  lava: {
    name: "6. Sunset Lava 3D",
    roughness: 0.22,
    metalness: 0.45,
    colors: [0xff4500, 0xff8c00, 0xffd700, 0xdc143c, 0xff1493, 0x9400d3, 0xff6347]
  },
  ocean: {
    name: "7. Deep Ocean Pearl",
    roughness: 0.14,
    metalness: 0.55,
    colors: [0x0077b6, 0x00b4d8, 0x90e0ef, 0x48cae4, 0x03045e, 0x2ec4b6, 0xff9f1c]
  },
  galaxy: {
    name: "8. Cosmic Galaxy 3D",
    roughness: 0.16,
    metalness: 0.7,
    colors: [0x7209b7, 0x3a0ca3, 0x4361ee, 0x4cc9f0, 0xf72585, 0xb5179e, 0xfee440]
  },
  sakura: {
    name: "9. Sakura Samurai 3D",
    roughness: 0.2,
    metalness: 0.35,
    colors: [0xff8fa3, 0xff4d6d, 0xc9184a, 0xffccd5, 0xffb703, 0x8338ec, 0x06d6a0]
  }
};

const SPIN_PRIZES = [
  { label: "+100 Coins 🪙", apply: () => { state.coins += 100; } },
  { label: "+250 Coins 🪙", apply: () => { state.coins += 250; } },
  { label: "Free Next Level Unlocked 🔓", apply: () => { state.unlockedMaxLevel = Math.min(TOTAL_LEVELS, state.unlockedMaxLevel + 1); } },
  { label: "JACKPOT +500 Coins 💎", apply: () => { state.coins += 500; } },
  { label: "+150 Coins 🪙", apply: () => { state.coins += 150; } },
  { label: "+300 Bonus Coins ⚡", apply: () => { state.coins += 300; } }
];

const defaultState = {
  currentLevel: 1,
  unlockedMaxLevel: FREE_LEVELS_LIMIT,
  coins: 100,
  soundEnabled: true,
  activeTheme: "candy",
  unlockedThemes: ["candy"],
  chestCharge: 0,
  streakDays: 1,
  lastLoginDate: new Date().toDateString(),
  streakClaimedToday: false,
  questTilesCleared: 0,
  questCombosHit: 0,
  questPowerupsUsed: 0,
  questClaimed: [false, false, false]
};

let state = { ...defaultState, ...JSON.parse(localStorage.getItem("hexaStackRushV4") || "{}") };

function checkDailyReset() {
  const today = new Date().toDateString();
  if (state.lastLoginDate !== today) {
    state.streakDays = Math.min(30, state.streakDays + 1);
    state.lastLoginDate = today;
    state.streakClaimedToday = false;
    state.questTilesCleared = 0;
    state.questCombosHit = 0;
    state.questPowerupsUsed = 0;
    state.questClaimed = [false, false, false];
  }
}
checkDailyReset();

function saveState() {
  localStorage.setItem("hexaStackRushV4", JSON.stringify(state));
  updateHud();
}

function getRankTitle(unlockedLvl) {
  if (unlockedLvl >= 300) return "Hexa Grandmaster";
  if (unlockedLvl >= 150) return "Diamond Master";
  if (unlockedLvl >= 60) return "Gold Architect";
  if (unlockedLvl >= 15) return "Silver Stacker";
  return "Bronze Sorter";
}

function showStatusToast(msg) {
  const hint = document.getElementById("helperHint");
  if (hint) hint.innerText = msg;
}

/* ---------------- Web Audio SFX & Music ---------------- */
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

  playPlace() { this.playTone(290, "triangle", 0.12, 0.18); }
  playWheelTick() { this.playTone(620, "square", 0.04, 0.08); }
  playStackMerge(step = 0) {
    const scale = [440, 493.88, 554.37, 659.25, 739.99, 880, 987.77];
    this.playTone(scale[step % scale.length], "sine", 0.18, 0.16);
  }
  playClearPop() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, "triangle", 0.24, 0.16), idx * 50);
    });
  }
  playWin() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, "sine", 0.32, 0.18), idx * 75);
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

/* ---------------- Strict Production AdMob Bridge ---------------- */
const AdBridge = {
  initialized: false,
  isAdPlaying: false,
  lastAppOpenShownAt: 0,

  isNativeAndroid() {
    return Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  },

  getPlugin() {
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob) {
      return window.Capacitor.Plugins.AdMob;
    }
    return null;
  },

  async initAllAds() {
    const AdMob = this.getPlugin();
    if (!AdMob) return;
    try {
      await AdMob.initialize({ initializeForTesting: false });
      this.initialized = true;

      await AdMob.showBanner({
        adId: ADMOB_CONFIG.bannerId,
        adSize: "BANNER",
        position: "BOTTOM_CENTER",
        margin: 0
      });

      // Pre-load Rewarded & Interstitial immediately so first tap is ready
      AdMob.prepareRewardVideoAd({ adId: ADMOB_CONFIG.rewardedId }).catch(() => {});
      AdMob.prepareRewardInterstitialAd({ adId: ADMOB_CONFIG.rewardedInterstitialId }).catch(() => {});
      AdMob.prepareInterstitial({ adId: ADMOB_CONFIG.interstitialId }).catch(() => {});

      await this.triggerAppOpenAd();
    } catch (e) {
      console.warn("AdMob init note:", e);
    }
  },

  async triggerAppOpenAd() {
    const AdMob = this.getPlugin();
    if (!AdMob || !this.initialized) return;
    const now = Date.now();
    if (now - this.lastAppOpenShownAt < 60000) return;
    try {
      if (typeof AdMob.loadAppOpen === "function" && typeof AdMob.showAppOpen === "function") {
        await AdMob.loadAppOpen({ adId: ADMOB_CONFIG.appOpenId });
        await AdMob.showAppOpen({ adId: ADMOB_CONFIG.appOpenId });
        this.lastAppOpenShownAt = Date.now();
      }
    } catch (e) {}
  },

  async showRewarded(rewardTag, onRewardEarned) {
    if (this.isAdPlaying) return;
    const online = await verifyInternetConnection();
    if (!online) return;

    const btn = document.activeElement;
    const oldText = btn && btn.tagName === "BUTTON" ? btn.innerText : "";
    const setBtnLoading = (loading) => {
      if (btn && btn.tagName === "BUTTON") {
        btn.disabled = loading;
        btn.innerText = loading ? "⏳ Loading Ad..." : oldText;
      }
    };

    const AdMob = this.getPlugin();
    if (AdMob || this.isNativeAndroid()) {
      if (!AdMob) {
        showStatusToast("Ad service initializing... Please wait 3s and tap again.");
        return;
      }
      this.isAdPlaying = true;
      setBtnLoading(true);
      try {
        await AdMob.prepareRewardVideoAd({ adId: ADMOB_CONFIG.rewardedId });
        const reward = await AdMob.showRewardVideoAd();
        // Grant reward ONLY after ad completes and returns reward object
        if (reward && (reward.amount > 0 || reward.type)) {
          onRewardEarned();
        } else {
          showStatusToast("Watch the full ad to claim your reward!");
        }
        // Pre-warm next ad
        AdMob.prepareRewardVideoAd({ adId: ADMOB_CONFIG.rewardedId }).catch(() => {});
      } catch (err1) {
        // Try Rewarded Interstitial as backup ad unit
        try {
          await AdMob.prepareRewardInterstitialAd({ adId: ADMOB_CONFIG.rewardedInterstitialId });
          const reward2 = await AdMob.showRewardInterstitialAd();
          if (reward2 && (reward2.amount > 0 || reward2.type)) {
            onRewardEarned();
          } else {
            showStatusToast("Watch the full ad to claim your reward!");
          }
        } catch (err2) {
          // NEVER grant coins on error! Inform user cleanly
          showStatusToast("Ad is still loading from AdMob. Wait 5 seconds and tap again!");
        }
      } finally {
        this.isAdPlaying = false;
        setBtnLoading(false);
      }
      return;
    }

    // Web Gaming Portals (CrazyGames)
    if (window.CrazyGames && window.CrazyGames.SDK) {
      window.CrazyGames.SDK.ad.requestAd("rewarded", {
        adFinished: () => onRewardEarned(),
        adError: () => showStatusToast("Ad unavailable right now. Try again.")
      });
      return;
    }

    // Desktop Web Browser Preview Only (Non-Android)
    setBtnLoading(true);
    setTimeout(() => {
      setBtnLoading(false);
      onRewardEarned();
    }, 900);
  },

  async showRewardedInterstitial(rewardTag, onRewardEarned) {
    if (this.isAdPlaying) return;
    const online = await verifyInternetConnection();
    if (!online) return;

    const btn = document.activeElement;
    const oldText = btn && btn.tagName === "BUTTON" ? btn.innerText : "";
    const setBtnLoading = (loading) => {
      if (btn && btn.tagName === "BUTTON") {
        btn.disabled = loading;
        btn.innerText = loading ? "⏳ Loading Ad..." : oldText;
      }
    };

    const AdMob = this.getPlugin();
    if (AdMob || this.isNativeAndroid()) {
      if (!AdMob) {
        showStatusToast("Ad service initializing... Wait 3s and try again.");
        return;
      }
      this.isAdPlaying = true;
      setBtnLoading(true);
      try {
        await AdMob.prepareRewardInterstitialAd({ adId: ADMOB_CONFIG.rewardedInterstitialId });
        const reward = await AdMob.showRewardInterstitialAd();
        if (reward && (reward.amount > 0 || reward.type)) {
          onRewardEarned();
        } else {
          showStatusToast("Watch the full ad to activate this power-up!");
        }
        AdMob.prepareRewardInterstitialAd({ adId: ADMOB_CONFIG.rewardedInterstitialId }).catch(() => {});
      } catch (err1) {
        this.isAdPlaying = false;
        setBtnLoading(false);
        return this.showRewarded(rewardTag, onRewardEarned);
      } finally {
        this.isAdPlaying = false;
        setBtnLoading(false);
      }
      return;
    }

    return this.showRewarded(rewardTag, onRewardEarned);
  },

  showInterstitialIfDue(completedLevel) {
    if (completedLevel % 3 !== 0) return;
    const AdMob = this.getPlugin();
    if (AdMob) {
      AdMob.prepareInterstitial({ adId: ADMOB_CONFIG.interstitialId })
        .then(() => AdMob.showInterstitial())
        .catch(() => {});
    }
  }
};

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    AdBridge.triggerAppOpenAd();
  }
});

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
    AdBridge.showRewardedInterstitial("powerup_unlock", () => {
      state.questPowerupsUsed++;
      saveState();
      action();
    });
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
let isWheelSpinning = false;
let activeParticles = [];
let activeJumpAnims = [];

const HEX_RADIUS = 0.90;
const TILE_HEIGHT = 0.24;

function axialToWorld(q, r) {
  const x = HEX_RADIUS * 1.78 * (q + r * 0.5);
  const z = HEX_RADIUS * 1.54 * r;
  return { x, z };
}

function initThree() {
  const container = document.getElementById("canvasContainer");
  if (typeof THREE === "undefined") {
    showStatusToast("3D graphics failed to initialize. Please restart app.");
    return;
  }
  scene = new THREE.Scene();

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || (window.innerHeight - 230);

  camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
  camera.position.set(0, 12.2, 9.4);
  camera.lookAt(0, 0, 0.4);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xffffff, 0.78));
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.85);
  dirLight.position.set(6, 14, 8);
  scene.add(dirLight);

  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();

  window.addEventListener("resize", () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || (window.innerHeight - 230);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });

  renderer.domElement.addEventListener("pointerdown", onBoardPointerDown);
  animate();
}

function createHexMesh(colorHex, height = TILE_HEIGHT, isBase = false) {
  const theme = TILE_THEMES[state.activeTheme] || TILE_THEMES.candy;
  const geo = new THREE.CylinderGeometry(HEX_RADIUS * 0.88, HEX_RADIUS * 0.92, height, 6);
  const mat = isBase
    ? new THREE.MeshStandardMaterial({ color: 0x24325c, roughness: 0.65, metalness: 0.2 })
    : new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: theme.roughness,
        metalness: theme.metalness
      });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.y = Math.PI / 6;
  return mesh;
}

function spawnBurstParticles(x, y, z, colorHex) {
  if (!scene) return;
  const geo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
  for (let i = 0; i < 16; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    const p = new THREE.Mesh(geo, mat);
    p.position.set(x, y, z);
    const angle = (Math.PI * 2 * i) / 16 + Math.random() * 0.3;
    const speed = 0.05 + Math.random() * 0.07;
    scene.add(p);
    activeParticles.push({
      mesh: p,
      vx: Math.cos(angle) * speed,
      vy: 0.09 + Math.random() * 0.08,
      vz: Math.sin(angle) * speed,
      life: 32
    });
  }
}

function clearHintRing() {
  if (hintRingMesh && scene) {
    scene.remove(hintRingMesh);
    hintRingMesh = null;
  }
}

function addHexCell(q, r) {
  if (!scene || boardCells.some(c => c.q === q && c.r === r)) return false;
  const { x, z } = axialToWorld(q, r);
  const baseMesh = createHexMesh(0x24325c, 0.18, true);
  baseMesh.position.set(x, 0, z);
  scene.add(baseMesh);

  const cell = { q, r, x, z, baseMesh, stack: [] };
  baseMesh.userData = { cell };
  boardCells.push(cell);
  return true;
}

function buildLevel(levelNum) {
  clearHintRing();
  activeJumpAnims = [];
  if (scene) {
    boardCells.forEach(cell => {
      scene.remove(cell.baseMesh);
      cell.stack.forEach(t => scene.remove(t.mesh));
    });
  }
  boardCells = [];

  const cfg = getLevelConfig(levelNum);
  clearedCount = 0;
  levelScore = 0;
  comboCount = 0;
  hammerMode = false;
  undoSnapshot = null;
  document.getElementById("puHammer").classList.remove("active-mode");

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
  if (!scene) return;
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

function rebuildCellStackPositions(cell, animateFrom = null) {
  cell.stack.forEach((item, idx) => {
    const targetY = 0.12 + idx * (TILE_HEIGHT + 0.02) + TILE_HEIGHT / 2;
    if (animateFrom && item.justMoved) {
      item.justMoved = false;
      activeJumpAnims.push({
        mesh: item.mesh,
        sx: animateFrom.x,
        sy: animateFrom.y,
        sz: animateFrom.z,
        tx: cell.x,
        ty: targetY,
        tz: cell.z,
        t: 0
      });
    } else {
      item.mesh.position.set(cell.x, targetY, cell.z);
    }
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
  activeJumpAnims = [];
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

  if (hammerMode) {
    if (clickedCell.stack.length > 0) {
      spawnBurstParticles(clickedCell.x, 0.5, clickedCell.z, 0xffbe0b);
      clickedCell.stack.forEach(s => scene.remove(s.mesh));
      clickedCell.stack = [];
      hammerMode = false;
      document.getElementById("puHammer").classList.remove("active-mode");
      showStatusToast("Stack smashed! Keep sorting.");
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
  const theme = TILE_THEMES[state.activeTheme] || TILE_THEMES.candy;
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
        const originPos = { x: nb.x, y: 0.12 + nb.stack.length * TILE_HEIGHT, z: nb.z };
        const moved = nb.stack.splice(nb.stack.length - nbTop.count, nbTop.count);
        moved.forEach(item => {
          item.mesh.userData = { cell: active };
          item.justMoved = true;
          active.stack.push(item);
        });
        rebuildCellStackPositions(nb);
        rebuildCellStackPositions(active, originPos);
        sfx.playStackMerge(mergeStep++);
        if (nb.stack.length > 0) queue.push(nb);
      }
    });

    const updatedTop = getTopColorRun(active);
    if (updatedTop.count >= 10) {
      const hexColor = theme.colors[updatedTop.colorIdx % theme.colors.length];
      const topY = 0.12 + active.stack.length * TILE_HEIGHT;
      spawnBurstParticles(active.x, topY, active.z, hexColor);

      const removed = active.stack.splice(active.stack.length - updatedTop.count, updatedTop.count);
      removed.forEach(item => scene.remove(item.mesh));
      rebuildCellStackPositions(active);

      anyClearedThisTurn = true;
      comboCount++;
      const gained = updatedTop.count * comboCount;
      clearedCount += updatedTop.count;
      levelScore += gained * 10;

      state.chestCharge = Math.min(100, state.chestCharge + 15);
      state.questTilesCleared += updatedTop.count;
      if (comboCount >= 2) state.questCombosHit++;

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
  saveState();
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

/* ---------------- Safe HUD Update ---------------- */
function setTextSafe(id, val) {
  const el = document.getElementById(id);
  if (el) el.innerText = val;
}

function updateHud() {
  const cfg = getLevelConfig(state.currentLevel);
  setTextSafe("hudLevelText", `LVL ${state.currentLevel}`);
  setTextSafe("hudCoins", state.coins);
  setTextSafe("hudCleared", clearedCount);
  setTextSafe("hudTarget", cfg.targetTiles);
  setTextSafe("hudRankName", getRankTitle(state.unlockedMaxLevel));
  setTextSafe("hudStreakDays", state.streakDays);
  setTextSafe("hudChestPct", state.chestCharge);

  const chestPill = document.getElementById("chestProgressPill");
  if (chestPill) {
    if (state.chestCharge >= 100) chestPill.classList.add("ready");
    else chestPill.classList.remove("ready");
  }

  const fill = document.getElementById("hudProgressFill");
  if (fill) {
    const pct = Math.min(100, Math.round((clearedCount / cfg.targetTiles) * 100));
    fill.style.width = `${pct}%`;
  }
  setTextSafe("soundBtn", state.soundEnabled ? "🔊" : "🔇");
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
    pendingUnlockLevel = targetLevel;
    setTextSafe("unlockLvlNum", targetLevel);
    setTextSafe("unlockLvlNum2", targetLevel);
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
    state.coins += 50;
    saveState();
    const btn = document.getElementById("doubleCoinsAdBtn");
    btn.disabled = true;
    btn.innerText = "✅ 2X Coins Claimed (+100)!";
  });
};

/* ---------------- 6 Ad-Locked Power-Up Buttons ---------------- */
document.getElementById("puUndo").onclick = () => {
  if (!undoSnapshot) {
    showStatusToast("Place a stack first before using Undo!");
    return;
  }
  openFeatureAdGate("↩️", "Undo Last Move", "Watch a short rewarded ad to undo your previous stack placement.", () => {
    restoreUndoSnapshot();
    sfx.playPlace();
    showStatusToast("Last move undone!");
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
    showStatusToast("Tap the glowing gold hex slot!");
  });
};

document.getElementById("puHammer").onclick = () => {
  const occupied = boardCells.some(c => c.stack.length > 0);
  if (!occupied) {
    showStatusToast("No stacks on board to smash!");
    return;
  }
  openFeatureAdGate("🔨", "Smash Hammer", "Watch a short rewarded ad, then tap any stack on the board to destroy it.", () => {
    hammerMode = true;
    document.getElementById("puHammer").classList.add("active-mode");
    showStatusToast("Tap any 3D stack on the board to smash it!");
  });
};

document.getElementById("puShuffle").onclick = () => {
  openFeatureAdGate("🔀", "Shuffle Tray", "Watch a short rewarded ad to replace your 3 bottom stacks with fresh colors.", () => {
    refillSpawnTray();
    sfx.playPlace();
    showStatusToast("New stacks shuffled!");
  });
};

document.getElementById("puClearColor").onclick = () => {
  const occupied = boardCells.filter(c => c.stack.length > 0);
  if (!occupied.length) return;
  openFeatureAdGate("✨", "Color Bomb", "Watch a short rewarded ad to clear an entire color from the 3D board!", () => {
    const theme = TILE_THEMES[state.activeTheme] || TILE_THEMES.candy;
    const targetColor = occupied[0].stack[occupied[0].stack.length - 1].colorIdx;
    const hexColor = theme.colors[targetColor % theme.colors.length];
    let removedTotal = 0;
    boardCells.forEach(cell => {
      const kept = [];
      cell.stack.forEach(item => {
        if (item.colorIdx === targetColor) {
          spawnBurstParticles(cell.x, 0.5, cell.z, hexColor);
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
    saveState();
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
        showStatusToast("Extra hex pad added to board!");
        return;
      }
    }
    showStatusToast("Maximum board pads already unlocked!");
  });
};

/* ---------------- Revive & Restart ---------------- */
document.getElementById("reviveAdBtn").onclick = () => {
  AdBridge.showRewarded("revive_smash_3", () => {
    const occupied = boardCells.filter(c => c.stack.length > 0).slice(0, 3);
    occupied.forEach(cell => {
      spawnBurstParticles(cell.x, 0.5, cell.z, 0x00f5d4);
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
    const shareText = `🏆 I reached Level ${state.currentLevel} (${getRankTitle(state.unlockedMaxLevel)}) in Hexa Stack Rush 3D! Can you beat my 3D sorting record?`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Hexa Stack Rush 3D", text: shareText });
        return;
      } catch (e) {}
    }
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(shareText);
      showStatusToast("Score copied & +50 Coins added!");
    }
  });
}

document.getElementById("shareTopBtn").onclick = triggerAdGatedShare;
document.getElementById("shareWinBtn").onclick = triggerAdGatedShare;

/* ---------------- 500 Levels Drawer ---------------- */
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
  const ranges = [[1, 100], [101, 200], [201, 300], [301, 400], [401, 500]];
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

/* ---------------- 6-Option Segmented Spin Wheel ---------------- */
document.getElementById("spinBtn").onclick = () => {
  document.getElementById("spinModal").classList.remove("hidden");
};

document.getElementById("closeSpinBtn").onclick = () => {
  if (!isWheelSpinning) {
    document.getElementById("spinModal").classList.add("hidden");
  }
};

document.getElementById("watchSpinAdBtn").onclick = () => {
  if (isWheelSpinning) return;
  const spinBtn = document.getElementById("watchSpinAdBtn");

  AdBridge.showRewarded("daily_spin_wheel", () => {
    isWheelSpinning = true;
    spinBtn.disabled = true;
    spinBtn.innerText = "🎡 Spinning Wheel...";
    document.getElementById("spinResultText").innerText = "Good luck! Spinning...";

    const wonIndex = Math.floor(Math.random() * SPIN_PRIZES.length);
    const sliceCenterAngle = wonIndex * 60 + 30;
    const targetRemainder = (360 - sliceCenterAngle) % 360;
    const currentMod = ((wheelRotation % 360) + 360) % 360;
    const deltaAngle = ((targetRemainder - currentMod + 360) % 360) + 1800;

    wheelRotation += deltaAngle;
    const disc = document.getElementById("spinWheelDisc");
    void disc.offsetWidth;
    disc.style.transform = `rotate(${wheelRotation}deg)`;

    let ticks = 0;
    const tickTimer = setInterval(() => {
      sfx.playWheelTick();
      ticks++;
      if (ticks >= 16) clearInterval(tickTimer);
    }, 180);

    setTimeout(() => {
      const prize = SPIN_PRIZES[wonIndex];
      prize.apply();
      saveState();
      sfx.playWin();
      document.getElementById("spinResultText").innerHTML = `🎉 <strong>You Won: ${prize.label}</strong>`;
      isWheelSpinning = false;
      spinBtn.disabled = false;
      spinBtn.innerText = "🎬 Watch Ad & Spin Again";
    }, 3250);
  });
};

/* ---------------- 9 Ad-Locked 3D Tile Skins ---------------- */
document.getElementById("skinBtn").onclick = () => {
  const list = document.getElementById("skinsList");
  list.innerHTML = "";
  Object.entries(TILE_THEMES).forEach(([key, theme]) => {
    const row = document.createElement("div");
    row.className = "skin-item";
    const owned = state.unlockedThemes.includes(key);
    const active = state.activeTheme === key;

    const leftCol = document.createElement("div");
    const swatches = theme.colors.slice(0, 5).map(c => {
      const hex = "#" + c.toString(16).padStart(6, "0");
      return `<span class="swatch-dot" style="background:${hex};"></span>`;
    }).join("");
    leftCol.innerHTML = `<strong>${theme.name}</strong><div class="swatch-row">${swatches}</div>`;

    const btn = document.createElement("button");
    btn.className = active ? "btn-primary" : owned ? "btn-secondary" : "btn-ad";
    btn.style.width = "auto";
    btn.style.padding = "7px 11px";
    btn.style.margin = "0";
    btn.style.fontSize = "12px";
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

    row.appendChild(leftCol);
    row.appendChild(btn);
    list.appendChild(row);
  });
  document.getElementById("skinsModal").classList.remove("hidden");
};

document.getElementById("closeSkinsBtn").onclick = () => {
  document.getElementById("skinsModal").classList.add("hidden");
};

/* ---------------- Mystery Chest Modal ---------------- */
function openChestModal() {
  document.getElementById("chestModalFill").style.width = `${state.chestCharge}%`;
  const btn = document.getElementById("openChestAdBtn");
  if (state.chestCharge >= 100) {
    document.getElementById("chestStatusDesc").innerHTML = "🎉 <strong>Chest is 100% Full!</strong> Watch a rewarded ad to claim +300 Coins!";
    btn.disabled = false;
    btn.innerText = "🎬 Watch Ad & Open Chest (+300 Coins)";
  } else {
    document.getElementById("chestStatusDesc").innerText = `Chest is ${state.chestCharge}% full. Clear more 10-tile stacks to reach 100%!`;
    btn.disabled = true;
    btn.innerText = `Keep Playing (${state.chestCharge}% / 100%)`;
  }
  document.getElementById("chestModal").classList.remove("hidden");
}

document.getElementById("chestBtn").onclick = openChestModal;
document.getElementById("chestProgressPill").onclick = openChestModal;
document.getElementById("closeChestBtn").onclick = () => {
  document.getElementById("chestModal").classList.add("hidden");
};

document.getElementById("openChestAdBtn").onclick = () => {
  if (state.chestCharge < 100) return;
  AdBridge.showRewarded("mystery_chest", () => {
    state.chestCharge = 0;
    state.coins += 300;
    saveState();
    sfx.playWin();
    document.getElementById("chestModal").classList.add("hidden");
    showStatusToast("🎁 Mystery Chest Opened: +300 Coins!");
  });
};

/* ---------------- Daily Quests & Streak Modal ---------------- */
function openMissionsModal() {
  const streakBox = document.getElementById("streakBox");
  const streakReward = state.streakDays * 50;
  streakBox.innerHTML = `
    <div><strong>🔥 Day ${state.streakDays} Login Streak</strong> • Rank: <strong>${getRankTitle(state.unlockedMaxLevel)}</strong></div>
    <div style="margin-top:6px;">
      ${state.streakClaimedToday
        ? "<span style='color:#10b981;font-weight:800;'>✅ Today's Streak Reward Claimed!</span>"
        : `<button id="claimStreakAdBtn" class="btn-ad" style="padding:7px;margin:0;font-size:12px;">🎬 Watch Ad: Claim +${streakReward} Streak Coins</button>`}
    </div>
  `;

  const quests = [
    { title: "Clear 40 Hex Tiles", prog: state.questTilesCleared, goal: 40, reward: 100 },
    { title: "Hit 2 Chain Combos", prog: state.questCombosHit, goal: 2, reward: 150 },
    { title: "Use 1 Ad Power-Up", prog: state.questPowerupsUsed, goal: 1, reward: 100 }
  ];

  const listEl = document.getElementById("missionsList");
  listEl.innerHTML = "";
  quests.forEach((q, idx) => {
    const done = q.prog >= q.goal;
    const claimed = state.questClaimed[idx];
    const row = document.createElement("div");
    row.className = "skin-item";
    row.innerHTML = `<div><strong>${q.title}</strong><br/><small>${Math.min(q.prog, q.goal)} / ${q.goal} • +${q.reward} Coins</small></div>`;

    const btn = document.createElement("button");
    btn.style.width = "auto";
    btn.style.padding = "6px 10px";
    btn.style.margin = "0";
    btn.style.fontSize = "11px";

    if (claimed) {
      btn.className = "btn-secondary";
      btn.disabled = true;
      btn.innerText = "Claimed";
    } else if (done) {
      btn.className = "btn-ad";
      btn.innerText = "🎬 Watch Ad";
      btn.onclick = () => {
        AdBridge.showRewardedInterstitial(`quest_${idx}`, () => {
          state.questClaimed[idx] = true;
          state.coins += q.reward;
          saveState();
          sfx.playWin();
          openMissionsModal();
        });
      };
    } else {
      btn.className = "btn-secondary";
      btn.disabled = true;
      btn.innerText = "In Progress";
    }

    row.appendChild(btn);
    listEl.appendChild(row);
  });

  document.getElementById("missionsModal").classList.remove("hidden");

  const claimStreakBtn = document.getElementById("claimStreakAdBtn");
  if (claimStreakBtn) {
    claimStreakBtn.onclick = () => {
      AdBridge.showRewardedInterstitial("daily_streak", () => {
        state.streakClaimedToday = true;
        state.coins += streakReward;
        saveState();
        sfx.playWin();
        openMissionsModal();
      });
    };
  }
}

document.getElementById("missionsBtn").onclick = openMissionsModal;
document.getElementById("streakBtn").onclick = openMissionsModal;
document.getElementById("rankPillBtn").onclick = openMissionsModal;
document.getElementById("closeMissionsBtn").onclick = () => {
  document.getElementById("missionsModal").classList.add("hidden");
};

/* ---------------- Sound & Info ---------------- */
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

  for (let i = activeJumpAnims.length - 1; i >= 0; i--) {
    const a = activeJumpAnims[i];
    a.t += 0.12;
    if (a.t >= 1) {
      a.mesh.position.set(a.tx, a.ty, a.tz);
      activeJumpAnims.splice(i, 1);
    } else {
      const cx = a.sx + (a.tx - a.sx) * a.t;
      const cz = a.sz + (a.tz - a.sz) * a.t;
      const cy = a.sy + (a.ty - a.sy) * a.t + Math.sin(a.t * Math.PI) * 0.75;
      a.mesh.position.set(cx, cy, cz);
    }
  }

  for (let i = activeParticles.length - 1; i >= 0; i--) {
    const p = activeParticles[i];
    p.mesh.position.x += p.vx;
    p.mesh.position.y += p.vy;
    p.mesh.position.z += p.vz;
    p.vy -= 0.006;
    p.mesh.rotation.x += 0.12;
    p.mesh.rotation.y += 0.12;
    p.life--;
    if (p.life <= 0) {
      scene.remove(p.mesh);
      activeParticles.splice(i, 1);
    }
  }

  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

/* ---------------- Boot ---------------- */
window.addEventListener("DOMContentLoaded", async () => {
  initThree();
  buildLevel(state.currentLevel);
  await verifyInternetConnection();
  AdBridge.initAllAds();
});
