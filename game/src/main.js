// Lantern Tide: one long fishing day on a lantern-lit lake.
// Cast with a charged throw, read the bobber's nibbles, strike on the
// bite, then land the fish by managing line tension through its surges.
// Every catch is counted in the log; sell it at the shop, buy bait and
// gear, and move between three spots as the light changes.

import { SPOTS, BAITS, SPECIES, RARITY_NAMES, GEAR, QUESTS, phaseOf, pickSpecies, rollCatch, fightTick } from './data.js';
import { drawScene, drawFish, W, H, WATER_Y } from './art.js';
import { initAudio, toggleMute, sfx } from './audio.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
let seed = Number(params.get('seed')) || (Date.now() % 2147483647);
function rng() { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }
const rand = (a, b) => a + rng() * (b - a);
const pick = (arr) => arr[Math.floor(rng() * arr.length)];

const DAY_SECONDS = 300;
const G = {
  mode: 'title', // title | idle | charging | casting | waiting | bite | fight | caught | panel | dayend
  time: 0, day: 1, dayT: 0.04, paused: false,
  spot: SPOTS[1], bait: BAITS[0],
  coins: 30, baitStock: { worm: 12, moth: 3, shrimp: 1, lanternfly: 0 },
  gear: { rod: 0, line: 0, lure: 0 },
  bucket: [], log: [], collection: {}, bestKg: {},
  caughtToday: 0, worthToday: 0, rareToday: 0, questsDone: {},
  power: 0, powerDir: 1, castDist: 0,
  bobber: null, lineTo: null, rodTip: { x: 390, y: 150 }, rodBend: 0,
  waitTimer: 0, nibbleTimer: 0, biteTimer: 0, biter: null,
  fight: null, hooked: null, surgeTimer: 0, surging: false, runDir: 1, steer: 0,
  reeling: false, holding: false, lastCatch: null,
  ambient: [], ripples: [], particles: [],
  stars: Array.from({ length: 90 }, () => [rng() * W, rng() * 210, 0.8 + rng() * 1.6]),
  clouds: Array.from({ length: 6 }, () => ({ x: rng() * W, y: 36 + rng() * 110, v: 4 + rng() * 7, s: 0.7 + rng() * 0.9 })),
  pines: Array.from({ length: 26 }, (_, i) => [30 + i * 50 + rng() * 26, 44 + rng() * 46]),
  rocks: Array.from({ length: 9 }, () => [360 + rng() * 880, H - 40 - rng() * 26, 26 + rng() * 44]),
  weeds: Array.from({ length: 22 }, () => [350 + rng() * 900, 46 + rng() * 96]),
  bucketFish: 0, baitIcon: '🪱',
};

function save() {
  try {
    localStorage.setItem('lantern-tide', JSON.stringify({
      coins: G.coins, baitStock: G.baitStock, gear: G.gear,
      collection: G.collection, bestKg: G.bestKg, day: G.day,
    }));
  } catch { /* private mode: play without saving */ }
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem('lantern-tide') || 'null');
    if (!s) return;
    G.coins = s.coins ?? G.coins;
    G.baitStock = { ...G.baitStock, ...s.baitStock };
    G.gear = { ...G.gear, ...s.gear };
    G.collection = s.collection || {};
    G.bestKg = s.bestKg || {};
    G.day = s.day || 1;
  } catch { /* fresh start */ }
}

// ---------- ambient fish ----------
function stockAmbient() {
  const pool = SPECIES.filter((sp) => sp.spots.includes(G.spot.id));
  G.ambient = Array.from({ length: 11 }, () => {
    const sp = pick(pool);
    return {
      sp, x: rand(400, 1240), y: WATER_Y + 60 + sp.depth * 300 + rand(-26, 26),
      dir: rng() < 0.5 ? 1 : -1, len: rand(46, 96) * (0.7 + sp.fight * 0.09),
      speed: rand(14, 34), phase: rng() * 9,
    };
  });
}

// ---------- HUD ----------
function phaseLabel() {
  return { dawn: 'Dawn', day: 'Daytime', dusk: 'Dusk', night: 'Night' }[phaseOf(G.dayT)];
}
function dayWorth() {
  return G.coins + G.bucket.reduce((s, c) => s + c.value, 0);
}
function refreshHud() {
  $('stat-catch').textContent = G.caughtToday;
  $('stat-coins').textContent = G.coins;
  $('stat-worth').textContent = dayWorth();
  $('day-label').textContent = `Day ${G.day} · ${phaseLabel()} · ${G.spot.name}`;
  $('clock-fill').style.width = `${(1 - G.dayT) * 100}%`;
  $('clock-label').textContent = phaseLabel().toLowerCase();
  G.bucketFish = G.bucket.length;
  renderQuests();
  renderTabs();
}
function questProgress(q) {
  if (q.id === 'count') return G.caughtToday;
  if (q.id === 'earn') return G.worthToday;
  return G.rareToday;
}
function renderQuests() {
  $('quests').innerHTML = '<h3>Today\'s quests</h3>' + QUESTS.map((q) => {
    const done = G.questsDone[q.id];
    const now = Math.min(questProgress(q), q.target);
    return `<li class="${done ? 'done' : ''}">${done ? '✅' : '🎯'} ${q.text(q.target)}<span>${now}/${q.target} · +${q.reward}🪙</span></li>`;
  }).join('');
}
function checkQuests() {
  for (const q of QUESTS) {
    if (!G.questsDone[q.id] && questProgress(q) >= q.target) {
      G.questsDone[q.id] = true;
      G.coins += q.reward;
      toast(`Quest complete: ${q.text(q.target)} (+${q.reward} coins)`);
      sfx.quest();
    }
  }
}
let toastTimer = 0;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3400);
}
function prompt(html) { $('prompt').innerHTML = html; }

function renderTabs() {
  $('spot-tabs').innerHTML = SPOTS.map((s, i) =>
    `<button data-spot="${s.id}" class="${s.id === G.spot.id ? 'active' : ''}" title="${s.blurb}">${['🌾', '🏮', '🌙'][i]} ${s.name}<small>key ${i + 1} · ${s.depth} water</small></button>`).join('');
  $('bait-tabs').innerHTML = BAITS.map((b) =>
    `<button data-bait="${b.id}" class="${b.id === G.bait.id ? 'active' : ''}" title="${b.blurb}">${b.icon} ${b.name}<small>× ${G.baitStock[b.id]} in box</small></button>`).join('');
  for (const btn of document.querySelectorAll('[data-spot]')) {
    btn.onclick = () => { initAudio(); setSpot(btn.dataset.spot); };
  }
  for (const btn of document.querySelectorAll('[data-bait]')) {
    btn.onclick = () => { initAudio(); setBait(btn.dataset.bait); };
  }
}
function setSpot(id) {
  if (G.mode !== 'idle') { toast('Land or lose this fish first.'); return; }
  G.spot = SPOTS.find((s) => s.id === id);
  stockAmbient();
  toast(`${G.spot.name} — ${G.spot.blurb}`);
  refreshHud();
}
function setBait(id) {
  if (G.mode !== 'idle') { toast('Change bait between casts.'); return; }
  G.bait = BAITS.find((b) => b.id === id);
  G.baitIcon = G.bait.icon;
  refreshHud();
}

// ---------- casting & waiting ----------
function startCharge() {
  if (G.mode !== 'idle') return;
  if (G.baitStock[G.bait.id] <= 0) {
    toast(`Out of ${G.bait.name} — buy more at the shop (B).`);
    sfx.error();
    return;
  }
  G.mode = 'charging';
  G.power = 0; G.powerDir = 1;
  $('power-meter').hidden = false;
  prompt('Release to throw — the dashed band is the sweet spot 🎯');
}
function releaseCast() {
  if (G.mode !== 'charging') return;
  $('power-meter').hidden = true;
  const rodReach = 0.62 + G.gear.rod * 0.13;
  G.castDist = Math.min(1, G.power * rodReach + 0.08);
  const targetX = 470 + G.castDist * 690;
  G.baitStock[G.bait.id]--;
  G.mode = 'casting';
  G.bobber = { x: G.rodTip.x, y: G.rodTip.y, vx: (targetX - G.rodTip.x) / 0.85, vy: -330, t: 0, targetX };
  G.rodBend = -0.7;
  sfx.cast();
  prompt('Away it goes…');
  refreshHud();
}
function landBobber() {
  const b = G.bobber;
  b.y = WATER_Y + 3;
  G.mode = 'waiting';
  G.ripples.push({ x: b.x, age: 0 }, { x: b.x, age: -0.35 });
  splash(b.x, 10);
  sfx.splash();
  const phase = phaseOf(G.dayT);
  G.biter = pickSpecies(rng, G.spot.id, G.bait, phase, G.castDist, G.gear.lure);
  const wait = rand(2.2, 6.5) / G.bait.draw;
  G.waitTimer = wait;
  G.nibbleTimer = rand(0.9, 1.8);
  prompt('Watch the bobber… nibbles tease, strike on the <b>!</b>');
}
function startBite() {
  G.mode = 'bite';
  G.biteTimer = 1.05;
  if (G.bobber) G.bobber.y = WATER_Y + 13;
  splash(G.bobber.x, 14);
  sfx.bite();
  prompt('<b>BITE!</b> Press Space / click to strike!');
}
function strike() {
  if (G.mode === 'bite') {
    const sp = G.biter;
    G.mode = 'fight';
    const dist = 0.45 + G.castDist * 0.45;
    G.fight = { dist, tension: 0.42, stamina: 1 };
    G.hooked = { sp, x: G.bobber.x, y: WATER_Y + 70 + sp.depth * 190, len: 92 + sp.fight * 13, dir: -1, vy: 0 };
    G.surgeTimer = rand(1.6, 3.2);
    G.surging = false;
    G.runDir = rng() < 0.5 ? -1 : 1;
    $('fight-ui').hidden = false;
    $('fight-name').textContent = sp.rarity >= 2 ? '✨ Something rare is on!' : 'Fish on! 🎣';
    splash(G.bobber.x, 22);
    sfx.hook();
    prompt('Hold to reel. Release through its surges!');
  } else if (G.mode === 'waiting') {
    // Struck at a nibble: the fish spooks, half the time for good.
    if (rng() < 0.55) {
      toast('Too soon — you spooked it. 🐟💨');
      sfx.escape();
      endCast('Hold <b>Space</b> or press-and-hold the water to cast again.');
    } else {
      toast('Just a nibble… wait for the !');
      G.waitTimer += rand(1.2, 2.4);
    }
  }
}
function endCast(msg) {
  G.mode = 'idle';
  G.bobber = null; G.lineTo = null; G.hooked = null; G.fight = null;
  G.rodBend = 0;
  $('fight-ui').hidden = true;
  prompt(msg);
  refreshHud();
}

// ---------- the fight ----------
function updateFight(dt) {
  const sp = G.hooked.sp;
  G.surgeTimer -= dt;
  if (G.surgeTimer <= 0) {
    G.surging = !G.surging;
    G.surgeTimer = G.surging ? rand(0.9, 1.7) : rand(1.5, 3.1) - sp.fight * 0.09;
    if (G.surging) { G.runDir = rng() < 0.5 ? -1 : 1; sfx.surge(); splash(G.hooked.x, 12); }
  }
  const steerMatch = G.steer !== 0 && G.steer === G.runDir;
  const { state, event } = fightTick(G.fight,
    { reeling: G.reeling, surging: G.surging, steerMatch }, sp, G.gear.line, dt);
  G.fight = state;
  // fish position: distance maps to x, depth eases up as it tires
  const targetX = 400 + state.dist * 720;
  const h = G.hooked;
  h.dir = G.surging ? G.runDir : (targetX > h.x ? 1 : -1);
  h.x += (targetX - h.x) * Math.min(1, dt * 3.2) + (G.surging ? G.runDir * dt * 66 : 0);
  h.x = Math.max(372, Math.min(1210, h.x));
  const leap = G.surging && sp.fight >= 5 ? Math.sin(G.time * 5.2) * 46 : 0;
  const targetY = WATER_Y + 56 + sp.depth * 210 * state.stamina - leap;
  h.y += (targetY - h.y) * Math.min(1, dt * 2.6);
  if (h.y < WATER_Y + 30 && rng() < dt * 7) splash(h.x, 7);
  G.lineTo = { x: h.x + h.dir * h.len * 0.48, y: h.y };
  G.rodBend = 0.25 + state.tension * 0.85;
  if (G.reeling && rng() < dt * 16) sfx.reelClick();
  // meters
  $('tension-fill').style.width = `${Math.min(100, state.tension * 100)}%`;
  $('distance-fill').style.width = `${state.dist * 100}%`;
  $('stamina-fill').style.width = `${state.stamina * 100}%`;
  $('tension-word').textContent = state.tension > 0.88 ? 'SNAPPING!' : state.tension > 0.68 ? 'hot!' : state.tension > 0.3 ? 'steady' : 'slack…';
  $('tension-word').style.color = state.tension > 0.88 ? '#c23b22' : '';
  $('distance-word').textContent = state.dist < 0.18 ? 'at the pier!' : state.dist < 0.45 ? 'close' : state.dist < 0.75 ? 'mid-water' : 'far';
  $('surge-word').textContent = G.surging ? `⚡ surging ${G.runDir < 0 ? '◀' : '▶'} — ease off!` : '';
  if (event === 'caught') landFish();
  else if (event === 'snapped') {
    sfx.snap(); splash(h.x, 18);
    toast('💥 The line snapped! A stronger line forgives more.');
    endCast('Hold <b>Space</b> or press-and-hold the water to cast again.');
  } else if (event === 'escaped') {
    sfx.escape(); splash(h.x, 14);
    toast('It shook the hook and slipped away… 🐟💨');
    endCast('Hold <b>Space</b> or press-and-hold the water to cast again.');
  }
}
function landFish() {
  const sp = G.hooked.sp;
  const caught = rollCatch(rng, sp);
  const record = !G.bestKg[sp.id] || caught.kg > G.bestKg[sp.id];
  if (record) G.bestKg[sp.id] = caught.kg;
  const first = !G.collection[sp.id];
  G.collection[sp.id] = (G.collection[sp.id] || 0) + 1;
  const entry = { ...caught, name: sp.name, rarity: sp.rarity, spot: G.spot.name, phase: phaseLabel(), day: G.day };
  G.bucket.push(entry);
  G.log.unshift(entry);
  G.caughtToday++;
  G.worthToday += caught.value;
  if (sp.rarity >= 2) G.rareToday++;
  G.lastCatch = entry;
  G.mode = 'caught';
  $('fight-ui').hidden = true;
  splash(400, 26);
  sfx.caught(sp.rarity);
  // catch card with the fish painted large
  const card = $('catch-card');
  $('catch-kicker').textContent = caught.trophy ? '🏆 Trophy catch!' : first ? '✨ New species for the log!' : 'Caught!';
  $('catch-name').textContent = sp.name;
  $('catch-name').className = `rarity-${sp.rarity}`;
  $('catch-meta').textContent = `${caught.kg.toFixed(2)} kg · ${RARITY_NAMES[sp.rarity]} · worth ${caught.value} coins`;
  $('catch-note').textContent = record && !first
    ? `New personal best for a ${sp.name}!`
    : `Catch #${G.caughtToday} today · bucket now worth ${G.bucket.reduce((s, c) => s + c.value, 0)} coins`;
  const fc = $('catch-fish').getContext('2d');
  fc.clearRect(0, 0, 420, 190);
  drawFish(fc, sp, 210, 95, Math.min(330, 150 + caught.kg * 26), 1, 1.2);
  card.hidden = false;
  checkQuests();
  save();
  refreshHud();
}

// ---------- panels: log, shop, help ----------
function openPanel(kind) {
  if (G.mode === 'fight' || G.mode === 'bite') { toast('Not while a fish is on!'); return; }
  G.panelReturn = G.mode === 'caught' ? 'caught' : 'idle';
  G.mode = 'panel';
  const body = $('panel-body');
  if (kind === 'log') {
    $('panel-title').textContent = '📖 Catch log';
    const rows = G.log.slice(0, 9).map((c) =>
      `<tr><td class="rarity-${c.rarity}"><b>${c.name}</b>${c.trophy ? ' 🏆' : ''}</td><td>${RARITY_NAMES[c.rarity]}</td><td>${c.spot} · ${c.phase}</td><td class="num">${c.kg.toFixed(2)} kg</td><td class="num">${c.value} 🪙</td></tr>`).join('');
    const speciesRows = SPECIES.map((sp) => {
      const n = G.collection[sp.id] || 0;
      return `<tr><td class="rarity-${sp.rarity}"><b>${n ? sp.name : '???'}</b></td><td>${RARITY_NAMES[sp.rarity]}</td><td class="num">${n ? `× ${n}` : 'not caught'}</td><td class="num">${G.bestKg[sp.id] ? `best ${G.bestKg[sp.id].toFixed(2)} kg` : ''}</td></tr>`;
    }).join('');
    body.innerHTML = `
      <div class="total-line"><span>Today: ${G.caughtToday} fish landed</span><span>Day's worth ${dayWorth()} 🪙</span></div>
      <p class="empty-note">Bucket holds ${G.bucket.length} unsold fish worth ${G.bucket.reduce((s, c) => s + c.value, 0)} coins — sell them at the shop.</p>
      <h3>Latest catches</h3>
      ${G.log.length ? `<table>${rows}</table>` : '<p class="empty-note">Nothing yet. The lake is waiting.</p>'}
      <h3>Species collection (${Object.keys(G.collection).length}/${SPECIES.length})</h3>
      <table>${speciesRows}</table>`;
  } else if (kind === 'shop') {
    $('panel-title').textContent = '🏪 Lakeside shop';
    const bucketValue = G.bucket.reduce((s, c) => s + c.value, 0);
    const baitRows = BAITS.map((b) => `
      <div class="shop-row"><span style="font-size:24px">${b.icon}</span>
        <div class="grow"><b>${b.name}</b> <span>(× ${G.baitStock[b.id]} in box)</span><small>${b.blurb}</small></div>
        <button data-buy-bait="${b.id}" ${G.coins < b.price * 5 ? 'disabled' : ''}>Buy 5 · ${b.price * 5} 🪙</button></div>`).join('');
    const gearRows = GEAR.map((g) => {
      const tier = G.gear[g.id];
      const next = tier + 1;
      return `<div class="shop-row"><span style="font-size:24px">${g.icon}</span>
        <div class="grow"><b>${g.name}: ${g.tiers[tier]}</b><small>${g.blurb}</small></div>
        ${next < g.tiers.length
          ? `<button data-buy-gear="${g.id}" ${G.coins < g.prices[next] ? 'disabled' : ''}>${g.tiers[next]} · ${g.prices[next]} 🪙</button>`
          : '<b>Best in class ✨</b>'}</div>`;
    }).join('');
    body.innerHTML = `
      <div class="total-line"><span>Purse: ${G.coins} 🪙</span><span>Day's worth ${dayWorth()} 🪙</span></div>
      <div class="shop-row"><span style="font-size:24px">🧺</span>
        <div class="grow"><b>Sell the bucket</b><small>${G.bucket.length} fish, counted and weighed</small></div>
        <button id="btn-sell" class="primary" ${G.bucket.length ? '' : 'disabled'}>Sell for ${bucketValue} 🪙</button></div>
      <h3>Bait</h3>${baitRows}
      <h3>Gear</h3>${gearRows}`;
    const sell = $('btn-sell');
    if (sell) sell.onclick = () => {
      G.coins += bucketValue;
      G.bucket = [];
      sfx.coin();
      toast(`Sold the day's catch for ${bucketValue} coins. 🪙`);
      save(); refreshHud(); openPanel('shop');
    };
    for (const btn of body.querySelectorAll('[data-buy-bait]')) {
      btn.onclick = () => {
        const b = BAITS.find((x) => x.id === btn.dataset.buyBait);
        if (G.coins < b.price * 5) return;
        G.coins -= b.price * 5;
        G.baitStock[b.id] += 5;
        sfx.buy(); save(); refreshHud(); openPanel('shop');
      };
    }
    for (const btn of body.querySelectorAll('[data-buy-gear]')) {
      btn.onclick = () => {
        const g = GEAR.find((x) => x.id === btn.dataset.buyGear);
        const next = G.gear[g.id] + 1;
        if (G.coins < g.prices[next]) return;
        G.coins -= g.prices[next];
        G.gear[g.id] = next;
        sfx.buy();
        toast(`${g.name} upgraded: ${g.tiers[next]}!`);
        save(); refreshHud(); openPanel('shop');
      };
    }
  } else {
    $('panel-title').textContent = '❓ How to fish Lantern Tide';
    body.innerHTML = `
      <table>
      <tr><td><b>Cast</b></td><td>Hold Space / mouse to charge, release to throw. Longer casts reach deeper fish; a better rod casts farther.</td></tr>
      <tr><td><b>Bite</b></td><td>Nibbles dip the bobber — striking then spooks the fish. Strike on the <b>!</b> bell.</td></tr>
      <tr><td><b>Fight</b></td><td>Hold to reel, release while it surges (⚡), steer ← → the way it runs. Keep tension out of the red; slack line lets it run.</td></tr>
      <tr><td><b>Spots &amp; time</b></td><td>Reed Shallows is friendly, Lantern Pier deeper, Moonpool Hollow holds night rarities. Dawn, dusk and night each favour different species.</td></tr>
      <tr><td><b>Bait &amp; gear</b></td><td>Glass Shrimp and Lanternfly draw rare fish; the lure charm rings them in; stronger line forgives hot tension.</td></tr>
      <tr><td><b>The day</b></td><td>One day runs dawn to night. Quests pay bonus coins. Sell the bucket at the shop before you sleep.</td></tr>
      <tr><td><b>Keys</b></td><td>Space cast/strike/reel · 1–3 spots · L log · B shop · H help · M mute · Esc close</td></tr>
      </table>`;
  }
  $('panel').hidden = false;
}
function closePanel() {
  $('panel').hidden = true;
  if (G.mode === 'panel') G.mode = G.panelReturn === 'caught' ? 'caught' : 'idle';
}

// ---------- day cycle ----------
function endDay() {
  const sold = G.bucket.reduce((s, c) => s + c.value, 0);
  G.coins += sold;
  const quests = QUESTS.filter((q) => G.questsDone[q.id]).length;
  G.mode = 'panel';
  G.panelReturn = 'idle';
  $('panel-title').textContent = `🌙 Day ${G.day} is done`;
  $('panel-body').innerHTML = `
    <div class="total-line"><span>${G.caughtToday} fish landed · ${quests}/3 quests</span><span>Day's worth ${dayWorth()} 🪙</span></div>
    <p class="empty-note">The shopkeeper counts the bucket by lantern light${sold ? ` and pays ${sold} coins` : ''}. Purse: ${G.coins} coins.
    ${G.caughtToday >= 8 ? 'A fine day on the water. 🎣' : 'Tomorrow the lake resets its mood — dawn fish bite first.'}</p>
    <button id="btn-next-day" class="primary">Sleep, then fish day ${G.day + 1} 🌅</button>`;
  $('panel').hidden = false;
  $('btn-next-day').onclick = () => {
    G.day++; G.dayT = 0.02; G.caughtToday = 0; G.worthToday = 0; G.rareToday = 0;
    G.questsDone = {}; G.bucket = [];
    closePanel();
    G.mode = 'idle';
    stockAmbient();
    toast(`Day ${G.day} — dawn on ${G.spot.name}.`);
    prompt('Hold <b>Space</b> or press-and-hold the water to cast.');
    save(); refreshHud();
  };
  save(); refreshHud();
}

// ---------- particles ----------
function splash(x, n) {
  for (let i = 0; i < n; i++) {
    G.particles.push({
      x: x + rand(-16, 16), y: WATER_Y + 2,
      vx: rand(-46, 46), vy: rand(-150, -40),
      r: rand(1.6, 3.6), age: 0, life: rand(0.4, 0.8), colour: 'rgba(240,250,255,0.95)',
    });
  }
  G.ripples.push({ x, age: 0 });
}

// ---------- input ----------
function pressDown() {
  initAudio();
  if (G.mode === 'idle') startCharge();
  else if (G.mode === 'waiting' || G.mode === 'bite') strike();
  else if (G.mode === 'fight') G.reeling = true;
}
function pressUp() {
  if (G.mode === 'charging') releaseCast();
  G.reeling = false;
}
const scene = $('scene');
scene.addEventListener('mousedown', (e) => { G.holding = true; pressDown(); e.preventDefault(); });
window.addEventListener('mouseup', () => { if (G.holding) { G.holding = false; pressUp(); } });
scene.addEventListener('touchstart', (e) => { G.holding = true; pressDown(); e.preventDefault(); }, { passive: false });
window.addEventListener('touchend', () => { if (G.holding) { G.holding = false; pressUp(); } });
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  initAudio();
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'enter') {
    if (G.mode === 'title') startGame();
    else if (G.mode === 'caught') keepCatch();
    else pressDown();
    e.preventDefault();
  }
  else if (k === 'arrowleft' || k === 'a') G.steer = -1;
  else if (k === 'arrowright' || k === 'd') G.steer = 1;
  else if (k === '1' || k === '2' || k === '3') setSpot(SPOTS[Number(k) - 1].id);
  else if (k === 'l') openPanel('log');
  else if (k === 'b') openPanel('shop');
  else if (k === 'h') openPanel('help');
  else if (k === 'm') $('btn-mute').textContent = toggleMute() ? '🔇' : '🔊';
  else if (k === 'escape') closePanel();
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === ' ') pressUp();
  if ((k === 'arrowleft' || k === 'a') && G.steer === -1) G.steer = 0;
  if ((k === 'arrowright' || k === 'd') && G.steer === 1) G.steer = 0;
});
function keepCatch() {
  $('catch-card').hidden = true;
  endCast('In the bucket 🧺 — hold <b>Space</b> to cast again, or open the <b>Shop (B)</b> to sell.');
}
$('btn-keep').onclick = () => { initAudio(); keepCatch(); };
$('btn-log').onclick = () => { initAudio(); openPanel('log'); };
$('btn-shop').onclick = () => { initAudio(); openPanel('shop'); };
$('btn-help').onclick = () => { initAudio(); openPanel('help'); };
$('btn-close-panel').onclick = closePanel;
$('btn-mute').onclick = () => { initAudio(); $('btn-mute').textContent = toggleMute() ? '🔇' : '🔊'; };
$('btn-start').onclick = () => { initAudio(); startGame(); };
function startGame() {
  $('title-card').hidden = true;
  if (G.mode === 'title') G.mode = 'idle';
  prompt('Hold <b>Space</b> or press-and-hold the water to charge your cast, release to throw.');
  refreshHud();
}

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  G.time += dt;
  const playing = !['title', 'panel', 'caught'].includes(G.mode);
  if (playing && !SHOT) {
    G.dayT += dt / DAY_SECONDS;
    if (G.dayT >= 1) { G.dayT = 1; endDay(); }
  }
  for (const f of G.ambient) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1260) f.dir = -1;
    if (f.x < 380) f.dir = 1;
  }
  G.ripples = G.ripples.filter((r) => (r.age += dt) < 1.6);
  for (const p of G.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; }
  G.particles = G.particles.filter((p) => p.age < p.life);

  if (G.mode === 'charging') {
    G.power += G.powerDir * dt * 0.85;
    if (G.power >= 1) { G.power = 1; G.powerDir = -1; }
    if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
    $('power-fill').style.width = `${G.power * 100}%`;
    G.rodBend = -0.25 - G.power * 0.55;
    G.lineTo = { x: G.rodTip.x + 6, y: G.rodTip.y + 26 };
  } else if (G.mode === 'casting') {
    const b = G.bobber;
    b.t += dt;
    b.x += b.vx * dt;
    b.vy += 780 * dt;
    b.y += b.vy * dt;
    G.rodBend += (0.15 - G.rodBend) * dt * 6;
    G.lineTo = { x: b.x, y: b.y };
    if (b.y >= WATER_Y && b.vy > 0) landBobber();
  } else if (G.mode === 'waiting') {
    const b = G.bobber;
    b.y = WATER_Y + 3 + Math.sin(G.time * 2.6) * 2.4;
    G.lineTo = { x: b.x, y: b.y - 12 };
    G.rodBend += (0.12 - G.rodBend) * dt * 4;
    G.nibbleTimer -= dt;
    G.waitTimer -= dt;
    if (G.nibbleTimer <= 0 && G.waitTimer > 0.7) {
      G.nibbleTimer = rand(1.1, 2.3);
      b.y += 7;
      G.ripples.push({ x: b.x, age: 0 });
      sfx.nibble();
      // the biter circles under the bobber
      const sp = G.biter;
      G.ambient[0] = { sp, x: b.x - 70, y: WATER_Y + 52 + sp.depth * 190, dir: 1, len: 74 + sp.fight * 8, speed: 22, phase: 1 };
    }
    if (G.waitTimer <= 0) startBite();
  } else if (G.mode === 'bite') {
    G.biteTimer -= dt;
    if (G.bobber) G.bobber.y = WATER_Y + 13 + Math.sin(G.time * 18) * 2;
    G.lineTo = G.bobber ? { x: G.bobber.x, y: G.bobber.y - 12 } : null;
    if (G.biteTimer <= 0) {
      toast('It spat the hook — strike faster on the !');
      sfx.escape();
      endCast('Hold <b>Space</b> or press-and-hold the water to cast again.');
    }
  } else if (G.mode === 'fight') {
    updateFight(dt);
  } else {
    G.rodBend += (0 - G.rodBend) * dt * 3;
    if (G.mode === 'idle' || G.mode === 'title') {
      G.lineTo = { x: G.rodTip.x + 4, y: G.rodTip.y + 34 + Math.sin(G.time * 1.8) * 3 };
    }
  }
  drawScene(scene.getContext('2d'), G);
  if (playing && Math.floor(G.time * 2) !== Math.floor((G.time - dt) * 2)) refreshHud();
  requestAnimationFrame(frame);
}

// ---------- screenshot staging (?shot=cover|wait|catch|ledger) ----------
// Real game states, arranged deterministically so the maker can photograph
// the game at its most complete. Normal play never passes ?shot.
function stageShot() {
  $('title-card').hidden = true;
  G.coins = 86;
  G.gear = { rod: 1, line: 1, lure: 1 };
  G.baitStock = { worm: 9, moth: 6, shrimp: 4, lanternfly: 2 };
  const demo = [
    { speciesId: 'trout', name: 'Ember Trout', rarity: 1, kg: 1.42, value: 24, trophy: false, spot: 'Lantern Pier', phase: 'Dusk', day: 1 },
    { speciesId: 'pike', name: 'Lantern Pike', rarity: 1, kg: 2.86, value: 31, trophy: false, spot: 'Lantern Pier', phase: 'Dusk', day: 1 },
    { speciesId: 'koi', name: 'Paper Koi', rarity: 2, kg: 1.95, value: 52, trophy: true, spot: 'Reed Shallows', phase: 'Dawn', day: 1 },
    { speciesId: 'perch', name: 'Reed Perch', rarity: 0, kg: 0.64, value: 7, trophy: false, spot: 'Reed Shallows', phase: 'Daytime', day: 1 },
    { speciesId: 'dace', name: 'Silver Dace', rarity: 0, kg: 0.38, value: 6, trophy: false, spot: 'Lantern Pier', phase: 'Dawn', day: 1 },
    { speciesId: 'catfish', name: 'Mudwhisker', rarity: 1, kg: 2.1, value: 19, trophy: false, spot: 'Moonpool Hollow', phase: 'Night', day: 1 },
  ];
  G.bucket = demo.slice(0, 4);
  G.log = [...demo];
  G.caughtToday = 6; G.worthToday = 139; G.rareToday = 1;
  G.questsDone = { count: true, earn: true };
  for (const c of demo) { G.collection[c.speciesId] = 1; G.bestKg[c.speciesId] = c.kg; }

  if (SHOT === 'cover') {
    // Dusk fight: a Sunbass leaping on the line, HUD counting the day.
    G.dayT = 0.66; G.spot = SPOTS[1]; G.bait = BAITS[2]; G.baitIcon = BAITS[2].icon;
    stockAmbient();
    const sp = SPECIES.find((s) => s.id === 'sunbass');
    G.mode = 'fight';
    G.fight = { dist: 0.34, tension: 0.62, stamina: 0.55 };
    G.hooked = { sp, x: 800, y: WATER_Y - 34, len: 218, dir: -1, vy: 0 };
    G.surging = true; G.runDir = -1; G.reeling = false;
    G.bobber = { x: 800, y: WATER_Y };
    G.lineTo = { x: 695, y: WATER_Y - 34 };
    G.rodBend = 0.78;
    $('fight-ui').hidden = false;
    $('fight-name').textContent = '✨ Something rare is on!';
    $('tension-fill').style.width = '62%';
    $('distance-fill').style.width = '34%';
    $('stamina-fill').style.width = '55%';
    $('tension-word').textContent = 'steady';
    $('distance-word').textContent = 'close';
    $('surge-word').textContent = '⚡ surging ◀ — ease off!';
    prompt('Hold to reel. Release through its surges!');
    splash(800, 18);
  } else if (SHOT === 'wait') {
    G.dayT = 0.1; G.spot = SPOTS[0]; G.bait = BAITS[1]; G.baitIcon = BAITS[1].icon;
    stockAmbient();
    G.mode = 'waiting';
    G.bobber = { x: 880, y: WATER_Y + 3 };
    G.castDist = 0.6;
    G.biter = SPECIES.find((s) => s.id === 'koi');
    G.ambient[0] = { sp: G.biter, x: 806, y: WATER_Y + 118, dir: 1, len: 118, speed: 0, phase: 1 };
    G.waitTimer = 999; G.nibbleTimer = 999;
    G.ripples.push({ x: 880, age: 0.3 }, { x: 880, age: 0.75 });
    prompt('Watch the bobber… nibbles tease, strike on the <b>!</b>');
  } else if (SHOT === 'catch') {
    G.dayT = 0.86; G.spot = SPOTS[2]; G.bait = BAITS[3]; G.baitIcon = BAITS[3].icon;
    stockAmbient();
    G.mode = 'idle';
    const sp = SPECIES.find((s) => s.id === 'mooncarp');
    G.hooked = { sp };
    G.caughtToday = 6;
    landFishShot(sp);
  } else if (SHOT === 'ledger') {
    G.dayT = 0.72; G.spot = SPOTS[1];
    stockAmbient();
    G.mode = 'idle';
    openPanel('shop');
  }
  refreshHud();
}
function landFishShot(sp) {
  // Show the catch card for a Mooncarp without touching the counters twice.
  $('catch-kicker').textContent = '🏆 Trophy catch!';
  $('catch-name').textContent = sp.name;
  $('catch-name').className = `rarity-${sp.rarity}`;
  $('catch-meta').textContent = '4.62 kg · Legendary · worth 214 coins';
  $('catch-note').textContent = 'Catch #7 today · bucket now worth 321 coins';
  const fc = $('catch-fish').getContext('2d');
  fc.clearRect(0, 0, 420, 190);
  drawFish(fc, sp, 210, 98, 282, 1, 1.2);
  $('catch-card').hidden = false;
  G.mode = 'caught';
}

load();
stockAmbient();
if (SHOT) stageShot();
else { $('title-card').hidden = false; refreshHud(); }
requestAnimationFrame(frame);
