// shots.js — staged states for screenshots, driven by ?shot= in the URL.
// The game is deterministic (fixed world seed), so these states render the
// same every time: the title screen, mid-flight with a log, and a scan
// landing on a relic world. Regular play never reads these.

import { orbitPosition } from './world.js';

export function applyShot(deps) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return;
  const { world, ship, state, scan, hud, cam, logEntry, showScanCard, SITE_KINDS, showGame } = deps;

  if (shot === 'title') {
    // Title screen over the system, skiff parked at the charter station.
    state.missionTime = 12;
    cam.x = ship.x; cam.y = ship.y;
    return;
  }

  if (shot === 'play') {
    // Mid-flight: skiff burning toward Tallow with a trail, three log lines,
    // fuel part-spent, salvage already banked, clock ticking. The skiff
    // starts far enough out that it is still burning at screenshot time.
    showGame(hud);
    state.mode = 'playing';
    state.missionTime = 96;
    const tallow = world.planets[1];
    const pos = orbitPosition(tallow, state.missionTime);
    ship.x = pos.x - 560; ship.y = pos.y + 330;
    ship.vx = 172; ship.vy = -102;
    ship.angle = Math.atan2(-102, 172);
    ship.thrusting = true;
    ship.waypoint = { x: pos.x, y: pos.y };
    ship.trail = [];
    for (let i = 0; i < 14; i++) {
      ship.trail.push({
        x: ship.x - Math.cos(ship.angle) * (16 + i * 9),
        y: ship.y - Math.sin(ship.angle) * (16 + i * 9),
        vx: 0, vy: 0, life: 0.45 - i * 0.02,
      });
    }
    state.fuel = 62;
    state.credits = 340;
    state.timeLeft = 258; // 04:18 on the charter clock
    state.relics = 1;
    state.scannedCount = 3;
    state.collectedCount = 2;
    logEntry(hud, 'Collected <b>Emberline</b> — <b class="good">+45 fuel</b>.');
    logEntry(hud, 'Scanned <b>Tallow</b> — Salvage cache: <b>150 cr</b>.');
    logEntry(hud, 'Collected <b>Wreck of the Gull</b> — <b class="good">+90 cr</b>.');
    logEntry(hud, 'Scanned <b>The Hollow Choir</b> — Relic vault: <b>350 cr</b>.');
    cam.x = ship.x; cam.y = ship.y;
    return;
  }

  if (shot === 'scan') {
    // The scan lands: skiff parked off The Hollow Choir, pulse expanding,
    // scan card open on the relic, log showing the find.
    showGame(hud);
    state.mode = 'playing';
    state.missionTime = 140;
    const choir = world.planets[2];
    const pos = orbitPosition(choir, state.missionTime);
    ship.x = pos.x - 60; ship.y = pos.y + 45;
    ship.vx = 0; ship.vy = 0;
    ship.angle = Math.atan2(pos.y - ship.y, pos.x - ship.x);
    choir.scanned = true;
    state.fuel = 71;
    state.credits = 340;
    state.timeLeft = 214; // 03:34
    state.relics = 0;
    state.scannedCount = 3;
    state.collectedCount = 2;
    state.nearSite = choir;
    state.canCollect = true;
    scan.active = true;
    scan.progress = 0.45;
    scan.x = pos.x;
    scan.y = pos.y;
    scan.demoLoop = true;
    showScanCard(hud, choir, SITE_KINDS.relic);
    logEntry(hud, 'Collected <b>Emberline</b> — <b class="good">+45 fuel</b>.');
    logEntry(hud, 'Scanned <b>Tallow</b> — Salvage cache: <b>150 cr</b>.');
    logEntry(hud, 'Collected <b>Wreck of the Gull</b> — <b class="good">+90 cr</b>.');
    logEntry(hud, 'Scanned <b>The Hollow Choir</b> — Relic vault: <b>350 cr</b>.');
    cam.x = ship.x; cam.y = ship.y;
    return;
  }
}
