import * as THREE from './vendor/three.js';

const zh = (navigator.language || '').toLowerCase().startsWith('zh');
const L = zh ? {
  title: '遗迹寻宝 · Sculta + Three.js',
  goalCollect: (got, total) => `收集青岚水晶（剩余 ${total - got} 颗）`,
  goalChest: '水晶集齐！穿过石拱开启宝箱',
  goalDone: '宝箱已开启！',
  hint: 'WASD / 方向键 或 按住屏幕移动',
  soundOn: '音效开',
  soundOff: '静音',
  reset: '重开',
  loading: '正在加载 Sculta 3D 模型…',
  winKicker: '遗迹寻宝完成',
  winTitle: '宝箱已开启！',
  winDesc: '场景中 7 种模型均附带 models/*.sculta 源稿，可随时在聊天中修改并更新。',
  gemsLabel: '收集水晶',
  timeLabel: '用时',
  again: '再玩一次',
} : {
  title: 'Tide Ruins · Sculta + Three.js',
  goalCollect: (got, total) => `Collect crystals (${total - got} left)`,
  goalChest: 'All crystals found! Open the chest',
  goalDone: 'Treasure claimed!',
  hint: 'WASD / Arrows or hold on screen to move',
  soundOn: 'Sound On',
  soundOff: 'Muted',
  reset: 'Reset',
  loading: 'Loading Sculta 3D models…',
  winKicker: 'Tide Ruins Cleared',
  winTitle: 'Chest Unlocked!',
  winDesc: 'All 7 models include editable models/*.sculta sources you can remix in chat.',
  gemsLabel: 'Crystals',
  timeLabel: 'Time',
  again: 'Play Again',
};

document.title = L.title;
const counterEl = document.getElementById('counter');
const goalEl = document.getElementById('goal');
const hintEl = document.getElementById('hint');
const muteBtn = document.getElementById('mute');
const resetBtn = document.getElementById('reset');
const overlayEl = document.getElementById('overlay');
const loadingEl = document.getElementById('loading');
const againBtn = document.getElementById('again');

hintEl.textContent = L.hint;
muteBtn.textContent = L.soundOn;
resetBtn.textContent = L.reset;
loadingEl.textContent = L.loading;
document.getElementById('winKicker').textContent = L.winKicker;
document.getElementById('winTitle').textContent = L.winTitle;
document.getElementById('winDesc').textContent = L.winDesc;
document.getElementById('winGemsLabel').textContent = L.gemsLabel;
document.getElementById('winTimeLabel').textContent = L.timeLabel;
againBtn.textContent = L.again;

// --- Procedural Web Audio (no external files) ---
let audioCtx = null;
let muted = false;

function ensureAudio() {
  if (muted) return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, duration = 0.16, type = 'triangle', gainPeak = 0.12, delay = 0) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playPickup(index) {
  const scale = [523.25, 587.33, 659.25, 783.99, 1046.5];
  const base = scale[Math.min(index, scale.length - 1)];
  playTone(base, 0.18, 'triangle', 0.12, 0);
  playTone(base * 1.5, 0.24, 'sine', 0.08, 0.06);
}

function playUnlock() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone(f, 0.28, 'triangle', 0.1, i * 0.07));
}

function playVictory() {
  [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => playTone(f, 0.42, 'sine', 0.12, i * 0.08));
}

// --- Three.js Renderer & Scene ---
const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xcdeae3);
scene.fog = new THREE.Fog(0xcdeae3, 22, 54);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 120);
camera.position.set(0, 9.8, 13.5);

// Soft studio/sunlight environment
const pmrem = new THREE.PMREMGenerator(renderer);
const roomEnv = new THREE.RoomEnvironment();
scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
scene.environmentIntensity = 0.52;
roomEnv.dispose();
pmrem.dispose();

scene.add(new THREE.HemisphereLight(0xfff4e0, 0x4b938a, 0.88));
scene.add(new THREE.AmbientLight(0xd2eee7, 0.22));

const sun = new THREE.DirectionalLight(0xffeed0, 1.55);
sun.position.set(-9, 16, 11);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 2;
sun.shadow.camera.far = 42;
sun.shadow.camera.left = -16;
sun.shadow.camera.right = 16;
sun.shadow.camera.top = 16;
sun.shadow.camera.bottom = -16;
sun.shadow.bias = -0.0005;
scene.add(sun);

const rimLight = new THREE.DirectionalLight(0x9be7dc, 0.8);
rimLight.position.set(10, 7, -10);
scene.add(rimLight);

// --- Procedural Textures ---
function makeCourtyardTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#c8b38c';
  g.fillRect(0, 0, 512, 512);

  // Subtle tile grid & weathered stone variation
  const tile = 64;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const shade = ((x * 7 + y * 13) % 5 - 2) * 4;
      g.fillStyle = `rgb(${205 + shade}, ${186 + shade}, ${148 + shade})`;
      g.fillRect(x * tile + 2, y * tile + 2, tile - 4, tile - 4);
    }
  }
  g.strokeStyle = 'rgba(72, 86, 70, 0.28)';
  g.lineWidth = 2;
  for (let i = 0; i <= 8; i++) {
    g.beginPath();
    g.moveTo(i * tile, 0);
    g.lineTo(i * tile, 512);
    g.stroke();
    g.beginPath();
    g.moveTo(0, i * tile);
    g.lineTo(512, i * tile);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = 1000; // RepeatWrapping
  tex.repeat.set(5, 5);
  return tex;
}

function makeGlowTexture(inner, mid, outer) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.5, mid);
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

const tealGlowTex = makeGlowTexture('rgba(36, 232, 204, 0.8)', 'rgba(18, 184, 166, 0.28)', 'rgba(18, 184, 166, 0)');
const warmGlowTex = makeGlowTexture('rgba(255, 208, 96, 0.62)', 'rgba(255, 168, 52, 0.2)', 'rgba(255, 168, 52, 0)');
const goldGlowTex = makeGlowTexture('rgba(255, 218, 102, 0.88)', 'rgba(32, 214, 186, 0.34)', 'rgba(32, 214, 186, 0)');

// --- Environment Island & Water ---
const water = new THREE.Mesh(
  new THREE.PlaneGeometry(140, 140),
  new THREE.MeshStandardMaterial({ color: 0x3da7a2, roughness: 0.28, metalness: 0.08 }),
);
water.rotation.x = -Math.PI / 2;
water.position.y = -0.58;
scene.add(water);

const islandBase = new THREE.Mesh(
  new THREE.BoxGeometry(22.4, 1.1, 22.4),
  new THREE.MeshStandardMaterial({ color: 0x6f7f73, roughness: 0.85 }),
);
islandBase.position.y = -0.56;
islandBase.receiveShadow = true;
scene.add(islandBase);

const courtyard = new THREE.Mesh(
  new THREE.PlaneGeometry(21.4, 21.4),
  new THREE.MeshStandardMaterial({ map: makeCourtyardTexture(), roughness: 0.86, metalness: 0.02 }),
);
courtyard.rotation.x = -Math.PI / 2;
courtyard.receiveShadow = true;
scene.add(courtyard);

// Central jade-stone inlaid path leading to the arch and chest
const walkwayMat = new THREE.MeshStandardMaterial({ color: 0x89a89d, roughness: 0.72 });
const walkway = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.03, 14.4), walkwayMat);
walkway.position.set(0, 0.015, -0.5);
walkway.receiveShadow = true;
scene.add(walkway);

// Raised shrine dais beneath the chest
const daisLower = new THREE.Mesh(
  new THREE.CylinderGeometry(2.55, 2.85, 0.16, 8),
  new THREE.MeshStandardMaterial({ color: 0x456e67, roughness: 0.78 }),
);
daisLower.position.set(0, 0.08, -7.8);
daisLower.receiveShadow = true;
scene.add(daisLower);

const daisTop = new THREE.Mesh(
  new THREE.CylinderGeometry(1.95, 2.1, 0.12, 8),
  new THREE.MeshStandardMaterial({ color: 0xcab891, roughness: 0.72 }),
);
daisTop.position.set(0, 0.22, -7.8);
daisTop.receiveShadow = true;
scene.add(daisTop);

const chestAura = new THREE.Mesh(
  new THREE.CircleGeometry(2.3, 32),
  new THREE.MeshBasicMaterial({ map: goldGlowTex, transparent: true, opacity: 0.22, depthWrite: false }),
);
chestAura.rotation.x = -Math.PI / 2;
chestAura.position.set(0, 0.295, -7.8);
scene.add(chestAura);

// Pointer tap/hold marker on ground
const moveRing = new THREE.Mesh(
  new THREE.CircleGeometry(0.52, 24),
  new THREE.MeshBasicMaterial({ map: tealGlowTex, transparent: true, opacity: 0, depthWrite: false }),
);
moveRing.rotation.x = -Math.PI / 2;
moveRing.position.y = 0.04;
scene.add(moveRing);

// Ambient floating lagoon motes
const moteCount = 65;
const motePositions = new Float32Array(moteCount * 3);
for (let i = 0; i < moteCount; i++) {
  motePositions[i * 3] = (Math.random() - 0.5) * 20;
  motePositions[i * 3 + 1] = 0.6 + Math.random() * 4.5;
  motePositions[i * 3 + 2] = (Math.random() - 0.5) * 20;
}
const moteGeo = new THREE.BufferGeometry();
moteGeo.setAttribute('position', new THREE.Float32BufferAttribute(motePositions, 3));
const motes = new THREE.Points(
  moteGeo,
  new THREE.PointsMaterial({ color: 0x7ff5e3, size: 0.14, transparent: true, opacity: 0.62, depthWrite: false }),
);
scene.add(motes);

// --- Collision & World Entities ---
const ARENA_HALF = 9.75;
const PLAYER_RADIUS = 0.48;
const CHEST_POS = new THREE.Vector3(0, 0.28, -7.8);
const SPAWN_POS = new THREE.Vector3(0, 0, 5.6);

const circles = []; // { x, z, r }
const boxes = [];   // { minX, maxX, minZ, maxZ }
const crystals = []; // { root, ring, pos, collected, baseY }
const sparks = [];   // { mesh, vel, life, maxLife }

const CRYSTAL_SPOTS = [
  [0, 1.5],
  [-6.8, 4.2],
  [6.8, 4.2],
  [-6.8, -4.4],
  [6.8, -4.4],
];

const WALL_LAYOUT = [
  // North shrine flanks
  { x: -6.8, z: -8.9, ry: 0 },
  { x: -4.8, z: -8.9, ry: 0 },
  { x: 4.8, z: -8.9, ry: 0 },
  { x: 6.8, z: -8.9, ry: 0 },
  // West & East courtyard walls
  { x: -8.9, z: -5.4, ry: Math.PI / 2 },
  { x: -8.9, z: 0.2, ry: Math.PI / 2 },
  { x: -8.9, z: 5.4, ry: Math.PI / 2 },
  { x: 8.9, z: -5.4, ry: Math.PI / 2 },
  { x: 8.9, z: 0.2, ry: Math.PI / 2 },
  { x: 8.9, z: 5.4, ry: Math.PI / 2 },
  // Inner low ruins dividers creating alcove lanes
  { x: -4.2, z: 0.2, ry: 0 },
  { x: 4.2, z: 0.2, ry: 0 },
];

const LAMP_SPOTS = [
  [-3.2, -7.3],
  [3.2, -7.3],
  [-5.6, 2.2],
  [5.6, 2.2],
];

const BARREL_SPOTS = [
  [-7.8, -7.4, 0.3],
  [-7.1, -6.7, 1.1],
  [7.7, -7.2, 0.7],
  [-7.7, 6.8, 0.4],
  [7.5, 6.6, 1.4],
  [6.7, 7.2, 2.2],
];

function enableShadows(root) {
  root.traverse(n => {
    if (n.isMesh) {
      n.castShadow = true;
      n.receiveShadow = true;
    }
  });
}

function addBoxCollider(cx, cz, halfW, halfD) {
  boxes.push({ minX: cx - halfW, maxX: cx + halfW, minZ: cz - halfD, maxZ: cz + halfD });
}

const sparkGeo = new THREE.OctahedronGeometry(0.11, 0);

function spawnSparks(origin, count, colors) {
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: colors[i % colors.length],
      emissive: colors[i % colors.length],
      emissiveIntensity: 0.65,
      roughness: 0.25,
    });
    const mesh = new THREE.Mesh(sparkGeo, mat);
    mesh.position.copy(origin);
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = 1.6 + Math.random() * 2.6;
    const vel = new THREE.Vector3(Math.cos(angle) * speed, 2.6 + Math.random() * 2.6, Math.sin(angle) * speed);
    scene.add(mesh);
    sparks.push({ mesh, vel, life: 0, maxLife: 0.75 + Math.random() * 0.45 });
  }
}

// --- Load All 7 Sculta GLB Models ---
const loader = new THREE.GLTFLoader();
const modelNames = ['robot', 'chest', 'crystal', 'arch', 'lamp', 'barrel', 'wall'];
const assets = {};

let playerRoot = new THREE.Group();
let playerModel = null;
let bootL = null;
let bootR = null;
let lidHinge = null;
let chestModel = null;

function setupChestHinge(chest) {
  const lid = chest.getObjectByName('Lid');
  if (!lid || !lid.parent) return null;
  chest.updateMatrixWorld(true);
  const lidBox = new THREE.Box3().setFromObject(lid);
  const localMin = lid.parent.worldToLocal(lidBox.min.clone());
  const hingeY = Number.isFinite(localMin.y) ? localMin.y + 0.02 : 0.63;
  const hingeZ = Number.isFinite(localMin.z) ? localMin.z + 0.02 : -0.39;
  const hinge = new THREE.Group();
  hinge.name = 'LidHinge';
  hinge.position.set(0, hingeY, hingeZ);
  lid.parent.add(hinge);
  lid.position.sub(hinge.position);
  hinge.add(lid);
  return hinge;
}

const game = {
  ready: false,
  phase: 'loading', // 'loading' | 'playing' | 'won'
  score: 0,
  total: CRYSTAL_SPOTS.length,
  chestUnlocked: false,
  chestOpen: false,
  lidAngle: 0,
  elapsed: 0,
  stride: 0,
  moving: false,
  movedOnce: false,
  facing: Math.PI, // face north (-Z) toward the first crystal & arch
  vel: new THREE.Vector3(),
};

async function buildWorld() {
  await Promise.all(modelNames.map(async name => {
    const gltf = await loader.loadAsync(`./models/${name}.glb`);
    enableShadows(gltf.scene);
    assets[name] = gltf.scene;
  }));

  // 1. Robot player
  playerModel = assets.robot.clone(true);
  bootL = playerModel.getObjectByName('BootL');
  bootR = playerModel.getObjectByName('BootR');
  playerRoot.add(playerModel);
  playerRoot.position.copy(SPAWN_POS);
  playerRoot.rotation.y = game.facing;
  scene.add(playerRoot);

  // 2. Treasure chest on shrine dais
  chestModel = assets.chest.clone(true);
  chestModel.position.copy(CHEST_POS);
  scene.add(chestModel);
  lidHinge = setupChestHinge(chestModel);
  addBoxCollider(CHEST_POS.x, CHEST_POS.z, 0.72, 0.56);

  // 3. Stone arch gateway (walkable opening between pillars)
  const arch = assets.arch.clone(true);
  arch.position.set(0, 0, -4.6);
  scene.add(arch);
  addBoxCollider(-1.55, -4.6, 0.54, 0.54);
  addBoxCollider(1.55, -4.6, 0.54, 0.54);

  // 4. Modular mossy walls
  for (const w of WALL_LAYOUT) {
    const wall = assets.wall.clone(true);
    wall.position.set(w.x, 0, w.z);
    wall.rotation.y = w.ry;
    scene.add(wall);
    const rotated = Math.abs(Math.sin(w.ry)) > 0.5;
    addBoxCollider(w.x, w.z, rotated ? 0.34 : 1.05, rotated ? 1.05 : 0.34);
  }

  // 5. Harbor lamps with warm ground glow discs
  for (const [lx, lz] of LAMP_SPOTS) {
    const lamp = assets.lamp.clone(true);
    lamp.position.set(lx, 0, lz);
    scene.add(lamp);
    circles.push({ x: lx, z: lz, r: 0.38 });

    const halo = new THREE.Mesh(
      new THREE.CircleGeometry(1.75, 24),
      new THREE.MeshBasicMaterial({ map: warmGlowTex, transparent: true, opacity: 0.72, depthWrite: false }),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.set(lx, 0.03, lz);
    scene.add(halo);
  }

  // 6. Oak barrels
  for (const [bx, bz, ry] of BARREL_SPOTS) {
    const barrel = assets.barrel.clone(true);
    barrel.position.set(bx, 0, bz);
    barrel.rotation.y = ry;
    scene.add(barrel);
    circles.push({ x: bx, z: bz, r: 0.48 });
  }

  // 7. Collectible lagoon crystals
  for (const [cx, cz] of CRYSTAL_SPOTS) {
    const root = assets.crystal.clone(true);
    root.position.set(cx, 0.38, cz);
    scene.add(root);

    const ring = new THREE.Mesh(
      new THREE.CircleGeometry(0.76, 24),
      new THREE.MeshBasicMaterial({ map: tealGlowTex, transparent: true, opacity: 0.78, depthWrite: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(cx, 0.035, cz);
    scene.add(ring);

    crystals.push({ root, ring, pos: new THREE.Vector3(cx, 0, cz), collected: false, phase: Math.random() * Math.PI * 2 });
  }

  game.ready = true;
  game.phase = 'playing';
  updateHud();
  loadingEl.classList.add('done');
}

function updateHud() {
  counterEl.textContent = `${game.score} / ${game.total}`;
  goalEl.classList.toggle('ready', game.chestUnlocked && !game.chestOpen);
  if (game.chestOpen) {
    goalEl.textContent = L.goalDone;
  } else if (game.chestUnlocked) {
    goalEl.textContent = L.goalChest;
  } else {
    goalEl.textContent = L.goalCollect(game.score, game.total);
  }
}

function resetGame() {
  game.phase = 'playing';
  game.score = 0;
  game.chestUnlocked = false;
  game.chestOpen = false;
  game.lidAngle = 0;
  game.elapsed = 0;
  game.stride = 0;
  game.moving = false;
  game.facing = Math.PI;
  game.vel.set(0, 0, 0);

  playerRoot.position.copy(SPAWN_POS);
  playerRoot.rotation.y = game.facing;
  if (playerModel) {
    playerModel.position.y = 0;
    playerModel.rotation.set(0, 0, 0);
  }
  if (bootL) bootL.rotation.x = 0;
  if (bootR) bootR.rotation.x = 0;
  if (lidHinge) lidHinge.rotation.x = 0;

  for (const c of crystals) {
    c.collected = false;
    c.root.visible = true;
    c.ring.visible = true;
  }
  overlayEl.classList.remove('show');
  overlayEl.setAttribute('aria-hidden', 'true');
  updateHud();
}

// --- Input: Keyboard + Hold Pointer/Touch ---
const keys = new Set();
const pointer = { active: false, nx: 0, ny: 0, target: new THREE.Vector3() };
const rayOrigin = new THREE.Vector3();
const rayDir = new THREE.Vector3();

function updatePointerTarget(clientX, clientY) {
  pointer.nx = (clientX / window.innerWidth) * 2 - 1;
  pointer.ny = -(clientY / window.innerHeight) * 2 + 1;
  rayOrigin.copy(camera.position);
  rayDir.set(pointer.nx, pointer.ny, 0.5).unproject(camera).sub(rayOrigin).normalize();
  if (Math.abs(rayDir.y) > 0.001) {
    const t = -rayOrigin.y / rayDir.y;
    if (t > 0 && t < 80) {
      pointer.target.copy(rayOrigin).addScaledVector(rayDir, t);
      moveRing.position.x = pointer.target.x;
      moveRing.position.z = pointer.target.z;
    }
  }
}

window.addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  keys.add(e.code);
  ensureAudio();
  if (e.code === 'KeyR' && game.ready) resetGame();
  if ((e.code === 'Enter' || e.code === 'Space') && game.phase === 'won') resetGame();
});
window.addEventListener('keyup', e => { keys.delete(e.code); });
window.addEventListener('blur', () => { keys.clear(); pointer.active = false; });

canvas.addEventListener('pointerdown', e => {
  if (game.phase !== 'playing') return;
  ensureAudio();
  pointer.active = true;
  canvas.setPointerCapture(e.pointerId);
  updatePointerTarget(e.clientX, e.clientY);
});
canvas.addEventListener('pointermove', e => {
  if (pointer.active) updatePointerTarget(e.clientX, e.clientY);
});
const endPointer = () => { pointer.active = false; };
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);

muteBtn.addEventListener('click', () => {
  muted = !muted;
  muteBtn.textContent = muted ? L.soundOff : L.soundOn;
});
resetBtn.addEventListener('click', () => { if (game.ready) resetGame(); });
againBtn.addEventListener('click', () => { if (game.ready) resetGame(); });

// --- Physics & Collisions ---
function resolveCollisions(pos) {
  pos.x = THREE.MathUtils.clamp(pos.x, -ARENA_HALF, ARENA_HALF);
  pos.z = THREE.MathUtils.clamp(pos.z, -ARENA_HALF, ARENA_HALF);

  for (const b of boxes) {
    const cx = THREE.MathUtils.clamp(pos.x, b.minX, b.maxX);
    const cz = THREE.MathUtils.clamp(pos.z, b.minZ, b.maxZ);
    const dx = pos.x - cx;
    const dz = pos.z - cz;
    const distSq = dx * dx + dz * dz;
    if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = PLAYER_RADIUS - dist;
        pos.x += (dx / dist) * push;
        pos.z += (dz / dist) * push;
      } else {
        pos.z = b.maxZ + PLAYER_RADIUS;
      }
    }
  }

  for (const c of circles) {
    const dx = pos.x - c.x;
    const dz = pos.z - c.z;
    const minD = PLAYER_RADIUS + c.r;
    const distSq = dx * dx + dz * dz;
    if (distSq < minD * minD && distSq > 1e-6) {
      const dist = Math.sqrt(distSq);
      const push = minD - dist;
      pos.x += (dx / dist) * push;
      pos.z += (dz / dist) * push;
    }
  }
}

function shortestAngleDiff(from, to) {
  let d = (to - from + Math.PI) % (Math.PI * 2) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// --- Main Loop ---
const desiredDir = new THREE.Vector3();
const camTarget = new THREE.Vector3();
const camLook = new THREE.Vector3(0, 0.8, 2);
let lastTime = performance.now();

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  const sec = now * 0.001;

  // Animate ambient water shimmer & motes
  motes.rotation.y = sec * 0.04;
  motes.position.y = Math.sin(sec * 0.7) * 0.16;

  if (game.ready) {
    if (game.phase === 'playing') {
      game.elapsed += dt;

      // Read keyboard movement
      let ix = 0;
      let iz = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) iz -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) iz += 1;

      desiredDir.set(ix, 0, iz);
      if (desiredDir.lengthSq() > 0) {
        desiredDir.normalize();
      } else if (pointer.active) {
        desiredDir.set(pointer.target.x - playerRoot.position.x, 0, pointer.target.z - playerRoot.position.z);
        if (desiredDir.length() > 0.32) {
          desiredDir.normalize();
        } else {
          desiredDir.set(0, 0, 0);
        }
      }

      const maxSpeed = 6.2;
      const targetVx = desiredDir.x * maxSpeed;
      const targetVz = desiredDir.z * maxSpeed;
      const blend = 1 - Math.exp(-13 * dt);
      game.vel.x = THREE.MathUtils.lerp(game.vel.x, targetVx, blend);
      game.vel.z = THREE.MathUtils.lerp(game.vel.z, targetVz, blend);

      playerRoot.position.x += game.vel.x * dt;
      playerRoot.position.z += game.vel.z * dt;
      resolveCollisions(playerRoot.position);

      const speed = Math.hypot(game.vel.x, game.vel.z);
      game.moving = speed > 0.25;
      if (game.moving && !game.movedOnce) {
        game.movedOnce = true;
        hintEl.classList.add('fade');
      }

      if (speed > 0.15) {
        const targetYaw = Math.atan2(game.vel.x, game.vel.z);
        game.facing += shortestAngleDiff(game.facing, targetYaw) * Math.min(1, dt * 12);
        playerRoot.rotation.y = game.facing;
      }

      // Procedural walk animation using BootL / BootR
      if (game.moving) {
        game.stride += dt * (7.5 + speed * 1.1);
        const swing = Math.sin(game.stride) * 0.56;
        if (bootL) bootL.rotation.x = swing;
        if (bootR) bootR.rotation.x = -swing;
        if (playerModel) {
          playerModel.position.y = Math.abs(Math.sin(game.stride)) * 0.085;
          playerModel.rotation.z = Math.sin(game.stride) * 0.05;
          playerModel.rotation.x = THREE.MathUtils.lerp(playerModel.rotation.x, 0.07, dt * 8);
        }
      } else {
        const settle = 1 - Math.exp(-10 * dt);
        if (bootL) bootL.rotation.x = THREE.MathUtils.lerp(bootL.rotation.x, 0, settle);
        if (bootR) bootR.rotation.x = THREE.MathUtils.lerp(bootR.rotation.x, 0, settle);
        if (playerModel) {
          playerModel.position.y = THREE.MathUtils.lerp(playerModel.position.y, Math.sin(sec * 2.4) * 0.02, settle);
          playerModel.rotation.z = THREE.MathUtils.lerp(playerModel.rotation.z, 0, settle);
          playerModel.rotation.x = THREE.MathUtils.lerp(playerModel.rotation.x, 0, settle);
        }
      }

      // Check crystal pickups
      for (const c of crystals) {
        if (c.collected) continue;
        c.root.rotation.y = sec * 1.5 + c.phase;
        c.root.position.y = 0.34 + Math.sin(sec * 2.8 + c.phase) * 0.14;
        const pulse = 0.9 + Math.sin(sec * 3.4 + c.phase) * 0.12;
        c.ring.scale.setScalar(pulse);

        const dist = Math.hypot(playerRoot.position.x - c.pos.x, playerRoot.position.z - c.pos.z);
        if (dist < 1.15) {
          c.collected = true;
          c.root.visible = false;
          c.ring.visible = false;
          game.score += 1;
          spawnSparks(new THREE.Vector3(c.pos.x, 0.75, c.pos.z), 12, [0x24e6cb, 0xffc64b, 0xffffff]);
          if (game.score >= game.total) {
            game.chestUnlocked = true;
            playUnlock();
          } else {
            playPickup(game.score - 1);
          }
          updateHud();
        }
      }

      // Check chest unlock interaction
      if (game.chestUnlocked && !game.chestOpen) {
        const chestDist = Math.hypot(playerRoot.position.x - CHEST_POS.x, playerRoot.position.z - CHEST_POS.z);
        if (chestDist < 2.15) {
          game.chestOpen = true;
          game.phase = 'won';
          pointer.active = false;
          playVictory();
          spawnSparks(new THREE.Vector3(CHEST_POS.x, 1.05, CHEST_POS.z), 28, [0xffd15c, 0x24e6cb, 0xff7b2e, 0xffffff]);
          updateHud();
          document.getElementById('winGems').textContent = `${game.score} / ${game.total}`;
          document.getElementById('winTime').textContent = `${game.elapsed.toFixed(1)}s`;
          setTimeout(() => {
            if (game.phase === 'won') {
              overlayEl.classList.add('show');
              overlayEl.setAttribute('aria-hidden', 'false');
            }
          }, 900);
        }
      }
    } else if (game.phase === 'won') {
      // Gentle idle celebrate bounce
      if (playerModel) {
        playerModel.position.y = Math.abs(Math.sin(sec * 5.2)) * 0.14;
        playerModel.rotation.z = 0;
        playerModel.rotation.x = 0;
      }
    }

    // Chest aura & lid hinge opening animation
    const targetAuraOpacity = game.chestOpen ? 0.92 : (game.chestUnlocked ? 0.65 + Math.sin(sec * 4.2) * 0.25 : 0.18);
    chestAura.material.opacity = THREE.MathUtils.lerp(chestAura.material.opacity, targetAuraOpacity, dt * 6);
    if (game.chestUnlocked) {
      const s = 1 + Math.sin(sec * 3.5) * 0.08;
      chestAura.scale.setScalar(s);
    } else {
      chestAura.scale.setScalar(1);
    }

    if (lidHinge) {
      const targetAngle = game.chestOpen ? -1.18 : 0;
      game.lidAngle = THREE.MathUtils.lerp(game.lidAngle, targetAngle, 1 - Math.exp(-7.5 * dt));
      lidHinge.rotation.x = game.lidAngle;
    }

    // Pointer indicator ring fade
    const ringTarget = pointer.active && game.phase === 'playing' ? 0.65 : 0;
    moveRing.material.opacity = THREE.MathUtils.lerp(moveRing.material.opacity, ringTarget, dt * 12);
    moveRing.scale.setScalar(0.95 + Math.sin(sec * 6) * 0.08);

    // Camera follow
    if (game.phase === 'won') {
      camTarget.set(CHEST_POS.x + 2.1, 2.65, CHEST_POS.z + 2.65);
      camLook.lerp(new THREE.Vector3(CHEST_POS.x, 0.85, CHEST_POS.z), 1 - Math.exp(-5.5 * dt));
    } else {
      camTarget.set(playerRoot.position.x * 0.85, 8.8, playerRoot.position.z + 9.2);
      camLook.lerp(new THREE.Vector3(playerRoot.position.x * 0.92, 0.75, playerRoot.position.z - 0.9), 1 - Math.exp(-7 * dt));
    }
    camera.position.lerp(camTarget, 1 - Math.exp(-5.5 * dt));
    camera.lookAt(camLook);
  }

  // Update celebration sparks
  for (let i = sparks.length - 1; i >= 0; i--) {
    const p = sparks[i];
    p.life += dt;
    if (p.life >= p.maxLife) {
      scene.remove(p.mesh);
      p.mesh.material.dispose();
      sparks.splice(i, 1);
      continue;
    }
    p.vel.y -= 7.2 * dt;
    p.mesh.position.addScaledVector(p.vel, dt);
    p.mesh.rotation.x += 5 * dt;
    p.mesh.rotation.y += 4 * dt;
    const s = 1 - p.life / p.maxLife;
    p.mesh.scale.setScalar(Math.max(0.01, s));
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight, false);
});

// OhMyGame automated playtest hook
window.__OHMYGAME_PLAYTEST__ = {
  snapshot() {
    let nearest = null;
    for (const c of crystals) {
      if (c.collected) continue;
      const dist = Math.hypot(playerRoot.position.x - c.pos.x, playerRoot.position.z - c.pos.z);
      if (!nearest || dist < nearest.dist) {
        nearest = { x: +c.pos.x.toFixed(2), z: +c.pos.z.toFixed(2), dist: +dist.toFixed(2) };
      }
    }
    const chestDist = Math.hypot(playerRoot.position.x - CHEST_POS.x, playerRoot.position.z - CHEST_POS.z);
    return {
      ready: game.ready,
      phase: game.phase,
      score: game.score,
      total: game.total,
      chestUnlocked: game.chestUnlocked,
      chestOpen: game.chestOpen,
      lidAngle: +game.lidAngle.toFixed(2),
      time: +game.elapsed.toFixed(2),
      player: {
        x: +playerRoot.position.x.toFixed(2),
        z: +playerRoot.position.z.toFixed(2),
        moving: game.moving,
      },
      nearestCrystal: nearest,
      chest: { x: CHEST_POS.x, z: CHEST_POS.z, dist: +chestDist.toFixed(2) },
      modelsLoaded: Object.keys(assets).length,
    };
  },
};

buildWorld().catch(err => {
  loadingEl.textContent = `Load error: ${err?.message || err}`;
});
requestAnimationFrame(tick);
