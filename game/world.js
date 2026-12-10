// world.js — the Kestrel-9 system: star, planets, wrecks and the starfield.
// Everything is placed from a fixed seed so the map is the same every run.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Site kinds. A site's true contents stay hidden until the player scans it.
export const SITE_KINDS = {
  depot:   { label: 'Fuel depot',     blurb: 'Sealed tanks, still pressurised. Siphon them dry.' },
  cache:   { label: 'Salvage cache',  blurb: 'Crates of plating, wire and old machine hearts.' },
  relic:   { label: 'Relic vault',    blurb: 'Something the first settlers left behind. Priceless.' },
  hazard:  { label: 'Hazard wreck',   blurb: 'Hot wreckage. Rich pickings — and it drinks fuel to work.' },
};

export function createWorld(seed = 90210) {
  const rnd = mulberry32(seed);

  // Starfield: 420 stars spread over a wide field, drawn relative to the camera.
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: (rnd() - 0.5) * 5200, y: (rnd() - 0.5) * 5200,
      r: 0.5 + rnd() * 1.6, tw: rnd() * Math.PI * 2,
      tint: rnd() < 0.7 ? '#cfe0ff' : (rnd() < 0.5 ? '#ffe9c4' : '#9fc4ff'),
    });
  }

  // Planets orbit the star at (0, 0). The further out, the richer the find —
  // the long haul is the decision the player has to make.
  const planets = [
    { name: 'Emberline',      orbit: 330,  angle: 0.6,  speed: 0.055, radius: 34, color: '#c96a3b', dark: '#7a3a1e', kind: 'depot',  value: 0,  fuel: 45, scanned: false, collected: false },
    { name: 'Tallow',         orbit: 480,  angle: 2.4,  speed: 0.042, radius: 42, color: '#b8a06a', dark: '#6e5c33', kind: 'cache',  value: 150, fuel: 0,  scanned: false, collected: false },
    { name: 'The Hollow Choir', orbit: 660, angle: 4.4, speed: 0.033, radius: 30, color: '#7fb2d9', dark: '#3d6a8c', kind: 'relic', value: 350, fuel: 0,  scanned: false, collected: false },
    { name: 'Mire',           orbit: 830,  angle: 1.2,  speed: 0.026, radius: 48, color: '#5f8f5a', dark: '#33502e', kind: 'hazard', value: 260, fuel: -18, scanned: false, collected: false },
    { name: 'Pale Beacon',    orbit: 1010, angle: 3.5,  speed: 0.021, radius: 36, color: '#d9d4c5', dark: '#8a8578', kind: 'relic',  value: 400, fuel: 0,  scanned: false, collected: false },
    { name: 'Last Light',     orbit: 1200, angle: 5.5,  speed: 0.017, radius: 52, color: '#8a6fd0', dark: '#4c3a80', kind: 'cache',  value: 320, fuel: 0,  scanned: false, collected: false },
  ];
  // A few craters per planet, fixed by the seed, so each world reads as a place.
  for (const p of planets) {
    p.craters = [];
    const n = 4 + Math.floor(rnd() * 4);
    for (let i = 0; i < n; i++) {
      p.craters.push({ a: rnd() * Math.PI * 2, d: rnd() * 0.55, r: 2 + rnd() * 5 });
    }
  }

  // Two derelict stations drift between the orbits — small finds, close in.
  const wrecks = [
    { name: 'Wreck of the Gull', orbit: 400, angle: 5.0, speed: 0.045, kind: 'cache', value: 90, fuel: 0, scanned: false, collected: false },
    { name: 'Wreck of the Tern', orbit: 760, angle: 0.2, speed: 0.028, kind: 'depot', value: 0, fuel: 30, scanned: false, collected: false },
  ];

  return {
    seed,
    star: { x: 0, y: 0, radius: 95 },
    stars,
    planets,
    wrecks,
    home: { x: 0, y: 210, radius: 16 }, // the charter station, where the skiff starts
  };
}

// Current position of an orbiting body at mission time t (seconds).
export function orbitPosition(body, t) {
  const a = body.angle + body.speed * t;
  return { x: Math.cos(a) * body.orbit, y: Math.sin(a) * body.orbit };
}

export function allSites(world) {
  return [...world.planets, ...world.wrecks];
}
