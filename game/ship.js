// ship.js — the salvage skiff: thrust, drift, turning and autopilot.
// Physics is simple Newtonian drift: thrust adds velocity, nothing slows
// the ship down except the brake key, so every burn is a commitment.

export function createShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2, // nose up
    thrusting: false,
    braking: false,
    waypoint: null,      // {x, y} set by a mouse click; the skiff flies itself there
    trail: [],           // exhaust particles for the thrust you can see
  };
}

const TURN = 3.4;        // radians per second
const THRUST = 150;      // px per second squared
const MAX_SPEED = 340;

export function updateShip(ship, input, dt) {
  ship.thrusting = false;
  ship.braking = false;

  if (input.left) ship.angle -= TURN * dt;
  if (input.right) ship.angle += TURN * dt;

  let wantThrust = input.up;
  let wantBrake = input.down;
  // Autopilot: steer toward the waypoint and burn until close, then brake
  // and settle near it instead of screaming past the site.
  if (ship.waypoint) {
    const dx = ship.waypoint.x - ship.x;
    const dy = ship.waypoint.y - ship.y;
    const dist = Math.hypot(dx, dy);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (dist < 30) {
      ship.waypoint = null;
    } else {
      const target = Math.atan2(dy, dx);
      let diff = target - ship.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      ship.angle += Math.max(-TURN * dt, Math.min(TURN * dt, diff));
      if (dist < 170 && speed > 60) wantBrake = true;
      else wantThrust = Math.abs(diff) < 0.7;
    }
  }

  if (wantThrust) {
    ship.thrusting = true;
    ship.vx += Math.cos(ship.angle) * THRUST * dt;
    ship.vy += Math.sin(ship.angle) * THRUST * dt;
    const sp = Math.hypot(ship.vx, ship.vy);
    if (sp > MAX_SPEED) { ship.vx *= MAX_SPEED / sp; ship.vy *= MAX_SPEED / sp; }
    // Exhaust particle at the tail.
    const tx = ship.x - Math.cos(ship.angle) * 14;
    const ty = ship.y - Math.sin(ship.angle) * 14;
    ship.trail.push({ x: tx, y: ty, vx: -Math.cos(ship.angle) * 60 + (Math.random() - 0.5) * 30, vy: -Math.sin(ship.angle) * 60 + (Math.random() - 0.5) * 30, life: 0.45 });
  }

  if (wantBrake) {
    ship.braking = true;
    const sp = Math.hypot(ship.vx, ship.vy);
    if (sp > 0) {
      const dec = Math.min(sp, 190 * dt);
      ship.vx -= (ship.vx / sp) * dec;
      ship.vy -= (ship.vy / sp) * dec;
    }
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  for (const p of ship.trail) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  ship.trail = ship.trail.filter((p) => p.life > 0);
}

export function drawShip(ctx, ship) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  // Exhaust trail.
  for (const p of ship.trail) {
    ctx.globalAlpha = Math.max(0, p.life / 0.45) * 0.8;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(p.x - ship.x, p.y - ship.y, 3.2 * (p.life / 0.45) + 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Flame while thrusting.
  if (ship.thrusting) {
    ctx.fillStyle = '#ffcf6e';
    ctx.beginPath();
    ctx.moveTo(-Math.cos(ship.angle) * 12, -Math.sin(ship.angle) * 12);
    ctx.lineTo(-Math.cos(ship.angle) * 26 - Math.sin(ship.angle) * 4, -Math.sin(ship.angle) * 26 + Math.cos(ship.angle) * 4);
    ctx.lineTo(-Math.cos(ship.angle) * 26 + Math.sin(ship.angle) * 4, -Math.sin(ship.angle) * 26 - Math.cos(ship.angle) * 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.rotate(ship.angle);
  // Hull: a stubby salvage skiff with a cargo claw and a amber running light.
  ctx.fillStyle = '#e8eefc';
  ctx.beginPath();
  ctx.moveTo(18, 0); ctx.lineTo(-10, -9); ctx.lineTo(-6, -4); ctx.lineTo(-6, 4); ctx.lineTo(-10, 9);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3a5f9e';
  ctx.fillRect(-2, -4, 8, 8);
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath(); ctx.arc(6, 0, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Waypoint marker.
  if (ship.waypoint) {
    ctx.save();
    ctx.strokeStyle = 'rgba(143,180,255,.85)';
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(ship.x, ship.y); ctx.lineTo(ship.waypoint.x, ship.waypoint.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(ship.waypoint.x, ship.waypoint.y, 7, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}
