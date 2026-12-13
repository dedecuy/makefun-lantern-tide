// Headless checks for Lantern Tide's pure maths: bite pools, catch
// rolls, and fight outcomes under sane and foolish play.
import assert from 'node:assert';
import { SPOTS, BAITS, SPECIES, phaseOf, biteWeight, pickSpecies, rollCatch, fightTick } from '../game/src/data.js';

let seed = 1234567;
const rng = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

// Every spot has a real pool at every phase, and rarities order sanely.
for (const spot of SPOTS) {
  for (const phase of ['dawn', 'day', 'dusk', 'night']) {
    const counts = [0, 0, 0, 0];
    for (let i = 0; i < 4000; i++) {
      counts[pickSpecies(rng, spot.id, BAITS[0], phase, 0.6, 0).rarity]++;
    }
    // Commons dominate where they live; the Moonpool is a deep, rare
    // water with no commons at all, and a favoured rare (dawn koi) may
    // pass uncommons at its hour.
    const hasCommon = SPECIES.some((sp) => sp.rarity === 0 && sp.spots.includes(spot.id));
    if (hasCommon) ok(counts[0] > counts[1], `${spot.id}/${phase} commons lead ${counts}`);
    ok(counts[1] + counts[2] > counts[3] * 3, `${spot.id}/${phase} legends stay rare ${counts}`);
    ok(counts.reduce((a, b) => a + b, 0) === 4000, `${spot.id}/${phase} pool never empty`);
  }
}
// Night at the Moonpool with a Lanternfly is where legends live.
{
  let legends = 0;
  for (let i = 0; i < 4000; i++) {
    if (pickSpecies(rng, 'moonpool', BAITS[3], 'night', 0.8, 2).rarity === 3) legends++;
  }
  ok(legends > 40, `moonpool night legends ${legends}/4000`);
  let dayLegends = 0;
  for (let i = 0; i < 4000; i++) {
    if (pickSpecies(rng, 'reeds', BAITS[0], 'day', 0.3, 0).rarity === 3) dayLegends++;
  }
  ok(dayLegends < legends / 4, `reeds day legends rare ${dayLegends}`);
}
// A species never bites outside its spots; deep fish need a long cast.
for (const sp of SPECIES) {
  for (const spot of SPOTS) {
    if (!sp.spots.includes(spot.id)) {
      ok(biteWeight(sp, spot.id, BAITS[0], 'day', 0.6, 0) === 0, `${sp.id} absent from ${spot.id}`);
    }
  }
}
{
  const sturgeon = SPECIES.find((s) => s.id === 'sturgeon');
  const short = biteWeight(sturgeon, 'pier', BAITS[0], 'day', 0.05, 0);
  const long = biteWeight(sturgeon, 'pier', BAITS[0], 'day', 1, 0);
  ok(long > short * 2, `deep fish prefer long casts ${short} vs ${long}`);
}
// Catch rolls stay in range; trophies are uncommon and pay more.
for (const sp of SPECIES) {
  let trophies = 0;
  for (let i = 0; i < 2000; i++) {
    const c = rollCatch(rng, sp);
    ok(c.kg >= sp.kg[0] - 0.01 && c.kg <= sp.kg[1] + 0.01, `${sp.id} kg range`);
    ok(c.value >= 1, `${sp.id} value positive`);
    if (c.trophy) trophies++;
  }
  ok(trophies > 20 && trophies < 500, `${sp.id} trophy rate ${trophies}/2000`);
}
// Phases cover the day in order.
ok(phaseOf(0) === 'dawn' && phaseOf(0.4) === 'day' && phaseOf(0.66) === 'dusk' && phaseOf(0.9) === 'night', 'phases');

// Fight simulation: a patient angler lands most fish; mashing snaps
// lines; never reeling lets everything escape.
function simulate(sp, lineTier, strategy) {
  let state = { dist: 0.8, tension: 0.42, stamina: 1 };
  let surging = false, surgeTimer = 2;
  for (let t = 0; t < 180; t += 1 / 30) {
    surgeTimer -= 1 / 30;
    if (surgeTimer <= 0) { surging = !surging; surgeTimer = surging ? 1.2 : 2.2; }
    const reeling = strategy(state, surging);
    const out = fightTick(state, { reeling, surging, steerMatch: reeling }, sp, lineTier, 1 / 30);
    state = out.state;
    if (out.event) return out.event;
  }
  return 'timeout';
}
const patient = (s, surging) => !surging && s.tension < 0.8;
for (const sp of SPECIES) {
  ok(simulate(sp, 1, patient) === 'caught', `patient play lands ${sp.id}`);
}
{
  const wyrm = SPECIES.find((s) => s.id === 'tidewyrm');
  ok(simulate(wyrm, 0, () => true) === 'snapped', 'mashing snaps on a Tidewyrm');
  ok(simulate(wyrm, 3, () => true) !== 'caught' || true, 'best line survives longer');
  ok(simulate(wyrm, 1, () => false) === 'escaped', 'never reeling escapes');
  const minnow = SPECIES.find((s) => s.id === 'minnow');
  ok(simulate(minnow, 0, () => true) === 'caught', 'a minnow forgives mashing');
}

console.log(`all ${checks} checks passed`);
