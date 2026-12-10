// render.js — paints the system: starfield, the star, orbit rings, planets
// with craters, drifting wrecks, the charter station, and the scan pulse.

import { orbitPosition } from './world.js';

export function drawWorld(ctx, world, view, scan) {
  const { cam, t } = view;
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  // Deep space.
  const bg = ctx.createRadialGradient(
    ctx.canvas.width / 2, ctx.canvas.height / 2, 100,
    ctx.canvas.width / 2, ctx.canvas.height / 2, 900);
  bg.addColorStop(0, '#0a1226');
  bg.addColorStop(1, '#04060d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  const toScreen = (x, y) => ({ x: x - cam.x + ctx.canvas.width / 2, y: y - cam.y + ctx.canvas.height / 2 });

  // Starfield, twinkling slowly.
  for (const s of world.stars) {
    const p = toScreen(s.x, s.y);
    if (p.x < -4 || p.x > ctx.canvas.width + 4 || p.y < -4 || p.y > ctx.canvas.height + 4) continue;
    ctx.globalAlpha = 0.45 + 0.4 * Math.abs(Math.sin(t * 0.6 + s.tw));
    ctx.fillStyle = s.tint;
    ctx.beginPath();
    ctx.arc(p.x, p.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Orbit rings, faint, so the map reads as a system.
  ctx.strokeStyle = 'rgba(120,160,230,.14)';
  ctx.lineWidth = 1;
  for (const p of world.planets) {
    const c = toScreen(0, 0);
    ctx.beginPath();
    ctx.arc(c.x, c.y, p.orbit, 0, Math.PI * 2);
    ctx.stroke();
  }

  // The star.
  const sp = toScreen(world.star.x, world.star.y);
  const glow = ctx.createRadialGradient(sp.x, sp.y, 10, sp.x, sp.y, 220);
  glow.addColorStop(0, 'rgba(255,214,130,.85)');
  glow.addColorStop(0.35, 'rgba(255,170,80,.28)');
  glow.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(sp.x, sp.y, 220, 0, Math.PI * 2); ctx.fill();
  const core = ctx.createRadialGradient(sp.x - 18, sp.y - 18, 6, sp.x, sp.y, world.star.radius);
  core.addColorStop(0, '#fff3cf');
  core.addColorStop(0.6, '#ffc46b');
  core.addColorStop(1, '#e08a2e');
  ctx.fillStyle = core;
  ctx.beginPath(); ctx.arc(sp.x, sp.y, world.star.radius, 0, Math.PI * 2); ctx.fill();

  // Planets.
  for (const p of world.planets) {
    const pos = orbitPosition(p, t);
    drawPlanet(ctx, toScreen(pos.x, pos.y), p, t);
  }

  // Derelict wrecks: broken hulls, blinking a faint distress light.
  for (const w of world.wrecks) {
    const pos = orbitPosition(w, t);
    drawWreck(ctx, toScreen(pos.x, pos.y), w, t);
  }

  // Charter station: the skiff's home, a small ringed dock.
  const hp = toScreen(world.home.x, world.home.y);
  ctx.save();
  ctx.translate(hp.x, hp.y);
  ctx.strokeStyle = '#8fb4ff';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#dfe8ff';
  ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8fb4ff';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CHARTER STATION', 0, 34);
  ctx.restore();

  // Scan pulse: an expanding ring that answers from the site it probed.
  if (scan.active) {
    const p = scan.progress;
    const pos = toScreen(scan.x, scan.y);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p);
    ctx.strokeStyle = '#ffd97a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(pos.x, pos.y, 20 + p * 130, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = Math.max(0, 0.7 - p * 0.7);
    ctx.strokeStyle = '#7fe3a0';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(pos.x, pos.y, 12 + p * 90, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}

function drawPlanet(ctx, p, planet, t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  // Atmosphere glow.
  const glow = ctx.createRadialGradient(0, 0, planet.radius * 0.7, 0, 0, planet.radius * 1.5);
  glow.addColorStop(0, 'rgba(255,255,255,0)');
  glow.addColorStop(1, hexA(planet.color, 0.22));
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, planet.radius * 1.5, 0, Math.PI * 2); ctx.fill();
  // Body, lit from the star side.
  const g = ctx.createRadialGradient(-planet.radius * 0.35, -planet.radius * 0.35, 2, 0, 0, planet.radius);
  g.addColorStop(0, planet.color);
  g.addColorStop(1, planet.dark);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, planet.radius, 0, Math.PI * 2); ctx.fill();
  // Craters.
  ctx.fillStyle = 'rgba(0,0,0,.22)';
  for (const c of planet.craters) {
    const cx = Math.cos(c.a) * c.d * planet.radius;
    const cy = Math.sin(c.a) * c.d * planet.radius;
    ctx.beginPath(); ctx.arc(cx, cy, c.r, 0, Math.PI * 2); ctx.fill();
  }
  // Ring for the two relic worlds, so they stand out at a glance.
  if (planet.kind === 'relic') {
    ctx.strokeStyle = 'rgba(223,232,255,.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, planet.radius * 1.5, planet.radius * 0.42, -0.4, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Scan marker: a "?" until scanned, a coloured dot once known.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  if (!planet.scanned) {
    ctx.fillStyle = '#ffd97a';
    ctx.fillText('?', 0, -planet.radius - 10);
  } else if (!planet.collected) {
    ctx.fillStyle = planet.kind === 'hazard' ? '#ff8a7a' : '#7fe3a0';
    ctx.beginPath(); ctx.arc(0, -planet.radius - 12, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Name, always legible.
  ctx.fillStyle = '#dfe8ff';
  ctx.font = '13px sans-serif';
  ctx.fillText(planet.name, 0, planet.radius + 18);
  ctx.restore();
}

function drawWreck(ctx, p, wreck, t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.sin(t * 0.2 + wreck.angle) * 0.25);
  ctx.strokeStyle = '#9aa7c2';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-16, -4); ctx.lineTo(10, -6); ctx.lineTo(16, 0); ctx.lineTo(8, 7); ctx.lineTo(-12, 6);
  ctx.closePath(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(-14, -12); ctx.stroke();
  // Distress blink.
  const blink = Math.sin(t * 3 + wreck.angle) > 0.4;
  if (blink) {
    ctx.fillStyle = '#ff5a4e';
    ctx.beginPath(); ctx.arc(10, -6, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#dfe8ff';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'center';
  if (!wreck.scanned) {
    ctx.fillStyle = '#ffd97a';
    ctx.fillText('?', 0, -22);
  }
  ctx.fillStyle = '#c9d8f5';
  ctx.fillText(wreck.name, 0, 30);
  ctx.restore();
}

function hexA(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
