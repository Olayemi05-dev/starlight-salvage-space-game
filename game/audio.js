// audio.js — all sounds are synthesised with WebAudio. No audio files.
// The context is created on the first user gesture, so headless screenshot
// runs stay silent and never throw.

let ctx = null;
let humOsc = null;
let humGain = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    humOsc = ctx.createOscillator();
    humOsc.type = 'sawtooth';
    humOsc.frequency.value = 52;
    humGain = ctx.createGain();
    humGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    humOsc.connect(filter).connect(humGain).connect(ctx.destination);
    humOsc.start();
  } catch { ctx = null; }
}

// Quiet engine hum while the skiff thrusts, silent while it coasts.
export function setThrustHum(on) {
  if (!ctx || !humGain) return;
  humGain.gain.setTargetAtTime(on ? 0.045 : 0, ctx.currentTime, 0.08);
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (!ctx) return;
  try {
    const t0 = ctx.currentTime + when;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  } catch { /* audio is garnish; never break the game */ }
}

// The scan answers: a rising ping that lands on a chime.
export function playScan() {
  tone(620, 0.5, 'sine', 0.12, 0, 1240);
  tone(1240, 0.35, 'sine', 0.08, 0.45);
}

// A discovery lands: three bright notes.
export function playDiscovery() {
  tone(523, 0.22, 'triangle', 0.14, 0);
  tone(659, 0.22, 'triangle', 0.14, 0.12);
  tone(784, 0.4, 'triangle', 0.16, 0.24);
}

// Collecting salvage: a low clunk and a coin-bright tick.
export function playCollect() {
  tone(180, 0.16, 'square', 0.07, 0);
  tone(988, 0.28, 'sine', 0.1, 0.08, 1320);
}

// Hazard warning: two dull thuds.
export function playHazard() {
  tone(110, 0.3, 'sawtooth', 0.1, 0);
  tone(98, 0.35, 'sawtooth', 0.1, 0.22);
}

export function playWin() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 'triangle', 0.13, i * 0.16));
}

export function playLose() {
  tone(392, 0.5, 'sine', 0.11, 0, 196);
  tone(196, 0.9, 'sine', 0.11, 0.4, 98);
}
