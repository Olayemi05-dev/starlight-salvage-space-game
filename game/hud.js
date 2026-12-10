// hud.js — the cockpit readouts: fuel, salvage, charter clock, the ship's log,
// scan results and the title / end screens. All DOM, so the text stays crisp.

const $ = (id) => document.getElementById(id);

export function createHud() {
  return {
    fuelFill: $('fuelFill'), fuelNum: $('fuelNum'), credits: $('credits'),
    clock: $('clock'), relics: $('relics'), log: $('log'),
    scanBtn: $('scanBtn'), collectBtn: $('collectBtn'),
    toast: $('toast'), scanCard: $('scanCard'),
    hud: $('hud'), titleScreen: $('titleScreen'), endScreen: $('endScreen'),
    endTitle: $('endTitle'), endText: $('endText'), endStats: $('endStats'),
  };
}

export function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function updateHud(hud, state) {
  hud.fuelFill.style.width = `${Math.max(0, state.fuel)}%`;
  hud.fuelFill.classList.toggle('low', state.fuel < 25);
  hud.fuelNum.textContent = Math.round(state.fuel);
  hud.credits.textContent = `${state.credits} cr`;
  hud.clock.textContent = fmtClock(state.timeLeft);
  hud.relics.textContent = `${state.relics} / 2`;
  hud.scanBtn.disabled = !state.nearSite || state.scanning;
  hud.collectBtn.disabled = !state.canCollect;
}

export function logEntry(hud, html) {
  const li = document.createElement('li');
  li.innerHTML = html;
  hud.log.prepend(li);
  while (hud.log.children.length > 7) hud.log.removeChild(hud.log.lastChild);
}

let toastTimer = null;
export function showToast(hud, text, ms = 2600) {
  hud.toast.textContent = text;
  hud.toast.classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => hud.toast.classList.add('hidden'), ms);
}

export function hideToast(hud) {
  hud.toast.classList.add('hidden');
  if (toastTimer) clearTimeout(toastTimer);
}

// The scan card: what the scan found, in plain words, with the trade-off.
export function showScanCard(hud, site, kind) {
  const hazard = kind === 'hazard';
  const parts = [];
  if (site.value > 0) parts.push(`<b>${site.value} cr</b> of salvage`);
  if (site.fuel > 0) parts.push(`<b>+${site.fuel} fuel</b> in the tanks`);
  if (site.fuel < 0) parts.push(`costs <b>${-site.fuel} fuel</b> to work`);
  if (kind === 'relic') parts.push(`a <b>relic</b> — one of two the charter wants`);
  hud.scanCard.innerHTML =
    `<h3>${site.name}</h3>` +
    `<div class="kind ${hazard ? 'hazard' : ''}">${kind.label}</div>` +
    `<div>${kind.blurb}</div>` +
    `<div>${parts.join(' · ') || 'Nothing worth taking.'}</div>` +
    `<div class="note">Press E or COLLECT to take it. ${hazard ? 'Hazards pay well and drink your tank.' : 'Unscanned sites pay nothing.'}</div>`;
  hud.scanCard.classList.remove('hidden');
}

export function hideScanCard(hud) {
  hud.scanCard.classList.add('hidden');
}

export function showTitle(hud) {
  hud.titleScreen.classList.remove('hidden');
  hud.hud.classList.add('hidden');
  hud.endScreen.classList.add('hidden');
}

export function showGame(hud) {
  hud.titleScreen.classList.add('hidden');
  hud.endScreen.classList.add('hidden');
  hud.hud.classList.remove('hidden');
}

export function showEnd(hud, won, state) {
  hud.endScreen.classList.remove('hidden');
  hud.endTitle.textContent = won ? 'CHARTER COMPLETE' : 'CHARTER CLOSED';
  hud.endText.textContent = won
    ? 'You brought the Kestrel-9 system home in your hold: relics, salvage and a full tank of stories. The charter office pays in full.'
    : state.fuel <= 0
      ? 'The tank ran dry and the skiff drifts among the wrecks it came to strip. The charter closes with the salvage unclaimed.'
      : 'The charter clock ran out with the hold still short. Kestrel-9 keeps its secrets for another century.';
  hud.endStats.innerHTML =
    `Salvage: <b>${state.credits} cr</b> &nbsp;·&nbsp; Relics: <b>${state.relics} / 2</b><br>` +
    `Sites scanned: <b>${state.scannedCount}</b> &nbsp;·&nbsp; Sites collected: <b>${state.collectedCount}</b><br>` +
    `Fuel left: <b>${Math.round(state.fuel)}</b> &nbsp;·&nbsp; Time left: <b>${fmtClock(state.timeLeft)}</b>`;
}
