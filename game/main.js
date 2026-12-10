// main.js — Starlight Salvage: the game loop, input, scanning and collecting.
// Fly the skiff, scan sites to learn what they hide, collect before the
// charter clock runs out. Reach 1000 cr to complete the charter.

import { createWorld, allSites, orbitPosition, SITE_KINDS } from './world.js';
import { createShip, updateShip, drawShip } from './ship.js';
import { drawWorld } from './render.js';
import { createHud, updateHud, logEntry, showToast, showScanCard, hideScanCard, showTitle, showGame, showEnd } from './hud.js';
import { ensureAudio, setThrustHum, playScan, playDiscovery, playCollect, playHazard, playWin, playLose } from './audio.js';
import { applyShot } from './shots.js';

const TARGET_CREDITS = 1000;
const CHARTER_SECONDS = 360;
const SCAN_RANGE = 150;
const SCAN_COST = 2;
const FUEL_BURN_PER_SECOND = 6;

const canvas = document.getElementById('view');
const ctx = canvas.getContext('2d');

const world = createWorld(90210);
const hud = createHud();
const ship = createShip(world.home.x, world.home.y);

const state = {
  mode: 'title', // title | playing | won | lost
  fuel: 100,
  credits: 0,
  relics: 0,
  timeLeft: CHARTER_SECONDS,
  missionTime: 0,
  nearSite: null,
  canCollect: false,
  scanning: false,
  scannedCount: 0,
  collectedCount: 0,
};

const scan = { active: false, progress: 0, x: 0, y: 0, demoLoop: false };
const input = { up: false, down: false, left: false, right: false };
const cam = { x: ship.x, y: ship.y };

// ---- input: keyboard and mouse ----

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') { e.preventDefault(); tryScan(); return; }
  if (e.code === 'KeyE') { tryCollect(); return; }
  const dir = KEYMAP[e.code];
  if (dir) { input[dir] = true; e.preventDefault(); }
});
window.addEventListener('keyup', (e) => {
  const dir = KEYMAP[e.code];
  if (dir) input[dir] = false;
});

function screenToWorld(cx, cy) {
  const r = canvas.getBoundingClientRect();
  return {
    x: cam.x + (cx - r.left) * (canvas.width / r.width) - canvas.width / 2,
    y: cam.y + (cy - r.top) * (canvas.height / r.height) - canvas.height / 2,
  };
}

canvas.addEventListener('click', (e) => {
  if (state.mode !== 'playing') return;
  ensureAudio();
  const w = screenToWorld(e.clientX, e.clientY);
  // Clicking a planet or wreck sets a course straight to it.
  const site = nearestSite(w.x, w.y, 60);
  if (site) {
    const pos = sitePosition(site);
    ship.waypoint = { x: pos.x, y: pos.y };
    showToast(hud, `Course set: ${site.name}`);
  } else {
    ship.waypoint = w;
  }
});

hud.scanBtn.addEventListener('click', () => { ensureAudio(); tryScan(); });
hud.collectBtn.addEventListener('click', () => { ensureAudio(); tryCollect(); });
document.getElementById('launchBtn').addEventListener('click', () => {
  ensureAudio();
  startGame();
});
document.getElementById('againBtn').addEventListener('click', () => {
  ensureAudio();
  resetGame();
  startGame();
});

// ---- sites ----

function sitePosition(site) {
  return site.orbit !== undefined ? orbitPosition(site, state.missionTime) : { x: site.x, y: site.y };
}

function nearestSite(x, y, range) {
  let best = null;
  let bestD = range;
  for (const s of allSites(world)) {
    if (s.collected) continue;
    const p = sitePosition(s);
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { best = s; bestD = d; }
  }
  return best;
}

function updateProximity() {
  state.nearSite = nearestSite(ship.x, ship.y, SCAN_RANGE);
  state.canCollect = !!(state.nearSite && state.nearSite.scanned && !state.nearSite.collected && !state.scanning);
}

// ---- scan and collect: the heart of the game ----

function tryScan() {
  if (state.mode !== 'playing' || state.scanning) return;
  const site = state.nearSite;
  if (!site) { showToast(hud, 'Nothing in scan range — fly closer to a planet or wreck.'); return; }
  if (site.scanned) { showToast(hud, `${site.name} is already scanned.`); return; }
  if (state.fuel < SCAN_COST) { showToast(hud, 'Not enough fuel to run the scanner.'); return; }
  state.fuel -= SCAN_COST;
  state.scanning = true;
  const pos = sitePosition(site);
  scan.active = true;
  scan.progress = 0;
  scan.x = pos.x;
  scan.y = pos.y;
  playScan();
  setTimeout(() => {
    site.scanned = true;
    state.scannedCount++;
    state.scanning = false;
    const kind = SITE_KINDS[site.kind];
    showScanCard(hud, site, kind);
    const found = [];
    if (site.value > 0) found.push(`<b>${site.value} cr</b>`);
    if (site.fuel > 0) found.push(`<b class="good">+${site.fuel} fuel</b>`);
    if (site.fuel < 0) found.push(`<span class="bad">costs ${-site.fuel} fuel</span>`);
    logEntry(hud, `Scanned <b>${site.name}</b> — ${kind.label}: ${found.join(', ') || 'empty'}.`);
    if (site.kind === 'hazard') playHazard(); else playDiscovery();
    if (site.kind === 'relic') showToast(hud, 'A relic! The charter pays a premium for these.');
  }, 1100);
}

function tryCollect() {
  if (state.mode !== 'playing' || !state.canCollect) return;
  const site = state.nearSite;
  site.collected = true;
  state.collectedCount++;
  state.credits += site.value;
  state.fuel = Math.max(0, Math.min(100, state.fuel + site.fuel));
  if (site.kind === 'relic') state.relics++;
  hideScanCard(hud);
  playCollect();
  const bits = [];
  if (site.value > 0) bits.push(`<b class="good">+${site.value} cr</b>`);
  if (site.fuel > 0) bits.push(`<b class="good">+${site.fuel} fuel</b>`);
  if (site.fuel < 0) bits.push(`<span class="bad">${site.fuel} fuel</span>`);
  logEntry(hud, `Collected <b>${site.name}</b> — ${bits.join(', ') || 'nothing left'}.`);
  showToast(hud, site.kind === 'relic'
    ? `Relic secured! ${state.relics} of 2.`
    : `Salvaged ${site.name}: ${site.value > 0 ? `+${site.value} cr` : 'fuel only'}.`);
  if (state.credits >= TARGET_CREDITS) endGame(true);
}

// ---- game flow ----

function startGame() {
  state.mode = 'playing';
  showGame(hud);
  logEntry(hud, 'Charter opened: <b>1000 cr</b> in 6 minutes. Scan, then collect.');
  logEntry(hud, 'Nothing is labelled. Scan a site to learn what it hides.');
}

function resetGame() {
  for (const s of allSites(world)) { s.scanned = false; s.collected = false; }
  ship.x = world.home.x; ship.y = world.home.y;
  ship.vx = 0; ship.vy = 0; ship.angle = -Math.PI / 2; ship.waypoint = null; ship.trail = [];
  state.fuel = 100; state.credits = 0; state.relics = 0;
  state.timeLeft = CHARTER_SECONDS; state.missionTime = 0;
  state.nearSite = null; state.canCollect = false; state.scanning = false;
  state.scannedCount = 0; state.collectedCount = 0;
  hud.log.innerHTML = '';
  hideScanCard(hud); hideToast(hud);
  cam.x = ship.x; cam.y = ship.y;
}

function endGame(won) {
  state.mode = won ? 'won' : 'lost';
  setThrustHum(false);
  if (won) playWin(); else playLose();
  showEnd(hud, won, state);
}

// ---- main loop ----

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(canvas.clientWidth * dpr);
  canvas.height = Math.floor(canvas.clientHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (state.mode === 'playing') {
    state.missionTime += dt;
    state.timeLeft -= dt;
    updateShip(ship, input, dt);
    if (ship.thrusting) {
      state.fuel = Math.max(0, state.fuel - FUEL_BURN_PER_SECOND * dt);
      if (state.fuel <= 0) { endGame(false); }
    }
    setThrustHum(ship.thrusting && state.mode === 'playing');
    updateProximity();
    updateHud(hud, state);
    if (state.timeLeft <= 0) { state.timeLeft = 0; endGame(state.credits >= TARGET_CREDITS); }
  } else if (state.mode === 'title') {
    // The title screen drifts gently over the system behind the panel.
    state.missionTime += dt * 0.25;
  }

  // Scan pulse animation; in demo mode it loops so screenshots catch it.
  if (scan.active) {
    scan.progress += dt / 1.1;
    if (scan.progress >= 1) {
      if (scan.demoLoop) scan.progress = 0;
      else scan.active = false;
    }
  }

  // Camera eases toward the ship.
  cam.x += (ship.x - cam.x) * Math.min(1, dt * 4);
  cam.y += (ship.y - cam.y) * Math.min(1, dt * 4);

  drawWorld(ctx, world, { cam, t: state.missionTime }, scan);
  if (state.mode !== 'title') {
    // The ship lives in world coordinates; the camera centres the view on it.
    ctx.save();
    ctx.translate(-cam.x + canvas.width / 2, -cam.y + canvas.height / 2);
    drawShip(ctx, ship);
    ctx.restore();
  }
  requestAnimationFrame(frame);
}

// Staged screenshot states (?shot=title|play|scan) — see shots.js.
applyShot({ world, ship, state, scan, hud, cam, logEntry, showScanCard, SITE_KINDS, showGame });

requestAnimationFrame(frame);
