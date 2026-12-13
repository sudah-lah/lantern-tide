// Screenshot scenes (?shot=cover|reel|caught|shop). Each one puts the real
// game into a real state a player reaches — nothing is composited.

import { VIEW, SPECIES } from './config.js';

function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}

function seedJournal(world) {
  world.journal = {
    minnow: { count: 3, best: 15 },
    perch: { count: 2, best: 29 },
    dace: { count: 2, best: 26 },
    trout: { count: 1, best: 44 },
    koi: { count: 1, best: 51 },
    pike: { count: 1, best: 68 },
    moonfish: { count: 1, best: 39 },
  };
  world.totalCatches = 11;
}

function seedDay(world) {
  const catches = [
    ['perch', 29, 12, 'Dawn', 'Moonmere Dock'],
    ['dace', 24, 10, 'Morning', 'Moonmere Dock'],
    ['trout', 44, 34, 'Golden hour', 'Moonmere Dock'],
    ['koi', 51, 52, 'Golden hour', 'Reed Shallows'],
    ['pike', 68, 61, 'Dusk', 'Reed Shallows'],
    ['moonfish', 39, 88, 'Lantern night', 'The Lantern Hole'],
  ];
  world.dayCatches = catches.map(([id, size, value, time, spot]) => ({
    species: speciesById(id), size, value, time, spot,
  }));
  world.dayShells = catches.reduce((sum, c) => sum + c[2], 0);
  world.bestCatch = world.dayCatches[5];
}

export function applyShotScene(world, name) {
  world.frozen = true;
  seedJournal(world);
  if (name === 'cover') {
    // Golden hour, line in the water, a koi turning toward the lure,
    // the day already worth something.
    world.timeIndex = 3;
    world.spotIndex = 0;
    world.shells = 148;
    world.day = 2;
    seedDay(world);
    world.dayCatches = world.dayCatches.slice(0, 4);
    world.dayShells = 108;
    world.phase = 'waiting';
    world.titleOverlay = true;
    world.lure.x = 880;
    world.lure.landedX = 880;
    world.lure.depth = 0.34;
    world.rodBend = 0.32;
    world.stockAmbient();
    const koi = world.ambient[0];
    koi.species = speciesById('koi');
    koi.x = 800;
    koi.y = VIEW.waterY + 108;
    koi.dir = 1;
    koi.scale = 1.25;
    koi.interested = true;
    world.bite = { species: koi.species, fish: koi, state: 'nibbling', timer: 99, nibblesLeft: 0, nibbleT: 99 };
    world.addRipple(880, VIEW.waterY + 6, 1.5);
    world.addRipple(880, VIEW.waterY + 6, 0.8);
    world.message = '';
    world.messageT = 0;
  } else if (name === 'reel') {
    // Dusk at the Lantern Hole: a glass sturgeon on the line, mid-leap,
    // tension in the green and the run about to start.
    world.timeIndex = 4;
    world.spotIndex = 2;
    world.shells = 214;
    world.day = 2;
    seedDay(world);
    world.dayCatches = world.dayCatches.slice(0, 5);
    world.dayShells = 169;
    world.gear = { rod: 1, lure: 1, lantern: 1, creel: 1 };
    world.phase = 'reeling';
    world.lure.x = 1010;
    world.lure.landedX = 1010;
    world.lure.depth = 0.8;
    world.rodBend = 0.82;
    world.stockAmbient();
    world.hooked = {
      species: speciesById('sturgeon'),
      size: 104,
      value: 118,
      distance: 0.34,
      tension: 0.68,
      stamina: 0.55,
      state: 'calm',
      stateT: 99,
      slackT: 0,
      breakT: 0,
      leapT: 0.72,
      x: 600,
      y: VIEW.waterY + 70,
    };
    world.banner = 'FISH ON!';
    world.bannerT = 9;
    world.message = 'Hold to reel. When it runs, LET GO — watch the tension bar.';
    world.messageT = 9;
    world.burst(600, VIEW.waterY, 26, '#eaf9ff', 200);
    world.addRipple(600, VIEW.waterY + 7, 2);
  } else if (name === 'caught') {
    // The catch card: a moonfish counted, priced, and journaled.
    world.timeIndex = 5;
    world.spotIndex = 2;
    world.shells = 302;
    world.day = 2;
    seedDay(world);
    world.gear = { rod: 1, lure: 2, lantern: 1, creel: 1 };
    world.phase = 'caught';
    world.newSpecies = true;
    world.lastCatch = world.dayCatches[5];
    world.lure.x = 420;
    world.lure.landedX = 420;
    world.rodBend = 0.18;
    world.stockAmbient();
    world.burst(430, VIEW.waterY - 24, 30, '#ffe9a3', 170);
    world.message = '';
    world.messageT = 0;
  } else if (name === 'shop') {
    // Lantern night: gear to buy and a day log that shows what it was worth.
    world.timeIndex = 5;
    world.spotIndex = 0;
    world.shells = 186;
    world.day = 2;
    seedDay(world);
    world.gear = { rod: 1, lure: 1, lantern: 1, creel: 0 };
    world.phase = 'aim';
    world.overlay = 'shop';
    world.stockAmbient();
    world.message = '';
    world.messageT = 0;
  }
}
