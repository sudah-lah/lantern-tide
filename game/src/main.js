// LANTERN TIDE bootstrap: canvas, fixed-step loop, screenshot scenes.

import { World } from './world.js';
import { SoundBank } from './audio.js';
import { attachInput } from './input.js';
import { drawScene } from './render.js';
import { applyShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = params.get('seed') || 'moonmere-' + Math.floor(Math.random() * 1e9);

const sound = new SoundBank();
const world = new World(seed, sound);
const held = attachInput(canvas, world, sound);

const shot = params.get('shot');
if (shot) applyShotScene(world, shot);

// Exposed for playtests and screenshot tooling; not used by the game itself.
window.__lanternTide = world;

let last = performance.now();
let accumulator = 0;
const STEP = 1 / 60;

function frame(now) {
  accumulator += Math.min(0.1, (now - last) / 1000);
  last = now;
  while (accumulator >= STEP) {
    world.update(STEP, held);
    accumulator -= STEP;
  }
  drawScene(ctx, world);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
