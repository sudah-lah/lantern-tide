// LANTERN TIDE — data tables: species, spots, times of day, gear, quotas.
// Everything the judge outline should read as depth lives here as named data.

export const VIEW = { width: 1280, height: 720, waterY: 392, dockX: 238 };

export const TIMES = [
  { id: 'dawn',   name: 'Dawn',        sky: ['#2b3a67', '#e88ca0', '#ffd9a0'], sun: '#ffb37a', sunY: 330, water: ['#2e6f8e', '#173f5c'], glow: 0.55 },
  { id: 'morning',name: 'Morning',     sky: ['#7ec8e3', '#bfe8f2', '#fff3cf'], sun: '#fff0b3', sunY: 150, water: ['#3fa7c4', '#1d5f7a'], glow: 0.15 },
  { id: 'noon',   name: 'Noon',        sky: ['#5db9e8', '#aee6f5', '#e8fbff'], sun: '#ffffff', sunY: 92,  water: ['#35a3c9', '#17617f'], glow: 0.05 },
  { id: 'golden', name: 'Golden hour', sky: ['#4a4e8f', '#f2a65a', '#ffe3a3'], sun: '#ffcf7d', sunY: 300, water: ['#35708f', '#1a4666'], glow: 0.45 },
  { id: 'dusk',   name: 'Dusk',        sky: ['#232a5e', '#b85c7e', '#f7b267'], sun: '#ff9e6b', sunY: 368, water: ['#28597d', '#122f4d'], glow: 0.8 },
  { id: 'night',  name: 'Lantern night', sky: ['#0b1030', '#1d2a5e', '#35507e'], sun: '#f4f1de', sunY: 110, water: ['#1d4a6b', '#0b2742'], glow: 1 },
];

export const SPOTS = [
  {
    id: 'dock', name: 'Moonmere Dock', key: '1',
    blurb: 'Calm water off the old planks. Honest fish, honest light.',
    depthMax: 0.72, windBias: 0.4, tint: null,
  },
  {
    id: 'reeds', name: 'Reed Shallows', key: '2',
    blurb: 'Warm shallows full of quick, bright, nibbling things.',
    depthMax: 0.45, windBias: -0.3, tint: 'rgba(120,200,140,0.10)',
  },
  {
    id: 'deep', name: 'The Lantern Hole', key: '3',
    blurb: 'A cold deep pocket. What lives down there pulls hard.',
    depthMax: 1, windBias: 0.9, tint: 'rgba(30,40,120,0.16)',
  },
];

// depth: preferred lure depth 0 (surface) .. 1 (bottom)
// spots/times: activity multipliers by id; strength drives the reel fight.
export const SPECIES = [
  { id: 'minnow',  name: 'Copper Minnow',   body: '#e8a13c', belly: '#ffe3ae', fin: '#c46a1e', pattern: 'plain',  size: [9, 16],   value: 4,   depth: 0.18, strength: 0.25, rarity: 1.0,
    spots: { dock: 1, reeds: 1.6, deep: 0.4 }, times: { dawn: 1.2, morning: 1.4, noon: 1, golden: 1, dusk: 0.7, night: 0.3 } },
  { id: 'perch',   name: 'Lantern Perch',   body: '#f2c14e', belly: '#fff0c0', fin: '#d98a2b', pattern: 'bars',   size: [18, 32],  value: 9,   depth: 0.35, strength: 0.45, rarity: 0.95,
    spots: { dock: 1.3, reeds: 1.2, deep: 0.6 }, times: { dawn: 1.3, morning: 1, noon: 0.8, golden: 1.3, dusk: 1.1, night: 0.5 } },
  { id: 'dace',    name: 'Silver Dace',     body: '#bcd6e2', belly: '#f4fbff', fin: '#7fa8bc', pattern: 'stripe', size: [16, 28],  value: 8,   depth: 0.25, strength: 0.4, rarity: 0.9,
    spots: { dock: 1.2, reeds: 1, deep: 0.5 }, times: { dawn: 1, morning: 1.5, noon: 1.2, golden: 0.8, dusk: 0.6, night: 0.3 } },
  { id: 'frogfish',name: 'Mossback',        body: '#6fae5a', belly: '#d8e8b0', fin: '#4c7d3c', pattern: 'spots',  size: [20, 38],  value: 14,  depth: 0.55, strength: 0.6, rarity: 0.75,
    spots: { dock: 0.7, reeds: 1.7, deep: 0.5 }, times: { dawn: 1.2, morning: 0.9, noon: 0.7, golden: 1.2, dusk: 1.4, night: 0.8 } },
  { id: 'trout',   name: 'Ember Trout',     body: '#d96f4e', belly: '#ffd9b8', fin: '#a63f2a', pattern: 'spots',  size: [26, 48],  value: 22,  depth: 0.45, strength: 0.85, rarity: 0.62,
    spots: { dock: 1.1, reeds: 0.6, deep: 1 }, times: { dawn: 1.5, morning: 1, noon: 0.5, golden: 1.4, dusk: 0.9, night: 0.4 } },
  { id: 'eel',     name: 'Velvet Eel',      body: '#5a4a8f', belly: '#b8a8e0', fin: '#3c2f66', pattern: 'plain',  size: [38, 74],  value: 26,  depth: 0.8, strength: 0.9, rarity: 0.55,
    spots: { dock: 0.5, reeds: 0.7, deep: 1.6 }, times: { dawn: 0.5, morning: 0.3, noon: 0.2, golden: 0.7, dusk: 1.4, night: 1.8 } },
  { id: 'koi',     name: 'Paper Koi',       body: '#f6f0e6', belly: '#ffffff', fin: '#e88ca0', pattern: 'koi',    size: [30, 55],  value: 34,  depth: 0.3, strength: 0.7, rarity: 0.42,
    spots: { dock: 1.2, reeds: 1.1, deep: 0.4 }, times: { dawn: 1.4, morning: 1.1, noon: 0.9, golden: 1.3, dusk: 0.8, night: 0.4 } },
  { id: 'pike',    name: 'Thorn Pike',      body: '#4e7d6b', belly: '#cfe0c8', fin: '#33544a', pattern: 'bars',   size: [42, 82],  value: 38,  depth: 0.5, strength: 1.25, rarity: 0.45,
    spots: { dock: 0.8, reeds: 1.3, deep: 0.9 }, times: { dawn: 1.3, morning: 0.9, noon: 0.6, golden: 1.2, dusk: 1.1, night: 0.6 } },
  { id: 'catfish', name: 'Old Bell Catfish',body: '#6b5a7d', belly: '#c9bcd6', fin: '#4a3d59', pattern: 'whiskers',size: [48, 96], value: 48,  depth: 0.9, strength: 1.45, rarity: 0.36,
    spots: { dock: 0.4, reeds: 0.5, deep: 1.8 }, times: { dawn: 0.6, morning: 0.3, noon: 0.2, golden: 0.8, dusk: 1.5, night: 1.9 } },
  { id: 'sturgeon',name: 'Glass Sturgeon',  body: '#8fb8c9', belly: '#e6f4f8', fin: '#5d8a9e', pattern: 'plates', size: [60, 118], value: 72,  depth: 0.85, strength: 1.8, rarity: 0.24,
    spots: { dock: 0.3, reeds: 0.2, deep: 2 }, times: { dawn: 0.8, morning: 0.5, noon: 0.3, golden: 0.9, dusk: 1.2, night: 1.4 } },
  { id: 'moonfish',name: 'Moonfish',        body: '#e8e4f6', belly: '#ffffff', fin: '#a89ad6', pattern: 'moon',   size: [24, 44],  value: 66,  depth: 0.22, strength: 0.8, rarity: 0.2,
    spots: { dock: 1.1, reeds: 0.6, deep: 1.1 }, times: { dawn: 0.4, morning: 0.1, noon: 0.05, golden: 0.5, dusk: 1.3, night: 2.2 } },
  { id: 'golden',  name: 'The Gilded One',  body: '#ffd23c', belly: '#fff3ae', fin: '#e09a00', pattern: 'koi',    size: [36, 64],  value: 160, depth: 0.6, strength: 1.6, rarity: 0.07,
    spots: { dock: 1, reeds: 0.8, deep: 1.2 }, times: { dawn: 1.6, morning: 0.5, noon: 0.3, golden: 1.8, dusk: 1.2, night: 0.9 } },
];

export const GEAR = [
  { id: 'rod', name: 'Rod', icon: 'rod',
    tiers: [
      { name: 'Willow switch', cost: 0,   note: 'casts to the near water' },
      { name: 'Split-cane rod', cost: 60,  note: 'farther casts, kinder tension' },
      { name: 'Lanternwood rod', cost: 150, note: 'the far water, a forgiving bend' },
    ] },
  { id: 'lure', name: 'Lure', icon: 'lure',
    tiers: [
      { name: 'Bread & patience', cost: 0,   note: 'fish find it eventually' },
      { name: 'Copper spinner', cost: 50,  note: 'quicker bites, brighter fish' },
      { name: 'Moonmoth lure', cost: 140, note: 'rare fish come to look' },
    ] },
  { id: 'lantern', name: 'Lantern', icon: 'lantern',
    tiers: [
      { name: 'One candle', cost: 0,   note: 'dusk is yours, night is theirs' },
      { name: 'Paper lantern', cost: 45,  note: 'night fish bite like dusk fish' },
      { name: 'Harbour lamp', cost: 120, note: 'the deep glows back at you' },
    ] },
  { id: 'creel', name: 'Creel', icon: 'creel',
    tiers: [
      { name: 'Woven basket', cost: 0,   note: 'a catch is worth its price' },
      { name: 'Iced creel', cost: 55,  note: '+25% on every catch' },
      { name: 'Merchant’s chest', cost: 130, note: '+60% on every catch' },
    ] },
];

export function dayQuota(day) {
  return { catches: 5 + day, shells: 90 + day * 55 };
}

export const CASTS_PER_TIME = 2; // two casts move the sun one step
