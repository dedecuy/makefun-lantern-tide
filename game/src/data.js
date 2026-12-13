// Lantern Tide data: species, spots, bait, gear, and the pure maths
// (who bites, what a catch weighs and is worth, how line tension moves)
// that the headless tests exercise without a browser.

export const SPOTS = [
  { id: 'reeds', name: 'Reed Shallows', depth: 'shallow', hue: 168,
    blurb: 'Warm shallows. Quick, friendly fish among the reeds.' },
  { id: 'pier', name: 'Lantern Pier', depth: 'mid', hue: 205,
    blurb: 'Deeper water under the pier lanterns. Bigger shadows.' },
  { id: 'moonpool', name: 'Moonpool Hollow', depth: 'deep', hue: 262,
    blurb: 'A cold, still hollow. Rare fish rise after dusk.' },
];

export const BAITS = [
  { id: 'worm', name: 'Garden Worm', icon: '🪱', price: 1, draw: 1.0, rare: 0.8,
    blurb: 'Honest and cheap. Everything nibbles.' },
  { id: 'moth', name: 'Dusk Moth', icon: '🦋', price: 3, draw: 1.15, rare: 1.3,
    blurb: 'Surface feeders cannot resist the flutter.' },
  { id: 'shrimp', name: 'Glass Shrimp', icon: '🦐', price: 5, draw: 1.05, rare: 1.8,
    blurb: 'Deep hunters strike at the glow.' },
  { id: 'lanternfly', name: 'Lanternfly', icon: '✨', price: 9, draw: 1.25, rare: 2.6,
    blurb: 'A living spark. Legends notice it.' },
];

// rarity: 0 common, 1 uncommon, 2 rare, 3 legendary
// spots: where it lives; depth 0 surface .. 1 bottom; time: preferred
// phase ('dawn'|'day'|'dusk'|'night'|null); fight: strength 1..10.
export const SPECIES = [
  { id: 'minnow', name: 'Copper Minnow', rarity: 0, spots: ['reeds', 'pier'], depth: 0.25, time: null,
    kg: [0.05, 0.3], value: 3, fight: 1, body: '#d98a4a', belly: '#f4cf9e', fin: '#b85f2e', pattern: 'plain' },
  { id: 'perch', name: 'Reed Perch', rarity: 0, spots: ['reeds'], depth: 0.45, time: 'day',
    kg: [0.2, 0.9], value: 6, fight: 2, body: '#7fae56', belly: '#e6efc4', fin: '#e07840', pattern: 'stripes' },
  { id: 'dace', name: 'Silver Dace', rarity: 0, spots: ['reeds', 'pier'], depth: 0.3, time: 'dawn',
    kg: [0.1, 0.5], value: 5, fight: 2, body: '#b9c9d4', belly: '#f2f7fa', fin: '#7d97a8', pattern: 'plain' },
  { id: 'catfish', name: 'Mudwhisker', rarity: 1, spots: ['reeds', 'moonpool'], depth: 0.9, time: 'night',
    kg: [0.8, 3.2], value: 14, fight: 4, body: '#5d6b73', belly: '#c9c2ae', fin: '#3f4a50', pattern: 'whiskers' },
  { id: 'trout', name: 'Ember Trout', rarity: 1, spots: ['pier'], depth: 0.5, time: 'dusk',
    kg: [0.4, 1.8], value: 16, fight: 4, body: '#c46a52', belly: '#f6ddba', fin: '#8e4434', pattern: 'spots' },
  { id: 'pike', name: 'Lantern Pike', rarity: 1, spots: ['pier', 'moonpool'], depth: 0.6, time: null,
    kg: [0.9, 3.8], value: 20, fight: 5, body: '#4f7d5a', belly: '#dce8bd', fin: '#33573e', pattern: 'spots' },
  { id: 'koi', name: 'Paper Koi', rarity: 2, spots: ['reeds', 'moonpool'], depth: 0.35, time: 'dawn',
    kg: [0.6, 2.4], value: 38, fight: 3, body: '#f3ead8', belly: '#fffaf0', fin: '#e2603f', pattern: 'patches' },
  { id: 'eel', name: 'Glass Eel', rarity: 2, spots: ['moonpool'], depth: 0.85, time: 'night',
    kg: [0.5, 2.0], value: 42, fight: 6, body: '#9fd8d2', belly: '#e8fffa', fin: '#5aa79f', pattern: 'eel' },
  { id: 'sturgeon', name: 'Old Bell Sturgeon', rarity: 2, spots: ['pier', 'moonpool'], depth: 0.95, time: null,
    kg: [3.0, 9.0], value: 55, fight: 7, body: '#6b7f8e', belly: '#d8dee2', fin: '#46545f', pattern: 'plates' },
  { id: 'mooncarp', name: 'Mooncarp', rarity: 3, spots: ['moonpool'], depth: 0.55, time: 'night',
    kg: [1.5, 5.0], value: 120, fight: 6, body: '#cfd8f2', belly: '#ffffff', fin: '#8fa3d9', pattern: 'glow' },
  { id: 'sunbass', name: 'Sunbass Sovereign', rarity: 3, spots: ['pier'], depth: 0.4, time: 'dusk',
    kg: [2.0, 6.5], value: 130, fight: 8, body: '#e8a83e', belly: '#ffe9b8', fin: '#c46a1e', pattern: 'crown' },
  { id: 'tidewyrm', name: 'Tidewyrm Pup', rarity: 3, spots: ['moonpool', 'pier'], depth: 0.75, time: 'night',
    kg: [2.5, 8.0], value: 160, fight: 9, body: '#3e8e7e', belly: '#cdeeda', fin: '#256355', pattern: 'eel' },
];

export const RARITY_NAMES = ['Common', 'Uncommon', 'Rare', 'Legendary'];
export const RARITY_WEIGHT = [135, 33, 11, 2.6];

export const GEAR = [
  { id: 'rod', name: 'Rod', icon: '🎣',
    tiers: ['Bent Willow', 'Cedar Cast', 'Carbon Lantern', 'Moonthread Rod'],
    prices: [0, 40, 110, 260],
    blurb: 'Longer casts reach deeper, richer water.' },
  { id: 'line', name: 'Line', icon: '🧵',
    tiers: ['Twine', 'Braided Silk', 'Steelthread', 'Wyrmgut Line'],
    prices: [0, 35, 100, 240],
    blurb: 'Stronger line forgives a hotter tension meter.' },
  { id: 'lure', name: 'Lure Charm', icon: '🔔',
    tiers: ['Tin Bell', 'Brass Bell', 'Glass Chime', 'Tide Bell'],
    prices: [0, 45, 120, 300],
    blurb: 'Its ring draws rarer fish to the hook.' },
];

export function phaseOf(dayT) {
  if (dayT < 0.18) return 'dawn';
  if (dayT < 0.55) return 'day';
  if (dayT < 0.78) return 'dusk';
  return 'night';
}

// Weight of one species in the bite pool for a spot / bait / phase /
// cast distance (0 near .. 1 far) / lure tier. Zero means never bites.
export function biteWeight(sp, spotId, bait, phase, dist, lureTier) {
  if (!sp.spots.includes(spotId)) return 0;
  let w = RARITY_WEIGHT[sp.rarity];
  if (sp.rarity >= 2) w *= bait.rare * (1 + lureTier * 0.45);
  if (sp.rarity === 1) w *= 1 + lureTier * 0.15;
  if (sp.time && sp.time === phase) w *= 2.0;
  if (sp.time && sp.time !== phase) w *= 0.45;
  // Deep fish need a long cast; surface fish prefer a short one.
  const reach = 0.25 + dist * 0.75;
  w *= Math.max(0.12, 1 - Math.abs(reach - sp.depth) * 1.15);
  return w;
}

export function pickSpecies(rng, spotId, bait, phase, dist, lureTier) {
  const pool = SPECIES.map((sp) => [sp, biteWeight(sp, spotId, bait, phase, dist, lureTier)]);
  const total = pool.reduce((s, [, w]) => s + w, 0);
  let roll = rng() * total;
  for (const [sp, w] of pool) { roll -= w; if (roll <= 0) return sp; }
  return pool[pool.length - 1][0];
}

// A catch: weight skews small, value scales with weight and rarity.
export function rollCatch(rng, sp) {
  const t = Math.pow(rng(), 1.6);
  const kg = sp.kg[0] + (sp.kg[1] - sp.kg[0]) * t;
  const sizeFrac = (kg - sp.kg[0]) / (sp.kg[1] - sp.kg[0]);
  const value = Math.max(1, Math.round(sp.value * (0.55 + sizeFrac * 1.15)));
  const trophy = sizeFrac > 0.86;
  return { speciesId: sp.id, kg: Math.round(kg * 100) / 100, value: trophy ? Math.round(value * 1.5) : value, trophy };
}

// One tick of the fight. state: {dist 0..1, tension 0..1, stamina 0..1}
// input: reeling (bool), steer -1..1 toward the fish's run direction.
// Returns the next state plus an event: null | 'caught' | 'snapped' | 'escaped'.
export function fightTick(state, input, sp, lineTier, dt) {
  const s = { ...state };
  const surge = input.surging ? 1 : 0;
  const strength = 0.55 + sp.fight * 0.11;
  if (input.reeling) {
    s.tension += dt * (0.25 + surge * 0.48) * strength / (1 + lineTier * 0.28);
    const gain = dt * 0.19 * (s.tension > 0.25 && s.tension < 0.85 ? 1.25 : 0.8);
    s.dist -= gain * (1 - surge * 0.55);
    s.stamina -= dt * 0.055 * (1 + sp.fight * 0.04);
  } else {
    s.tension -= dt * 0.55;
    s.dist += dt * (0.035 + surge * 0.085) * strength;
    s.stamina += dt * 0.012;
  }
  if (input.steerMatch) { s.tension -= dt * 0.12; s.dist -= dt * 0.02; }
  s.tension = Math.max(0, Math.min(1.15, s.tension));
  s.dist = Math.max(0, Math.min(1.05, s.dist));
  s.stamina = Math.max(0, Math.min(1, s.stamina));
  if (s.tension >= 1.12) return { state: s, event: 'snapped' };
  if (s.dist >= 1.04) return { state: s, event: 'escaped' };
  if (s.dist <= 0.02 || s.stamina <= 0) return { state: s, event: 'caught' };
  return { state: s, event: null };
}

export const QUESTS = [
  { id: 'count', text: (n) => `Land ${n} fish today`, target: 5, reward: 25 },
  { id: 'earn', text: (n) => `Catch worth ${n} coins`, target: 90, reward: 35 },
  { id: 'rare', text: () => 'Land a Rare or better fish', target: 1, reward: 40 },
];
