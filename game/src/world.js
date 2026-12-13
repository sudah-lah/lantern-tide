// LANTERN TIDE world: the cast, the wait, the bite, the fight, the day.
// Pure game logic — rendering reads this state, input calls these methods.

import { VIEW, TIMES, SPOTS, SPECIES, GEAR, dayQuota, CASTS_PER_TIME } from './config.js';
import { Rng, clamp, lerp } from './random.js';

export const ROD_TIP = { x: 318, y: 252 };

export class World {
  constructor(seedText, sound) {
    this.rng = new Rng(seedText);
    this.sound = sound;
    this.phase = 'title';
    this.overlay = null;
    this.paused = false;
    this.time = 0;
    this.day = 1;
    this.timeIndex = 0;
    this.castsThisTime = 0;
    this.spotIndex = 0;
    this.shells = 25;
    this.dayShells = 0;
    this.dayCatches = [];
    this.totalCatches = 0;
    this.bestCatch = null;
    this.journal = {};
    this.gear = { rod: 0, lure: 0, lantern: 0, creel: 0 };
    this.wind = 0;
    this.angle = 42;
    this.power = 0;
    this.powerDir = 1;
    this.lure = { x: ROD_TIP.x, y: ROD_TIP.y, vx: 0, vy: 0, depth: 0.35, landedX: 0 };
    this.ambient = [];
    this.particles = [];
    this.ripples = [];
    this.floaters = [];
    this.message = '';
    this.messageT = 0;
    this.banner = '';
    this.bannerT = 0;
    this.hooked = null;
    this.lastCatch = null;
    this.bite = null;
    this.waitT = 0;
    this.shopIndex = 0;
    this.dayResult = null;
    this.shake = 0;
    this.rodBend = 0;
    this.castCount = 0;
    this.escapedCount = 0;
    this.newSpecies = false;
    this.rollWind();
    this.stockAmbient();
  }

  get spot() { return SPOTS[this.spotIndex]; }
  get timeOfDay() { return TIMES[this.timeIndex]; }
  get quota() { return dayQuota(this.day); }
  get quotaMet() {
    return this.dayCatches.length >= this.quota.catches && this.dayShells >= this.quota.shells;
  }
  get castsLeftToday() {
    return (TIMES.length - this.timeIndex) * CASTS_PER_TIME - this.castsThisTime;
  }
  creelMultiplier() { return [1, 1.25, 1.6][this.gear.creel]; }
  maxCastX() { return [880, 1030, 1180][this.gear.rod]; }

  say(text, seconds = 3.2) { this.message = text; this.messageT = seconds; }
  showBanner(text, seconds = 1.6) { this.banner = text; this.bannerT = seconds; }
  rollWind() {
    this.wind = Math.round(this.rng.range(-3, 3) + this.spot.windBias);
    this.wind = clamp(this.wind, -4, 4);
  }

  speciesWeight(species, lureDepth) {
    const spotW = species.spots[this.spot.id] ?? 0.5;
    let timeW = species.times[this.timeOfDay.id] ?? 0.5;
    if (this.timeOfDay.id === 'night' && this.gear.lantern > 0) {
      timeW = Math.max(timeW, species.times.dusk * (this.gear.lantern === 2 ? 1.05 : 0.85));
    }
    const depthFit = Math.exp(-Math.pow((species.depth - lureDepth) * 2.6, 2));
    const farBonus = 1 + clamp((this.lure.landedX - 560) / 620, 0, 1) * (species.value > 30 ? 0.9 : 0.15);
    const lureBonus = species.value > 30 ? 1 + this.gear.lure * 0.45 : 1;
    return species.rarity * spotW * timeW * (0.12 + depthFit) * farBonus * lureBonus;
  }

  stockAmbient() {
    this.ambient = [];
    for (let i = 0; i < 9; i++) {
      const species = this.rng.weighted(SPECIES, (s) => this.speciesWeight(s, s.depth));
      this.ambient.push(this.makeAmbientFish(species));
    }
  }
  makeAmbientFish(species) {
    const dir = this.rng.chance(0.5) ? 1 : -1;
    return {
      species,
      x: this.rng.range(330, 1230),
      y: VIEW.waterY + 34 + species.depth * 250 + this.rng.range(-16, 16),
      dir,
      speed: this.rng.range(14, 34) * (1.25 - species.strength * 0.25),
      phase: this.rng.range(0, Math.PI * 2),
      scale: this.rng.range(0.55, 1.05),
      interested: false,
    };
  }

  startGame() {
    this.phase = 'aim';
    this.say('Hold SPACE or mouse to charge the cast. 1/2/3 change spot, B shop, L log.');
    this.sound?.ensure();
  }

  switchSpot(index) {
    if (this.phase !== 'aim' || index === this.spotIndex) return;
    this.spotIndex = index;
    this.rollWind();
    this.stockAmbient();
    this.say(`${this.spot.name} — ${this.spot.blurb}`);
    this.sound?.uiMove();
  }

  aimByMouse(mx, my) {
    if (this.phase !== 'aim') return;
    const dx = mx - ROD_TIP.x;
    const dy = ROD_TIP.y - my;
    if (dx > 30) this.angle = clamp(Math.atan2(dy, dx) * 180 / Math.PI, 18, 68);
  }
  nudgeAngle(delta) {
    if (this.phase === 'aim') this.angle = clamp(this.angle + delta, 18, 68);
  }

  pressPrimary() {
    this.sound?.ensure();
    if (this.overlay) { this.overlay = null; return; }
    if (this.phase === 'title') { this.startGame(); return; }
    if (this.phase === 'aim') {
      this.phase = 'charging';
      this.power = 0;
      this.powerDir = 1;
      return;
    }
    if (this.phase === 'waiting') { this.jigLure(); return; }
    if (this.phase === 'bite') { this.hookFish(); return; }
    if (this.phase === 'caught') { this.afterCatch(); return; }
    if (this.phase === 'dayend') { this.nextDay(); return; }
  }
  releasePrimary() {
    if (this.phase === 'charging') this.castLine();
  }

  castLine() {
    const rad = this.angle * Math.PI / 180;
    const speed = 330 + this.power * 640;
    this.lure.x = ROD_TIP.x;
    this.lure.y = ROD_TIP.y;
    this.lure.vx = Math.cos(rad) * speed;
    this.lure.vy = -Math.sin(rad) * speed;
    this.lure.depth = 0.12;
    this.phase = 'flying';
    this.castCount++;
    this.sound?.castWhoosh();
  }

  landLure() {
    this.lure.y = VIEW.waterY + 4;
    this.lure.landedX = clamp(this.lure.x + this.wind * 7, 360, this.maxCastX());
    this.lure.x = this.lure.landedX;
    this.phase = 'waiting';
    this.waitT = 0;
    this.bite = null;
    this.addRipple(this.lure.x, VIEW.waterY + 6, 1);
    this.burst(this.lure.x, VIEW.waterY, 14, '#dff6ff', 90);
    this.sound?.plop();
    const far = this.lure.landedX > 900 ? 'Far water. Something old may notice.' :
      this.lure.landedX > 640 ? 'A good cast, past the reed shadow.' : 'Near water. Small fish, quick answers.';
    this.say(`${far} W/S sets lure depth — match the fish you want.`);
    this.scheduleBite();
  }

  scheduleBite() {
    const species = this.rng.weighted(SPECIES, (s) => this.speciesWeight(s, this.lure.depth));
    const base = this.rng.range(2.6, 5.2) / (1 + this.gear.lure * 0.35);
    const depthFit = Math.exp(-Math.pow((species.depth - this.lure.depth) * 2.6, 2));
    this.bite = {
      species,
      timer: base * (1.35 - depthFit * 0.55),
      nibblesLeft: this.rng.int(1, 3),
      nibbleT: 0,
      state: 'coming',
    };
    let fish = this.ambient.find((f) => f.species.id === species.id);
    if (!fish) {
      fish = this.makeAmbientFish(species);
      fish.x = clamp(this.lure.x + this.rng.range(-260, 260), 350, 1240);
      this.ambient.push(fish);
    }
    fish.interested = true;
    this.bite.fish = fish;
  }

  jigLure() {
    // A twitch of the lure: draws the interested fish closer, risks a scare
    // if it is already mouthing the bait.
    this.lure.depth = clamp(this.lure.depth - 0.06, 0.05, this.spot.depthMax);
    this.addRipple(this.lure.x, VIEW.waterY + 6, 0.6);
    this.sound?.nibble();
    if (this.bite && this.bite.state === 'nibbling' && this.rng.chance(0.45)) {
      this.scareFish('Too eager — you twitched it out of its mouth.');
    } else if (this.bite) {
      this.bite.timer = Math.max(0.4, this.bite.timer - 0.7);
    }
  }

  setDepth(delta) {
    if (this.phase !== 'waiting' && this.phase !== 'bite') return;
    this.lure.depth = clamp(this.lure.depth + delta, 0.05, this.spot.depthMax);
  }

  scareFish(reason) {
    if (this.bite?.fish) this.bite.fish.interested = false;
    this.bite = null;
    this.say(reason + ' Reel in with R, or wait for another.');
    this.scheduleBite();
    this.bite.timer += 2.2;
  }

  startBite() {
    this.phase = 'bite';
    this.bite.state = 'biting';
    this.bite.window = 0.95 - Math.min(0.3, this.bite.species.strength * 0.12);
    this.showBanner('BITE!', 0.9);
    this.addRipple(this.lure.x, VIEW.waterY + 6, 1.8);
    this.burst(this.lure.x, VIEW.waterY, 20, '#ffffff', 130);
    this.sound?.bite();
  }

  hookFish() {
    const species = this.bite.species;
    const sizeT = Math.pow(this.rng.next(), 1.35);
    const size = Math.round(lerp(species.size[0], species.size[1], sizeT));
    const sizeBonus = 0.65 + sizeT * 1.1;
    const value = Math.max(1, Math.round(species.value * sizeBonus * this.creelMultiplier()));
    this.hooked = {
      species, size, value,
      distance: clamp((this.lure.landedX - 300) / 880, 0.38, 1),
      tension: 0.45,
      stamina: 1,
      state: 'calm',
      stateT: this.rng.range(1.2, 2.2),
      slackT: 0,
      breakT: 0,
      leapT: 0,
      x: this.lure.x,
      y: VIEW.waterY + 60 + species.depth * 120,
    };
    if (this.bite.fish) this.bite.fish.interested = false;
    this.bite = null;
    this.phase = 'reeling';
    this.showBanner('FISH ON!', 1.2);
    this.shake = 0.35;
    this.sound?.hookSet();
    this.say('Hold to reel. When it runs, LET GO — watch the tension bar.');
  }

  resolveCatch() {
    const h = this.hooked;
    const entry = { species: h.species, size: h.size, value: h.value, time: this.timeOfDay.name, spot: this.spot.name };
    this.lastCatch = entry;
    this.dayCatches.push(entry);
    this.totalCatches++;
    this.shells += h.value;
    this.dayShells += h.value;
    const record = this.journal[h.species.id];
    this.newSpecies = !record;
    if (record) {
      record.count++;
      record.best = Math.max(record.best, h.size);
    } else {
      this.journal[h.species.id] = { count: 1, best: h.size };
    }
    if (!this.bestCatch || h.value > this.bestCatch.value) this.bestCatch = entry;
    this.hooked = null;
    this.phase = 'caught';
    this.burst(430, VIEW.waterY - 30, 42, '#ffe9a3', 190);
    this.addRipple(400, VIEW.waterY + 8, 2.4);
    this.sound?.splash();
    this.sound?.catchFanfare(h.species.value >= 60);
    this.sound?.coin();
  }

  loseFish(kind) {
    const name = this.hooked?.species.name || 'fish';
    this.hooked = null;
    this.escapedCount++;
    this.phase = 'aim';
    this.resetLure();
    if (kind === 'snap') {
      this.showBanner('LINE SNAPPED!', 1.4);
      this.say(`The ${name} took your lure and the story with it. Ease off during runs.`);
      this.sound?.lineSnap();
    } else {
      this.showBanner('IT SLIPPED AWAY', 1.4);
      this.say(`Too much slack — the ${name} shook the hook. Keep gentle tension.`);
      this.sound?.escape();
    }
    this.advanceSun();
  }

  retrieveLure() {
    if (this.phase !== 'waiting' && this.phase !== 'bite') return;
    if (this.bite?.fish) this.bite.fish.interested = false;
    this.bite = null;
    this.phase = 'aim';
    this.resetLure();
    this.say('Reeled in empty. The sun moves on.');
    this.advanceSun();
  }

  resetLure() {
    this.lure.x = ROD_TIP.x;
    this.lure.y = ROD_TIP.y;
    this.power = 0;
  }

  afterCatch() {
    this.phase = 'aim';
    this.resetLure();
    this.advanceSun();
    if (this.phase === 'aim') {
      this.say(this.quotaMet
        ? 'Quota met for today — every further catch is gravy. B for the shop.'
        : `Catch counted: ${this.dayCatches.length}/${this.quota.catches} fish, ${this.dayShells}/${this.quota.shells} shells today.`);
    }
  }

  advanceSun() {
    this.castsThisTime++;
    this.rollWind();
    if (this.castsThisTime >= CASTS_PER_TIME) {
      this.castsThisTime = 0;
      this.timeIndex++;
      if (this.timeIndex >= TIMES.length) {
        this.finishDay();
        return;
      }
      this.stockAmbient();
      this.say(`${this.timeOfDay.name} over Moonmere. ${this.castsLeftToday} casts left today.`);
    }
  }

  finishDay() {
    const met = this.quotaMet;
    const bonus = met ? 40 + this.day * 15 : 0;
    this.shells += bonus;
    this.dayResult = {
      met, bonus,
      catches: this.dayCatches.length,
      shells: this.dayShells,
      quota: this.quota,
      best: this.dayCatches.reduce((a, c) => (!a || c.value > a.value ? c : a), null),
    };
    this.phase = 'dayend';
    this.sound?.dayEnd(met);
  }

  nextDay() {
    this.day++;
    this.timeIndex = 0;
    this.castsThisTime = 0;
    this.dayShells = 0;
    this.dayCatches = [];
    this.dayResult = null;
    this.phase = 'aim';
    this.resetLure();
    this.rollWind();
    this.stockAmbient();
    this.say(`Day ${this.day}. Quota: ${this.quota.catches} fish and ${this.quota.shells} shells before lantern night ends.`);
  }

  openOverlay(name) {
    if (this.phase === 'title' || this.phase === 'reeling') return;
    this.overlay = this.overlay === name ? null : name;
    this.sound?.uiMove();
  }

  buyGear(index) {
    const gear = GEAR[index];
    const tier = this.gear[gear.id];
    if (tier >= gear.tiers.length - 1) { this.say(`${gear.name} is already the best the shop sells.`); return; }
    const next = gear.tiers[tier + 1];
    if (this.shells < next.cost) {
      this.say(`The ${next.name} costs ${next.cost} shells — you carry ${this.shells}.`);
      this.sound?.denied();
      return;
    }
    this.shells -= next.cost;
    this.gear[gear.id]++;
    this.say(`${next.name} is yours: ${next.note}.`);
    this.sound?.buy();
  }

  addRipple(x, y, scale = 1) {
    this.ripples.push({ x, y, r: 4, max: 46 * scale, alpha: 0.75 });
  }
  burst(x, y, count, color, speed) {
    for (let i = 0; i < count; i++) {
      const a = this.rng.range(-Math.PI, 0);
      const v = this.rng.range(speed * 0.25, speed);
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
        life: this.rng.range(0.35, 0.9), maxLife: 0.9, color,
        size: this.rng.range(1.6, 4.2),
      });
    }
  }
  floater(x, y, text, color = '#ffe9a3') {
    this.floaters.push({ x, y, text, color, life: 1.6 });
  }

  update(dt, held) {
    if (this.paused) return;
    this.time += dt;
    if (this.frozen) {
      // Screenshot scenes hold a composed state while the water still moves.
      this.updateAmbient(dt);
      this.updateParticles(dt);
      return;
    }
    if (this.messageT > 0) this.messageT -= dt;
    if (this.bannerT > 0) this.bannerT -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 1.4);
    this.updateAmbient(dt);
    this.updateParticles(dt);
    if (this.overlay) return;

    if (this.phase === 'charging') {
      this.power += this.powerDir * dt * 0.85;
      if (this.power >= 1) { this.power = 1; this.powerDir = -1; }
      if (this.power <= 0) { this.power = 0; this.powerDir = 1; }
      this.rodBend = lerp(this.rodBend, this.power * 0.7, dt * 8);
    } else if (this.phase === 'reeling' && this.hooked) {
      this.rodBend = lerp(this.rodBend, 0.35 + this.hooked.tension * 0.85, dt * 6);
    } else {
      this.rodBend = lerp(this.rodBend, 0.06, dt * 4);
    }

    if (held.left) this.nudgeAngle(-38 * dt);
    if (held.right) this.nudgeAngle(38 * dt);
    if (held.up) this.setDepth(-0.45 * dt);
    if (held.down) this.setDepth(0.45 * dt);

    if (this.phase === 'flying') {
      this.lure.vy += 760 * dt;
      this.lure.vx += this.wind * 26 * dt;
      this.lure.x += this.lure.vx * dt;
      this.lure.y += this.lure.vy * dt;
      if (this.lure.y >= VIEW.waterY + 4 && this.lure.vy > 0) this.landLure();
    }

    if (this.phase === 'waiting' && this.bite) this.updateWaiting(dt);
    if (this.phase === 'bite' && this.bite) {
      this.bite.window -= dt;
      if (this.bite.window <= 0) {
        this.phase = 'waiting';
        this.scareFish('It tasted the hook and thought better of it.');
      }
    }
    if (this.phase === 'reeling' && this.hooked) this.updateReeling(dt, held.reel);
  }

  updateWaiting(dt) {
    this.waitT += dt;
    const bite = this.bite;
    bite.timer -= dt;
    if (bite.fish) {
      const targetY = VIEW.waterY + 26 + this.lure.depth * 250;
      bite.fish.x = lerp(bite.fish.x, this.lure.x + Math.sin(this.time * 1.7) * 26, dt * 0.8);
      bite.fish.y = lerp(bite.fish.y, targetY, dt * 0.8);
      bite.fish.dir = this.lure.x >= bite.fish.x ? 1 : -1;
    }
    if (bite.state === 'coming' && bite.timer <= 0) {
      if (bite.nibblesLeft > 0) {
        bite.state = 'nibbling';
        bite.nibbleT = this.rng.range(0.55, 1.05);
        bite.nibblesLeft--;
        this.addRipple(this.lure.x, VIEW.waterY + 6, 0.8);
        this.floater(this.lure.x, VIEW.waterY - 34, '· · ·', '#dff6ff');
        this.sound?.nibble();
      } else {
        this.startBite();
      }
    } else if (bite.state === 'nibbling') {
      bite.nibbleT -= dt;
      if (bite.nibbleT <= 0) {
        bite.state = 'coming';
        bite.timer = this.rng.range(0.5, 1.3);
      }
    }
    if (this.rng.chance(dt * 0.5)) this.addRipple(this.lure.x + this.rng.range(-8, 8), VIEW.waterY + 6, 0.45);
  }

  updateReeling(dt, holding) {
    const h = this.hooked;
    const strength = h.species.strength * (0.45 + h.stamina * 0.55);
    h.stateT -= dt;
    if (h.stateT <= 0) {
      if (h.state === 'calm') {
        h.state = 'telegraph';
        h.stateT = 0.65;
        this.floater(h.x, VIEW.waterY - 46, 'it’s about to run…', '#ffd9a0');
      } else if (h.state === 'telegraph') {
        h.state = 'running';
        h.stateT = this.rng.range(0.8, 1.5) * (0.7 + strength * 0.4);
        this.burst(h.x, VIEW.waterY, 16, '#ffffff', 150);
        this.sound?.splash();
      } else {
        h.state = 'calm';
        h.stateT = this.rng.range(1.1, 2.1) / (0.6 + strength * 0.5);
      }
    }

    const rodHelp = this.gear.rod * 0.16;
    if (holding) {
      const reelRate = 0.16 * (1.25 - strength * 0.32 + rodHelp);
      if (h.state === 'running') {
        h.distance += dt * 0.05 * strength;
        h.tension += dt * (0.85 + strength * 0.55 - rodHelp);
      } else {
        h.distance -= dt * reelRate;
        h.tension += dt * (0.34 + strength * 0.3 - rodHelp * 0.7);
        if (h.tension > 0.32 && h.tension < 0.85) h.stamina = Math.max(0.15, h.stamina - dt * 0.16);
      }
      if (this.rng.chance(dt * 14)) this.sound?.reelClick();
    } else {
      h.tension -= dt * (h.state === 'running' ? 0.55 : 0.8);
      if (h.state === 'running') h.distance += dt * 0.075 * strength;
      else h.distance += dt * 0.012;
    }
    h.tension = clamp(h.tension, 0, 1.15);
    h.distance = clamp(h.distance, 0, 1.05);

    if (h.tension >= 1) {
      h.breakT += dt;
      this.shake = Math.max(this.shake, 0.25);
      if (h.breakT > 0.32 + this.gear.rod * 0.14) { this.loseFish('snap'); return; }
    } else {
      h.breakT = Math.max(0, h.breakT - dt * 2);
    }
    if (h.tension < 0.07 && h.state !== 'running') {
      h.slackT += dt;
      if (h.slackT > 2.6) { this.loseFish('slack'); return; }
    } else {
      h.slackT = Math.max(0, h.slackT - dt * 2);
    }

    h.x = lerp(392, this.lure.landedX, h.distance);
    const targetY = VIEW.waterY + 26 + h.species.depth * 190 * h.distance;
    h.y = lerp(h.y, targetY + Math.sin(this.time * 6) * 7, dt * 3);
    h.leapT -= dt;
    if (h.distance < 0.3 && h.leapT <= 0 && this.rng.chance(dt * 1.6)) {
      h.leapT = 0.85;
      this.burst(h.x, VIEW.waterY, 24, '#eaf9ff', 210);
      this.addRipple(h.x, VIEW.waterY + 7, 1.6);
      this.sound?.splash();
    }
    if (h.distance <= 0.03) this.resolveCatch();
  }

  updateAmbient(dt) {
    for (const fish of this.ambient) {
      if (fish.interested) continue;
      fish.x += fish.dir * fish.speed * dt;
      fish.phase += dt * 3;
      if (fish.x > 1260) fish.dir = -1;
      if (fish.x < 330) fish.dir = 1;
    }
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      p.life -= dt;
      p.vy += 520 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const r of this.ripples) {
      r.r += dt * 52;
      r.alpha = 0.75 * (1 - r.r / r.max);
    }
    this.ripples = this.ripples.filter((r) => r.r < r.max);
    for (const f of this.floaters) {
      f.life -= dt;
      f.y -= dt * 26;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }

  journalCount() { return Object.keys(this.journal).length; }
}
