// LANTERN TIDE rendering: one canvas, painted in layers — sky, hills, water,
// fish, dock, fisher, line, then the interface that stays out of the water.

import { VIEW, TIMES, SPOTS, SPECIES, GEAR } from './config.js';
import { ROD_TIP } from './world.js';
import { clamp, lerp } from './random.js';

const W = VIEW.width;
const H = VIEW.height;
const WATER = VIEW.waterY;
const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  rr(ctx, x, y, w, h, 18);
  ctx.fillStyle = `rgba(13,26,43,${alpha})`;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,217,160,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}
function text(ctx, str, x, y, size, color = '#fff7e6', align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawScene(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const s = world.shake * 9;
    ctx.translate(Math.sin(world.time * 70) * s, Math.cos(world.time * 83) * s * 0.6);
  }
  drawSky(ctx, world);
  drawHills(ctx, world);
  drawWater(ctx, world);
  drawAmbientFish(ctx, world);
  drawReedsAndLanterns(ctx, world);
  drawDockAndFisher(ctx, world);
  drawLineAndLure(ctx, world);
  drawHookedFish(ctx, world);
  drawParticles(ctx, world);
  ctx.restore();

  drawHud(ctx, world);
  if (world.phase === 'reeling' && world.hooked) drawTensionMeter(ctx, world);
  if (world.phase === 'charging') drawPowerMeter(ctx, world);
  if ((world.phase === 'waiting' || world.phase === 'bite') && !world.titleOverlay) drawDepthMeter(ctx, world);
  drawBannerAndMessage(ctx, world);
  if (world.phase === 'caught' && world.lastCatch) drawCatchCard(ctx, world);
  if (world.overlay === 'shop') drawShop(ctx, world);
  if (world.overlay === 'log') drawLog(ctx, world);
  if (world.overlay === 'help') drawHelp(ctx, world);
  if (world.phase === 'dayend' && world.dayResult) drawDayEnd(ctx, world);
  if (world.phase === 'title' || world.titleOverlay) drawTitle(ctx, world);
  if (world.paused) {
    ctx.fillStyle = 'rgba(5,10,20,0.55)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'PAUSED', W / 2, H / 2 - 18, 54, '#ffe9a3', 'center', 900);
    text(ctx, 'P to return to the water', W / 2, H / 2 + 34, 22, '#dff6ff', 'center');
  }
}

function drawSky(ctx, world) {
  const t = world.timeOfDay;
  const grad = ctx.createLinearGradient(0, 0, 0, WATER);
  grad.addColorStop(0, t.sky[0]);
  grad.addColorStop(0.62, t.sky[1]);
  grad.addColorStop(1, t.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER + 2);

  // Stars come out as the lanterns take over.
  if (t.glow > 0.4) {
    ctx.fillStyle = `rgba(255,255,240,${(t.glow - 0.35) * 1.1})`;
    for (let i = 0; i < 90; i++) {
      const x = (i * 173.3) % W;
      const y = (i * 97.7) % 240;
      const tw = 0.6 + 0.4 * Math.sin(world.time * 2 + i);
      ctx.globalAlpha = tw;
      ctx.fillRect(x, y, 2.2, 2.2);
    }
    ctx.globalAlpha = 1;
  }

  // Sun or moon, with a halo.
  const sunX = 1010;
  const halo = ctx.createRadialGradient(sunX, t.sunY, 8, sunX, t.sunY, 190);
  halo.addColorStop(0, 'rgba(255,230,180,0.75)');
  halo.addColorStop(1, 'rgba(255,230,180,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, t.sunY - 200, 400, 400);
  ctx.beginPath();
  ctx.arc(sunX, t.sunY, t.id === 'night' ? 34 : 44, 0, Math.PI * 2);
  ctx.fillStyle = t.sun;
  ctx.fill();
  if (t.id === 'night') {
    ctx.beginPath();
    ctx.arc(sunX - 16, t.sunY - 8, 30, 0, Math.PI * 2);
    ctx.fillStyle = t.sky[1];
    ctx.fill();
  }

  // Drifting cloud bands.
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 310 + world.time * (4 + i)) % (W + 360)) - 180;
    const cy = 56 + i * 34;
    for (let j = 0; j < 4; j++) {
      ctx.beginPath();
      ctx.ellipse(cx + j * 52, cy + Math.sin(j * 2.1) * 7, 62 - j * 7, 15, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Birds heading home at the warm ends of the day.
  if (t.id === 'dawn' || t.id === 'golden' || t.id === 'dusk') {
    ctx.strokeStyle = 'rgba(30,34,64,0.75)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 5; i++) {
      const bx = 620 + i * 64 + Math.sin(world.time * 0.7 + i) * 18;
      const by = 104 + (i % 3) * 30 + Math.cos(world.time * 1.3 + i * 2) * 6;
      const flap = Math.sin(world.time * 7 + i * 1.7) * 6;
      ctx.beginPath();
      ctx.moveTo(bx - 13, by + flap);
      ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
      ctx.stroke();
    }
  }
}

function drawHills(ctx, world) {
  const t = world.timeOfDay;
  const layers = [
    { base: WATER - 66, amp: 74, color: 'rgba(58,74,120,0.55)', seed: 1.7 },
    { base: WATER - 26, amp: 52, color: 'rgba(38,62,84,0.8)', seed: 4.2 },
  ];
  for (const layer of layers) {
    ctx.beginPath();
    ctx.moveTo(0, WATER);
    for (let x = 0; x <= W; x += 16) {
      const y = layer.base - Math.abs(Math.sin(x * 0.004 + layer.seed)) * layer.amp
        - Math.sin(x * 0.013 + layer.seed * 2) * 12;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, WATER);
    ctx.closePath();
    ctx.fillStyle = layer.color;
    ctx.fill();
  }
  // Pine silhouettes on the far shore.
  ctx.fillStyle = 'rgba(20,40,52,0.9)';
  for (let i = 0; i < 26; i++) {
    const x = 430 + i * 34 + Math.sin(i * 7.3) * 9;
    const hgt = 30 + ((i * 37) % 26);
    const y = WATER - 14 - Math.abs(Math.sin(x * 0.004 + 4.2)) * 40;
    ctx.beginPath();
    ctx.moveTo(x, y - hgt);
    ctx.lineTo(x - 9, y);
    ctx.lineTo(x + 9, y);
    ctx.closePath();
    ctx.fill();
  }
  if (world.spot.id === 'deep') {
    // The Lantern Hole is marked by a ring of moored lanterns.
    for (let i = 0; i < 5; i++) {
      const x = 760 + i * 92;
      const y = WATER + 12 + Math.sin(world.time * 1.6 + i * 1.4) * 3;
      drawLantern(ctx, x, y, 0.8, t.glow);
    }
  }
}

function drawWater(ctx, world) {
  const t = world.timeOfDay;
  const grad = ctx.createLinearGradient(0, WATER, 0, H);
  grad.addColorStop(0, t.water[0]);
  grad.addColorStop(1, t.water[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER, W, H - WATER);
  if (world.spot.tint) {
    ctx.fillStyle = world.spot.tint;
    ctx.fillRect(0, WATER, W, H - WATER);
  }
  // Sun glitter path.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) {
    const y = WATER + 8 + i * 7;
    const spread = 26 + i * 4.4;
    const x = 1010 + Math.sin(i * 12.9 + world.time * 1.8) * spread;
    ctx.fillStyle = `rgba(255,226,170,${0.20 - i * 0.0035})`;
    ctx.fillRect(x - spread * 0.4, y, spread * 0.8, 2.6);
  }
  ctx.restore();
  // Moving surface strokes.
  ctx.strokeStyle = 'rgba(220,246,255,0.28)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    const y = WATER + 16 + row * 42;
    for (let i = 0; i < 9; i++) {
      const x = ((i * 197 + row * 83 + world.time * (10 + row * 3)) % (W + 160)) - 80;
      ctx.beginPath();
      ctx.moveTo(x, y + Math.sin(world.time * 2 + i + row) * 2);
      ctx.lineTo(x + 44 + row * 7, y + Math.cos(world.time * 2 + i) * 2);
      ctx.stroke();
    }
  }
  // Light rays slanting into the deep.
  ctx.save();
  ctx.globalAlpha = 0.07 + (1 - t.glow) * 0.06;
  ctx.fillStyle = '#dff6ff';
  for (let i = 0; i < 5; i++) {
    const x = 520 + i * 150 + Math.sin(world.time * 0.4 + i) * 22;
    ctx.beginPath();
    ctx.moveTo(x, WATER);
    ctx.lineTo(x + 54, WATER);
    ctx.lineTo(x + 150, H);
    ctx.lineTo(x + 40, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Weed beds and the lake floor.
  ctx.fillStyle = 'rgba(16,44,40,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 24) {
    ctx.lineTo(x, H - 26 - Math.sin(x * 0.01) * 12 - (world.spot.id === 'reeds' ? 22 : 0));
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,150,110,0.65)';
  ctx.lineWidth = 3;
  const weedCount = world.spot.id === 'reeds' ? 60 : 26;
  for (let i = 0; i < weedCount; i++) {
    const x = 350 + ((i * 167) % 900);
    const hgt = 36 + ((i * 53) % 64) * (world.spot.id === 'reeds' ? 1.5 : 1);
    const sway = Math.sin(world.time * 1.4 + i * 1.9) * 8;
    ctx.beginPath();
    ctx.moveTo(x, H - 18);
    ctx.quadraticCurveTo(x + sway * 0.4, H - 18 - hgt * 0.6, x + sway, H - 18 - hgt);
    ctx.stroke();
  }
  // Ripples.
  for (const r of world.ripples) {
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(230,250,255,${Math.max(0, r.alpha)})`;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }
}

export function drawFish(ctx, species, x, y, length, dir, wag, alpha = 1, tilt = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt * dir);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const slim = { eel: 0.16, sturgeon: 0.25, pike: 0.26, catfish: 0.3, moonfish: 0.3 };
  const hgt = length * (slim[species.id] ?? 0.34);
  const tailWag = Math.sin(wag) * length * 0.07;
  // Tail.
  ctx.beginPath();
  ctx.moveTo(-length * 0.42, 0);
  ctx.lineTo(-length * 0.68, -hgt * 0.85 + tailWag);
  ctx.lineTo(-length * 0.6, tailWag * 0.6);
  ctx.lineTo(-length * 0.68, hgt * 0.85 + tailWag);
  ctx.closePath();
  ctx.fillStyle = species.fin;
  ctx.fill();
  // Body.
  const grad = ctx.createLinearGradient(0, -hgt, 0, hgt);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.72, species.body);
  grad.addColorStop(1, species.belly);
  ctx.beginPath();
  ctx.moveTo(length * 0.52, 0);
  ctx.quadraticCurveTo(length * 0.28, -hgt, -length * 0.18, -hgt * 0.82);
  ctx.quadraticCurveTo(-length * 0.48, -hgt * 0.4, -length * 0.46, 0);
  ctx.quadraticCurveTo(-length * 0.48, hgt * 0.4, -length * 0.18, hgt * 0.82);
  ctx.quadraticCurveTo(length * 0.28, hgt, length * 0.52, 0);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.save();
  ctx.clip();
  drawFishPattern(ctx, species, length, hgt);
  // Gill curve and sheen.
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = Math.max(1.4, length * 0.018);
  ctx.beginPath();
  ctx.arc(length * 0.24, 0, hgt * 0.78, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.beginPath();
  ctx.ellipse(length * 0.02, -hgt * 0.48, length * 0.3, hgt * 0.26, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Dorsal + pectoral fins.
  ctx.beginPath();
  ctx.moveTo(-length * 0.12, -hgt * 0.8);
  ctx.quadraticCurveTo(length * 0.02, -hgt * 1.18, length * 0.18, -hgt * 0.78);
  ctx.closePath();
  ctx.fillStyle = species.fin;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(length * 0.16, hgt * 0.34);
  ctx.quadraticCurveTo(length * 0.02, hgt * 1.05, -length * 0.14, hgt * 0.62);
  ctx.closePath();
  ctx.globalAlpha = alpha * 0.85;
  ctx.fill();
  ctx.globalAlpha = alpha;
  // Eye and mouth.
  ctx.beginPath();
  ctx.arc(length * 0.36, -hgt * 0.24, Math.max(2.2, length * 0.045), 0, Math.PI * 2);
  ctx.fillStyle = '#14202e';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(length * 0.375, -hgt * 0.3, Math.max(0.9, length * 0.016), 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,32,46,0.65)';
  ctx.lineWidth = Math.max(1.2, length * 0.014);
  ctx.beginPath();
  ctx.arc(length * 0.5, hgt * 0.1, length * 0.055, 0.4, 2.2);
  ctx.stroke();
  if (species.pattern === 'whiskers') {
    ctx.strokeStyle = species.belly;
    ctx.lineWidth = Math.max(1.6, length * 0.02);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(length * 0.48, hgt * 0.16 * s);
      ctx.quadraticCurveTo(length * 0.72, hgt * 0.5 * s, length * 0.86, hgt * 0.3 * s + tailWag * 0.3);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawFishPattern(ctx, species, length, hgt) {
  if (species.pattern === 'bars') {
    ctx.fillStyle = 'rgba(20,40,40,0.34)';
    for (let i = 0; i < 5; i++) {
      const x = length * (0.22 - i * 0.15);
      ctx.beginPath();
      ctx.ellipse(x, 0, length * 0.045, hgt * 0.95, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = 'rgba(40,26,20,0.4)';
    for (let i = 0; i < 16; i++) {
      const x = length * (0.34 - ((i * 37) % 70) / 100);
      const y = Math.sin(i * 12.3) * hgt * 0.55;
      ctx.beginPath();
      ctx.arc(x, y, length * (0.02 + ((i * 13) % 10) / 420), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'stripe') {
    ctx.fillStyle = 'rgba(70,120,150,0.55)';
    ctx.fillRect(-length * 0.46, -hgt * 0.14, length * 0.96, hgt * 0.28);
    ctx.fillStyle = 'rgba(240,180,90,0.8)';
    ctx.fillRect(-length * 0.46, hgt * 0.16, length * 0.96, hgt * 0.09);
  } else if (species.pattern === 'koi') {
    ctx.fillStyle = species.id === 'golden' ? 'rgba(255,255,255,0.75)' : 'rgba(232,110,90,0.85)';
    const patches = [[0.02, -0.34, 0.15], [-0.2, 0.26, 0.17], [-0.38, -0.14, 0.11]];
    for (const [px, py, pr] of patches) {
      ctx.beginPath();
      ctx.ellipse(length * px, hgt * py, length * pr, hgt * pr * 1.7, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'plates') {
    ctx.strokeStyle = 'rgba(240,250,255,0.65)';
    ctx.lineWidth = Math.max(1.6, length * 0.02);
    for (let i = 0; i < 6; i++) {
      const x = length * (0.3 - i * 0.13);
      ctx.beginPath();
      ctx.moveTo(x, -hgt * 0.5);
      ctx.lineTo(x - length * 0.05, 0);
      ctx.lineTo(x, hgt * 0.5);
      ctx.stroke();
    }
  } else if (species.pattern === 'moon') {
    ctx.fillStyle = 'rgba(150,140,220,0.55)';
    ctx.beginPath();
    ctx.arc(-length * 0.05, -hgt * 0.1, hgt * 0.52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = species.body;
    ctx.beginPath();
    ctx.arc(length * 0.03, -hgt * 0.2, hgt * 0.44, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawAmbientFish(ctx, world) {
  const sorted = [...world.ambient].sort((a, b) => a.y - b.y);
  for (const fish of sorted) {
    const depthFade = clamp(1.05 - (fish.y - WATER) / 360, 0.35, 0.92);
    const length = (44 + fish.species.size[1] * 0.55) * fish.scale;
    const bobY = fish.y + Math.sin(fish.phase) * 5;
    drawFish(ctx, fish.species, fish.x, bobY, length, fish.dir, fish.phase * 2.4, depthFade);
    if (fish.interested && (world.phase === 'waiting' || world.phase === 'bite')) {
      ctx.strokeStyle = 'rgba(255,233,163,0.5)';
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.ellipse(fish.x, bobY, length * 0.72, length * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

function drawLantern(ctx, x, y, scale, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 64);
  halo.addColorStop(0, `rgba(255,190,90,${0.5 * glow + 0.12})`);
  halo.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(-66, -66, 132, 132);
  rr(ctx, -13, -19, 26, 38, 9);
  ctx.fillStyle = '#ffdf9e';
  ctx.fill();
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-13, -6); ctx.lineTo(13, -6);
  ctx.moveTo(-13, 7); ctx.lineTo(13, 7);
  ctx.strokeStyle = 'rgba(138,90,43,0.65)';
  ctx.stroke();
  ctx.fillStyle = '#5d3d1e';
  ctx.fillRect(-9, -25, 18, 6);
  ctx.fillRect(-9, 19, 18, 6);
  ctx.restore();
}

function drawReedsAndLanterns(ctx, world) {
  const glow = world.timeOfDay.glow;
  // Reed clumps framing the scene; thicker at the shallows.
  const clumps = world.spot.id === 'reeds' ? [356, 520, 1080, 1210] : [1188, 1246];
  ctx.lineCap = 'round';
  for (const baseX of clumps) {
    for (let i = 0; i < 9; i++) {
      const x = baseX + (i - 4) * 11;
      const hgt = 92 + ((i * 41) % 70);
      const sway = Math.sin(world.time * 1.2 + i * 1.3 + baseX) * 7;
      ctx.strokeStyle = i % 2 ? '#3f7d52' : '#2f6544';
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.moveTo(x, WATER + 26);
      ctx.quadraticCurveTo(x + sway * 0.4, WATER + 26 - hgt * 0.6, x + sway, WATER + 26 - hgt);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = '#7a4a26';
        rr(ctx, x + sway - 4, WATER + 16 - hgt, 8, 30, 4);
        ctx.fill();
      }
    }
  }
  // Dock lanterns on posts.
  drawLantern(ctx, 96, 300 + Math.sin(world.time * 1.5) * 2, 1.05, glow);
  drawLantern(ctx, 330, 318 + Math.cos(world.time * 1.3) * 2, 0.9, glow);
}

function rodTip(world) {
  return { x: ROD_TIP.x - world.rodBend * 30, y: ROD_TIP.y + world.rodBend * 34 };
}

function drawDockAndFisher(ctx, world) {
  // Dock posts and planks.
  ctx.fillStyle = '#4a3220';
  for (const x of [58, 168, 292]) ctx.fillRect(x, WATER - 34, 17, 118);
  ctx.fillStyle = '#6b4a2c';
  rr(ctx, 22, WATER - 44, 336, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#7d5836';
  for (let i = 0; i < 7; i++) ctx.fillRect(30 + i * 47, WATER - 44, 40, 7);
  ctx.strokeStyle = 'rgba(40,24,12,0.6)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.moveTo(30 + i * 47, WATER - 30);
    ctx.lineTo(66 + i * 47, WATER - 30);
    ctx.stroke();
  }
  // Lantern posts.
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(92, 286, 8, 66);
  ctx.fillRect(326, 304, 8, 48);
  // Creel basket with today's catch peeking out.
  ctx.fillStyle = '#9a6b38';
  ctx.beginPath();
  ctx.moveTo(120, WATER - 44);
  ctx.lineTo(132, WATER - 84);
  ctx.lineTo(190, WATER - 84);
  ctx.lineTo(202, WATER - 44);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,44,18,0.75)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(126 + i * 4, WATER - 56 - i * 8);
    ctx.lineTo(196 - i * 4, WATER - 56 - i * 8);
    ctx.stroke();
  }
  const peek = world.dayCatches[world.dayCatches.length - 1];
  if (peek) {
    drawFish(ctx, peek.species, 162, WATER - 92, 74, 1, world.time * 9, 1, -0.35);
  }
  text(ctx, `${world.dayCatches.length} caught`, 162, WATER - 118, 17, '#ffe9a3', 'center', 800);

  // The fisher: coat, scarf, hat, boots — a silhouette with a warm rim.
  const fx = 252;
  const feet = WATER - 44;
  const lean = world.phase === 'reeling' ? -0.1 - world.rodBend * 0.14 :
    world.phase === 'charging' ? 0.08 : Math.sin(world.time * 1.1) * 0.015;
  ctx.save();
  ctx.translate(fx, feet);
  ctx.rotate(lean);
  ctx.fillStyle = '#26324e';
  rr(ctx, -17, -58, 15, 58, 6); ctx.fill();
  rr(ctx, 5, -58, 15, 58, 6); ctx.fill();
  ctx.fillStyle = '#1b2438';
  rr(ctx, -21, -9, 24, 10, 4); ctx.fill();
  rr(ctx, 3, -9, 26, 10, 4); ctx.fill();
  const coat = ctx.createLinearGradient(-26, -150, 30, -50);
  coat.addColorStop(0, '#b8573f');
  coat.addColorStop(1, '#8c3d2c');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-25, -52);
  ctx.quadraticCurveTo(-30, -118, -13, -142);
  ctx.lineTo(17, -142);
  ctx.quadraticCurveTo(31, -112, 25, -52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8b04b';
  rr(ctx, -15, -148, 34, 13, 6);
  ctx.fill();
  const scarfWave = Math.sin(world.time * 3.2) * 5;
  ctx.beginPath();
  ctx.moveTo(-14, -140);
  ctx.quadraticCurveTo(-40, -128 + scarfWave, -48, -104 + scarfWave);
  ctx.lineTo(-32, -100 + scarfWave);
  ctx.quadraticCurveTo(-26, -120, -8, -132);
  ctx.closePath();
  ctx.fill();
  // Head and hat.
  ctx.beginPath();
  ctx.arc(3, -162, 17, 0, Math.PI * 2);
  ctx.fillStyle = '#e8b48c';
  ctx.fill();
  ctx.fillStyle = '#33506b';
  ctx.beginPath();
  ctx.ellipse(3, -174, 30, 8, -0.06, 0, Math.PI * 2);
  ctx.fill();
  rr(ctx, -13, -196, 33, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#e8b04b';
  ctx.fillRect(-13, -180, 33, 6);
  // Arms to the rod grip.
  ctx.strokeStyle = '#9c4630';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(14, -128);
  ctx.quadraticCurveTo(38, -108, 46, -88);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(6, -118);
  ctx.quadraticCurveTo(28, -96, 34, -76);
  ctx.stroke();
  ctx.restore();

  // Rod, bent by charge and by fish.
  const tip = rodTip(world);
  const grip = { x: fx + 40, y: feet - 82 };
  ctx.strokeStyle = '#3d2a18';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 22, grip.y + 16);
  ctx.quadraticCurveTo(lerp(grip.x, tip.x, 0.55), lerp(grip.y, tip.y, 0.55) - 14 + world.rodBend * 22, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,217,160,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(grip.x - 22, grip.y + 13);
  ctx.quadraticCurveTo(lerp(grip.x, tip.x, 0.55), lerp(grip.y, tip.y, 0.55) - 17 + world.rodBend * 22, tip.x, tip.y - 2);
  ctx.stroke();
  // Reel spool.
  ctx.beginPath();
  ctx.arc(grip.x + 4, grip.y + 12, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#c9a24b';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(grip.x + 4, grip.y + 12, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = '#5d3d1e';
  ctx.fill();
}

function drawAimArc(ctx, world) {
  const power = world.phase === 'charging' ? world.power : 0.62;
  const rad = world.angle * Math.PI / 180;
  const speed = 330 + power * 640;
  let x = ROD_TIP.x;
  let y = ROD_TIP.y;
  let vx = Math.cos(rad) * speed;
  let vy = -Math.sin(rad) * speed;
  ctx.fillStyle = 'rgba(255,247,230,0.85)';
  for (let i = 0; i < 90; i++) {
    const dt = 1 / 30;
    vy += 760 * dt;
    vx += world.wind * 26 * dt;
    x += vx * dt;
    y += vy * dt;
    if (y >= WATER) break;
    if (i % 3 === 0) {
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(255,233,163,0.9)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(clamp(x + world.wind * 7, 360, world.maxCastX()), WATER + 6, 30, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawLineAndLure(ctx, world) {
  const tip = rodTip(world);
  const lure = world.lure;
  if (world.phase === 'aim' || world.phase === 'charging') drawAimArc(ctx, world);

  let lineEnd = null;
  if (world.phase === 'flying') lineEnd = { x: lure.x, y: lure.y };
  if (world.phase === 'waiting' || world.phase === 'bite') {
    lineEnd = { x: lure.x, y: WATER + 4 };
  }
  if (world.phase === 'reeling' && world.hooked) {
    const h = world.hooked;
    if (h.leapT > 0.35) {
      const leapY = WATER - 44 - Math.sin((h.leapT - 0.35) / 0.5 * Math.PI) * 58;
      lineEnd = { x: h.x - (62 + h.size * 1.15) * 0.46, y: leapY + 14 };
    } else {
      lineEnd = { x: h.x + 30, y: Math.min(h.y, WATER + 10) };
    }
  }
  if (world.titleOverlay && lure.landedX) lineEnd = { x: lure.x, y: WATER + 4 };

  if (lineEnd) {
    const sag = world.phase === 'reeling' ? 6 : 42;
    ctx.strokeStyle = 'rgba(245,250,255,0.92)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + lineEnd.x) / 2, Math.max(tip.y, lineEnd.y) + sag, lineEnd.x, lineEnd.y);
    ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(245,250,255,0.75)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 16, tip.y + 34, tip.x + 8, tip.y + 58 + Math.sin(world.time * 2.4) * 4);
    ctx.stroke();
    drawBobber(ctx, tip.x + 8, tip.y + 62 + Math.sin(world.time * 2.4) * 4, 1);
  }

  if (world.phase === 'flying') drawBobber(ctx, lure.x, lure.y, 1.1);
  if (world.phase === 'waiting' || world.phase === 'bite' || world.titleOverlay) {
    const dip = world.phase === 'bite' ? 13 :
      world.bite?.state === 'nibbling' ? 5 + Math.sin(world.time * 16) * 3 :
      Math.sin(world.time * 2.2) * 2.4;
    drawBobber(ctx, lure.x, WATER + 2 + dip, 1.15);
    // The lure itself, down where the fish decide.
    const lureY = WATER + 24 + lure.depth * 250;
    ctx.strokeStyle = 'rgba(245,250,255,0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(lure.x, WATER + 6 + dip);
    ctx.lineTo(lure.x + Math.sin(world.time * 1.8) * 5, lureY);
    ctx.stroke();
    drawLure(ctx, world, lure.x + Math.sin(world.time * 1.8) * 5, lureY);
    if (world.phase === 'bite') {
      text(ctx, '!', lure.x, WATER - 52 + Math.sin(world.time * 14) * 4, 58, '#ffd23c', 'center', 900);
    }
  }
}

function drawBobber(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.arc(0, 0, 10, Math.PI, 0);
  ctx.fillStyle = '#e84a3c';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI);
  ctx.fillStyle = '#fff7e6';
  ctx.fill();
  ctx.fillRect(-1.6, -19, 3.2, 10);
  ctx.beginPath();
  ctx.arc(0, -20, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd23c';
  ctx.fill();
  ctx.restore();
}

function drawLure(ctx, world, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(world.time * 3) * 0.35);
  const colors = ['#c9a24b', '#e88ca0', '#b8a8ff'];
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 5.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = colors[world.gear.lure];
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(11, 6, 6, 0.2, Math.PI * 1.35);
  ctx.strokeStyle = '#e8f2f8';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (world.gear.lure === 2) {
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 42);
    halo.addColorStop(0, 'rgba(200,180,255,0.55)');
    halo.addColorStop(1, 'rgba(200,180,255,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(-44, -44, 88, 88);
  }
  ctx.restore();
}

function drawHookedFish(ctx, world) {
  const h = world.hooked;
  if (!h || world.phase !== 'reeling') return;
  const length = 62 + h.size * 1.15;
  const leaping = h.leapT > 0.35;
  const leapY = leaping ? WATER - 44 - Math.sin((h.leapT - 0.35) / 0.5 * Math.PI) * 58 : h.y;
  const tilt = leaping ? -0.55 : Math.sin(world.time * 7) * 0.14;
  drawFish(ctx, h.species, h.x, leapY, length, -1, world.time * 16, 1, tilt);
  if (h.state === 'telegraph') {
    text(ctx, '…', h.x, WATER - 66, 40, '#ffd9a0', 'center', 900);
  }
  if (h.state === 'running') {
    text(ctx, 'RUN!', h.x, WATER - 70, 34, '#ff8a6b', 'center', 900);
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of world.floaters) {
    ctx.globalAlpha = clamp(f.life, 0, 1);
    text(ctx, f.text, f.x, f.y, 21, f.color, 'center', 800);
  }
  ctx.globalAlpha = 1;
}

function pill(ctx, x, y, w, label, value, accent = '#ffe9a3') {
  rr(ctx, x, y, w, 46, 13);
  ctx.fillStyle = 'rgba(10,22,38,0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,160,0.4)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  text(ctx, label, x + 14, y + 14, 13, '#a8c8dc', 'left', 800);
  text(ctx, value, x + 14, y + 33, 20, accent, 'left', 900);
}

function drawHud(ctx, world) {
  pill(ctx, 18, 16, 196, `DAY ${world.day} · ${world.timeOfDay.name.toUpperCase()}`,
    `${world.castsLeftToday} casts left`);
  pill(ctx, 226, 16, 236, 'SPOT  (1 · 2 · 3)', world.spot.name);
  pill(ctx, 474, 16, 168, 'SHELLS', `${world.shells}  ◉`, '#ffd23c');
  pill(ctx, 654, 16, 252, 'TODAY’S CATCH — QUOTA',
    `${world.dayCatches.length}/${world.quota.catches} fish · ${world.dayShells}/${world.quota.shells} ◉`,
    world.quotaMet ? '#9fe8a8' : '#ffe9a3');
  const windText = world.wind === 0 ? 'calm' :
    `${world.wind > 0 ? '→'.repeat(Math.min(3, world.wind)) : '←'.repeat(Math.min(3, -world.wind))} ${Math.abs(world.wind)}`;
  pill(ctx, 918, 16, 150, 'WIND', windText, '#bfe8f2');
  pill(ctx, 1080, 16, 182, 'JOURNAL', `${world.journalCount()}/12 species`, '#e8d8ff');

  // Context hint bar.
  const hints = {
    title: 'ENTER / click — start fishing',
    aim: 'Mouse aims · HOLD Space/click to charge, release to cast · 1/2/3 spot · B shop · L log · H help',
    charging: 'Release to cast — farther water, older fish',
    flying: '…',
    waiting: 'W/S lure depth · Space twitches the lure · R reels in · wait for the BITE, then strike!',
    bite: 'STRIKE! Space / click NOW',
    reeling: 'HOLD to reel · LET GO when it runs · keep tension in the green',
    caught: 'Space / click — keep fishing · B shop · L log',
    dayend: 'Space / click — a new dawn',
  };
  const hint = world.overlay ? 'Esc / click — back to the water' : hints[world.phase];
  if (hint && world.phase !== 'title' && !world.titleOverlay) {
    rr(ctx, 240, H - 46, 800, 34, 12);
    ctx.fillStyle = 'rgba(10,22,38,0.72)';
    ctx.fill();
    text(ctx, hint, W / 2, H - 28, 18, '#dff6ff', 'center', 700);
  }
}

function drawTensionMeter(ctx, world) {
  const h = world.hooked;
  const x = 390;
  const y = 116;
  const w = 500;
  panel(ctx, x - 18, y - 34, w + 36, 104, 0.82);
  text(ctx, `${h.species.name} · ${h.size} cm`, x, y - 14, 21, '#fff7e6', 'left', 900);
  text(ctx, h.state === 'running' ? 'LET GO!' : h.state === 'telegraph' ? 'steady…' : 'REEL!',
    x + w, y - 14, 24, h.state === 'running' ? '#ff8a6b' : '#9fe8a8', 'right', 900);
  // Tension track with the safe green.
  rr(ctx, x, y + 6, w, 22, 11);
  ctx.fillStyle = '#26324e';
  ctx.fill();
  ctx.save();
  rr(ctx, x, y + 6, w, 22, 11);
  ctx.clip();
  ctx.fillStyle = 'rgba(120,220,140,0.55)';
  ctx.fillRect(x + w * 0.3, y + 6, w * 0.52, 22);
  ctx.fillStyle = 'rgba(255,90,70,0.65)';
  ctx.fillRect(x + w * 0.86, y + 6, w * 0.14, 22);
  const tw = clamp(h.tension, 0, 1) * w;
  ctx.fillStyle = h.tension > 0.86 ? '#ff5a46' : h.tension < 0.12 ? '#7fa8bc' : '#ffd23c';
  ctx.fillRect(x, y + 6, tw, 22);
  ctx.restore();
  text(ctx, 'SLACK', x + 4, y + 44, 13, '#a8c8dc', 'left', 800);
  text(ctx, 'TENSION', x + w / 2, y + 44, 13, '#a8c8dc', 'center', 800);
  text(ctx, 'SNAP!', x + w - 4, y + 44, 13, '#ff8a6b', 'right', 800);
  // Distance to the dock.
  rr(ctx, x, y + 56, w, 10, 5);
  ctx.fillStyle = '#26324e';
  ctx.fill();
  rr(ctx, x, y + 56, w * (1 - clamp(h.distance, 0, 1)), 10, 5);
  ctx.fillStyle = '#7ec8e3';
  ctx.fill();
}

function drawPowerMeter(ctx, world) {
  const x = 440;
  const y = 96;
  const w = 400;
  panel(ctx, x - 16, y - 30, w + 32, 78, 0.8);
  text(ctx, 'CAST POWER', x, y - 10, 17, '#a8c8dc', 'left', 900);
  text(ctx, world.power > 0.82 ? 'THE FAR WATER!' : world.power > 0.5 ? 'past the reeds' : 'near water',
    x + w, y - 10, 17, '#ffe9a3', 'right', 800);
  rr(ctx, x, y + 8, w, 20, 10);
  ctx.fillStyle = '#26324e';
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7ec8e3');
  grad.addColorStop(0.65, '#ffd23c');
  grad.addColorStop(1, '#ff8a6b');
  rr(ctx, x, y + 8, w * world.power, 20, 10);
  ctx.fillStyle = grad;
  ctx.fill();
}

function drawDepthMeter(ctx, world) {
  const x = 1218;
  const y = WATER + 30;
  const hgt = 230;
  rr(ctx, x - 8, y - 34, 52, hgt + 62, 13);
  ctx.fillStyle = 'rgba(10,22,38,0.72)';
  ctx.fill();
  text(ctx, 'DEPTH', x + 18, y - 16, 13, '#a8c8dc', 'center', 900);
  rr(ctx, x + 10, y, 16, hgt, 8);
  ctx.fillStyle = '#26324e';
  ctx.fill();
  const frac = world.lure.depth / Math.max(0.01, world.spot.depthMax);
  rr(ctx, x + 10, y, 16, hgt * frac, 8);
  ctx.fillStyle = '#7ec8e3';
  ctx.fill();
  drawBobber(ctx, x + 18, y + hgt * frac, 0.75);
  text(ctx, 'W/S', x + 18, y + hgt + 18, 14, '#dff6ff', 'center', 800);
}

function drawBannerAndMessage(ctx, world) {
  if (world.bannerT > 0 && world.banner) {
    ctx.save();
    ctx.globalAlpha = clamp(world.bannerT, 0, 1);
    text(ctx, world.banner, W / 2, world.phase === 'reeling' ? 238 : 168, 62, '#ffd23c', 'center', 900);
    ctx.restore();
  }
  if (world.messageT > 0 && world.message && !world.overlay && world.phase !== 'title') {
    ctx.font = `700 20px ${FONT}`;
    const w = Math.min(980, ctx.measureText(world.message).width + 44);
    rr(ctx, (W - w) / 2, 620, w, 40, 13);
    ctx.fillStyle = 'rgba(10,22,38,0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,160,0.35)';
    ctx.stroke();
    text(ctx, world.message, W / 2, 641, 20, '#fff7e6', 'center', 700);
  }
}

function drawCatchCard(ctx, world) {
  const c = world.lastCatch;
  const x = 742;
  const y = 150;
  const w = 470;
  const hgt = 372;
  panel(ctx, x, y, w, hgt, 0.92);
  text(ctx, world.newSpecies ? '★ NEW SPECIES ★' : 'CAUGHT!', x + w / 2, y + 42, 34,
    world.newSpecies ? '#ffd23c' : '#9fe8a8', 'center', 900);
  // The fish, big enough to admire.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + 152, 196, 78, 0, 0, Math.PI * 2);
  const pool = ctx.createRadialGradient(x + w / 2, y + 140, 10, x + w / 2, y + 152, 200);
  pool.addColorStop(0, 'rgba(126,200,227,0.5)');
  pool.addColorStop(1, 'rgba(126,200,227,0.05)');
  ctx.fillStyle = pool;
  ctx.fill();
  ctx.restore();
  drawFish(ctx, c.species, x + w / 2, y + 148, 252, 1, world.time * 7, 1, -0.06);
  text(ctx, c.species.name, x + w / 2, y + 240, 36, '#fff7e6', 'center', 900);
  text(ctx, `${c.size} cm · ${c.spot} · ${c.time}`, x + w / 2, y + 284, 20, '#a8c8dc', 'center', 700);
  text(ctx, `+${c.value} shells`, x + w / 2, y + 320, 30, '#ffd23c', 'center', 900);
  text(ctx, `Catch #${world.dayCatches.length} today — ${world.dayShells} shells earned`,
    x + w / 2, y + 350, 18, '#dff6ff', 'center', 700);
}

function drawShop(ctx, world) {
  const x = 150;
  const y = 104;
  const w = 980;
  const hgt = 512;
  panel(ctx, x, y, w, hgt, 0.94);
  text(ctx, 'THE TACKLE SHOP', x + 36, y + 44, 36, '#ffe9a3', 'left', 900);
  text(ctx, `You carry ${world.shells} shells`, x + w - 36, y + 44, 24, '#ffd23c', 'right', 900);
  text(ctx, 'Gear changes the cast, the bite, the night and the price of every fish. Keys 1–4 buy.',
    x + 36, y + 80, 19, '#a8c8dc', 'left', 700);
  GEAR.forEach((gear, i) => {
    const rowY = y + 116 + i * 82;
    const tier = world.gear[gear.id];
    const owned = gear.tiers[tier];
    const next = gear.tiers[tier + 1];
    rr(ctx, x + 30, rowY, w - 420, 70, 14);
    ctx.fillStyle = 'rgba(38,50,78,0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,160,0.3)';
    ctx.stroke();
    text(ctx, `${i + 1}`, x + 58, rowY + 35, 26, '#ffd23c', 'center', 900);
    text(ctx, `${gear.name}: ${owned.name}`, x + 88, rowY + 24, 22, '#fff7e6', 'left', 900);
    text(ctx, next ? `Next: ${next.name} — ${next.note}` : 'The best the shop sells. It hums a little.',
      x + 88, rowY + 50, 17, '#a8c8dc', 'left', 700);
    // Tier pips.
    for (let p = 0; p < 3; p++) {
      ctx.beginPath();
      ctx.arc(x + w - 470 + p * 26, rowY + 35, 8, 0, Math.PI * 2);
      ctx.fillStyle = p <= tier ? '#ffd23c' : '#3a4a66';
      ctx.fill();
    }
    if (next) {
      const afford = world.shells >= next.cost;
      rr(ctx, x + w - 382, rowY + 10, 120, 50, 12);
      ctx.fillStyle = afford ? '#2e7d52' : '#4a3a3a';
      ctx.fill();
      text(ctx, `${next.cost} ◉`, x + w - 322, rowY + 35, 24, afford ? '#eaffea' : '#c9a8a8', 'center', 900);
    }
  });
  // Day log column: what the day was worth.
  const logX = x + w - 238;
  rr(ctx, logX, y + 116, 208, 318, 14);
  ctx.fillStyle = 'rgba(20,34,54,0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,160,0.3)';
  ctx.stroke();
  text(ctx, 'TODAY’S LOG', logX + 104, y + 142, 19, '#ffe9a3', 'center', 900);
  if (world.dayCatches.length === 0) {
    text(ctx, 'Nothing yet.', logX + 104, y + 186, 17, '#a8c8dc', 'center', 700);
    text(ctx, 'The lake is', logX + 104, y + 212, 17, '#a8c8dc', 'center', 700);
    text(ctx, 'keeping secrets.', logX + 104, y + 238, 17, '#a8c8dc', 'center', 700);
  } else {
    world.dayCatches.slice(-8).forEach((c, i) => {
      const ly = y + 172 + i * 30;
      drawFish(ctx, c.species, logX + 42, ly, 52, 1, i * 2, 1);
      text(ctx, `${c.size}cm`, logX + 96, ly, 16, '#dff6ff', 'left', 700);
      text(ctx, `${c.value}◉`, logX + 192, ly, 17, '#ffd23c', 'right', 900);
    });
  }
  text(ctx, `Day worth: ${world.dayShells} ◉`, logX + 104, y + 412, 19, '#9fe8a8', 'center', 900);
  text(ctx, 'Esc — back to the water', x + w / 2, y + hgt - 26, 18, '#a8c8dc', 'center', 700);
}

function drawLog(ctx, world) {
  const x = 110;
  const y = 92;
  const w = 1060;
  const hgt = 536;
  panel(ctx, x, y, w, hgt, 0.94);
  text(ctx, 'THE MOONMERE JOURNAL', x + 36, y + 42, 34, '#ffe9a3', 'left', 900);
  text(ctx, `${world.journalCount()} of 12 species · ${world.totalCatches} fish all told`,
    x + w - 36, y + 42, 21, '#a8c8dc', 'right', 800);
  SPECIES.forEach((species, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const cx = x + 36 + col * 256;
    const cy = y + 84 + row * 128;
    const record = world.journal[species.id];
    rr(ctx, cx, cy, 240, 112, 14);
    ctx.fillStyle = record ? 'rgba(38,50,78,0.9)' : 'rgba(24,32,50,0.75)';
    ctx.fill();
    ctx.strokeStyle = record ? 'rgba(255,217,160,0.45)' : 'rgba(120,140,170,0.25)';
    ctx.stroke();
    if (record) {
      drawFish(ctx, species, cx + 120, cy + 40, 150, 1, i * 1.7, 1);
      text(ctx, species.name, cx + 120, cy + 80, 19, '#fff7e6', 'center', 900);
      text(ctx, `×${record.count} · best ${record.best} cm`, cx + 120, cy + 100, 16, '#ffd23c', 'center', 800);
    } else {
      drawFish(ctx, species, cx + 120, cy + 40, 150, 1, i * 1.7, 0.16);
      text(ctx, '— not yet met —', cx + 120, cy + 80, 18, '#7fa8bc', 'center', 800);
      text(ctx, hintFor(species), cx + 120, cy + 100, 15, '#5d7d94', 'center', 700);
    }
  });
  const best = world.bestCatch;
  text(ctx, best
    ? `Finest catch so far: ${best.species.name}, ${best.size} cm, worth ${best.value} shells.  Today: ${world.dayCatches.length} fish, ${world.dayShells} shells.`
    : 'The first page is blank. The lake is waiting.',
  x + w / 2, y + hgt - 28, 19, '#dff6ff', 'center', 700);
}

function hintFor(species) {
  const spot = Object.entries(species.spots).sort((a, b) => b[1] - a[1])[0][0];
  const time = Object.entries(species.times).sort((a, b) => b[1] - a[1])[0][0];
  const spotName = SPOTS.find((s) => s.id === spot).name;
  const timeName = TIMES.find((t) => t.id === time).name.toLowerCase();
  const depth = species.depth < 0.35 ? 'shallow' : species.depth < 0.65 ? 'mid-water' : 'deep';
  return `${spotName}, ${timeName}, ${depth}`;
}

function drawHelp(ctx, world) {
  const x = 290;
  const y = 110;
  const w = 700;
  const hgt = 500;
  panel(ctx, x, y, w, hgt, 0.95);
  text(ctx, 'HOW TO FISH MOONMERE', x + w / 2, y + 46, 32, '#ffe9a3', 'center', 900);
  const lines = [
    ['Aim', 'Mouse, or ← →. The dotted arc is honest.'],
    ['Cast', 'Hold Space / mouse to charge, release to let fly.'],
    ['Spot', '1 Moonmere Dock · 2 Reed Shallows · 3 The Lantern Hole.'],
    ['Depth', 'W/S while waiting. Shallow, mid and deep fish differ.'],
    ['Bite', 'Nibbles are gossip. The BITE is the promise — strike fast.'],
    ['Fight', 'Hold to reel, release when it runs. Green tension tires it.'],
    ['Day', 'Two casts move the sun. Meet the quota before night ends.'],
    ['Shop / Log', 'B buys gear with shells. L opens the journal.'],
    ['Other', 'R reels in empty · P pause · M mute · H this page.'],
  ];
  lines.forEach(([key, value], i) => {
    const ly = y + 104 + i * 42;
    text(ctx, key, x + 44, ly, 20, '#ffd23c', 'left', 900);
    text(ctx, value, x + 170, ly, 19, '#fff7e6', 'left', 700);
  });
  text(ctx, 'Rare fish keep rare hours: dawn, golden hour, lantern night.',
    x + w / 2, y + hgt - 34, 18, '#a8c8dc', 'center', 700);
}

function drawDayEnd(ctx, world) {
  const r = world.dayResult;
  const x = 340;
  const y = 128;
  const w = 600;
  const hgt = 452;
  panel(ctx, x, y, w, hgt, 0.94);
  text(ctx, r.met ? 'A DAY WELL FISHED' : 'THE LAKE KEEPS ITS COUNSEL',
    x + w / 2, y + 52, 34, r.met ? '#9fe8a8' : '#ffd9a0', 'center', 900);
  text(ctx, `Day ${world.day} at Moonmere`, x + w / 2, y + 92, 21, '#a8c8dc', 'center', 700);
  if (r.best) {
    drawFish(ctx, r.best.species, x + w / 2, y + 176, 300, 1, world.time * 6, 1, -0.05);
    text(ctx, `Best of the day: ${r.best.species.name}, ${r.best.size} cm`,
      x + w / 2, y + 248, 22, '#fff7e6', 'center', 900);
  } else {
    text(ctx, 'Not one fish. The lanterns saw everything.', x + w / 2, y + 190, 22, '#fff7e6', 'center', 800);
  }
  text(ctx, `Caught ${r.catches} / ${r.quota.catches} fish`, x + w / 2, y + 296, 24,
    r.catches >= r.quota.catches ? '#9fe8a8' : '#ff8a6b', 'center', 900);
  text(ctx, `Earned ${r.shells} / ${r.quota.shells} shells`, x + w / 2, y + 334, 24,
    r.shells >= r.quota.shells ? '#9fe8a8' : '#ff8a6b', 'center', 900);
  if (r.bonus > 0) {
    text(ctx, `Quota bonus +${r.bonus} shells`, x + w / 2, y + 372, 22, '#ffd23c', 'center', 900);
  }
  text(ctx, 'Space / click — dawn again, a bigger quota', x + w / 2, y + hgt - 34, 19, '#dff6ff', 'center', 700);
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.shadowColor = 'rgba(8,16,32,0.85)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 3;
  text(ctx, 'LANTERN TIDE', 56, 112, 74, '#ffe9a3', 'left', 900);
  text(ctx, 'a day of fishing on Lake Moonmere', 60, 164, 25, '#fff7e6', 'left', 700);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  rr(ctx, 40, 442, 548, 262, 18);
  ctx.fillStyle = 'rgba(8,16,32,0.62)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,160,0.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  const lines = [
    'Cast far. Read the nibbles. Strike on the bite.',
    'Hold the green tension — and let go when it runs.',
    'Three spots, six hours of light, twelve species,',
    'one gilded rumour. Meet the day’s quota,',
    'spend shells on gear, fill the journal.',
  ];
  lines.forEach((line, i) => text(ctx, line, 60, 478 + i * 32, 20, '#dff6ff', 'left', 600));
  const pulse = 0.75 + Math.sin(world.time * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  rr(ctx, 60, 642, 330, 52, 15);
  ctx.fillStyle = '#2e7d52';
  ctx.fill();
  text(ctx, '▶  START FISHING', 225, 669, 25, '#eaffea', 'center', 900);
  ctx.globalAlpha = 1;
  ctx.restore();
}
