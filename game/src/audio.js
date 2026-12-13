// Fully synthesized WebAudio: water, line, fish. No audio files, no network.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startWaterBed();
    return true;
  }
  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
  tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }
  noise(dur, gain = 0.12, filterFreq = 900, delay = 0, type = 'lowpass') {
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(this.master);
    src.start(t0);
  }
  startWaterBed() {
    // A slow filtered-noise wash, lapping against the dock.
    const len = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = last * 0.97 + (Math.random() * 2 - 1) * 0.03;
      data[i] = last * 2.4;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const g = this.ctx.createGain();
    g.gain.value = 0.055;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.13;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain).connect(g.gain);
    src.connect(filter).connect(g).connect(this.master);
    src.start();
    lfo.start();
  }
  castWhoosh() { this.noise(0.45, 0.1, 1600, 0, 'bandpass'); }
  plop(big = false) {
    this.tone(big ? 220 : 340, 0.22, 'sine', 0.2, 70);
    this.noise(0.25, big ? 0.16 : 0.08, 700);
  }
  nibble() { this.tone(880, 0.07, 'triangle', 0.07, 660); }
  bite() {
    this.tone(1320, 0.16, 'triangle', 0.2, 990);
    this.tone(1760, 0.2, 'sine', 0.14, null, 0.06);
    this.plop(true);
  }
  hookSet() { this.noise(0.18, 0.14, 2200, 0, 'highpass'); this.tone(520, 0.14, 'triangle', 0.12, 780); }
  reelClick() { this.tone(1900, 0.03, 'square', 0.025); }
  splash() { this.noise(0.4, 0.15, 900); this.tone(300, 0.3, 'sine', 0.1, 110); }
  lineSnap() {
    this.noise(0.12, 0.2, 3000, 0, 'highpass');
    this.tone(1400, 0.35, 'sawtooth', 0.08, 240);
  }
  escape() { this.tone(660, 0.4, 'triangle', 0.12, 330); this.splash(); }
  catchFanfare(rare = false) {
    const notes = rare ? [523, 659, 784, 1047, 1319] : [523, 659, 784, 1047];
    notes.forEach((n, i) => this.tone(n, 0.34, 'triangle', 0.16, null, i * 0.09));
    this.noise(0.5, 0.06, 5000, 0.1, 'highpass');
  }
  coin() {
    this.tone(1568, 0.1, 'square', 0.06);
    this.tone(2093, 0.22, 'square', 0.06, null, 0.07);
  }
  buy() { this.coin(); this.tone(784, 0.25, 'triangle', 0.12, null, 0.12); }
  denied() { this.tone(196, 0.25, 'triangle', 0.14, 147); }
  uiMove() { this.tone(740, 0.05, 'triangle', 0.05); }
  dayEnd(good) {
    const notes = good ? [392, 523, 659, 784] : [392, 330, 262];
    notes.forEach((n, i) => this.tone(n, 0.5, 'sine', 0.14, null, i * 0.16));
  }
}
