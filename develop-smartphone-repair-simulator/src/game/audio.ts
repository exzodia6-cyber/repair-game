// @ts-nocheck
// Процедурный звук: музыка, дождь, улица и эффекты (WebAudio, без внешних файлов)
class AudioEngine {
  ctx: AudioContext | null = null; master: GainNode; musicG: GainNode; sfxG: GainNode; rainG: GainNode; streetG: GainNode;
  vol = { music: 0.5, sfx: 0.7, master: 0.8 };
  noise: AudioBuffer; musicOn = false; step = 0; nextT = 0; timer: any = null; delay: DelayNode;
  rain = 0; street = 0.3; last: Record<string, number> = {};

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || (window as any).webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.connect(c.destination);
    this.musicG = c.createGain(); this.musicG.connect(this.master);
    this.sfxG = c.createGain(); this.sfxG.connect(this.master);
    this.rainG = c.createGain(); this.rainG.gain.value = 0; this.rainG.connect(this.master);
    this.streetG = c.createGain(); this.streetG.gain.value = 0; this.streetG.connect(this.master);
    const len = c.sampleRate * 2; this.noise = c.createBuffer(1, len, c.sampleRate); const d = this.noise.getChannelData(0);
    let b0 = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = 0.97 * b0 + 0.03 * w; d[i] = w * 0.6 + b0 * 3; }
    // дождь
    const rs = c.createBufferSource(); rs.buffer = this.noise; rs.loop = true;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1200; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000;
    rs.connect(hp); hp.connect(lp); lp.connect(this.rainG); rs.start();
    // улица
    const ss = c.createBufferSource(); ss.buffer = this.noise; ss.loop = true; ss.playbackRate.value = 0.5;
    const sl = c.createBiquadFilter(); sl.type = 'lowpass'; sl.frequency.value = 380; ss.connect(sl); sl.connect(this.streetG); ss.start();
    this.delay = c.createDelay(1); this.delay.delayTime.value = 0.42; const fb = c.createGain(); fb.gain.value = 0.35; const dl = c.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 1800;
    this.delay.connect(dl); dl.connect(fb); fb.connect(this.delay); dl.connect(this.musicG);
    this.apply();
  }
  apply() {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.vol.master, t, 0.05);
    this.musicG.gain.setTargetAtTime(this.vol.music * 0.5, t, 0.1);
    this.sfxG.gain.setTargetAtTime(this.vol.sfx, t, 0.05);
    this.rainG.gain.setTargetAtTime(this.rain * 0.22 * this.vol.sfx, t, 0.5);
    this.streetG.gain.setTargetAtTime(this.street * 0.5 * this.vol.sfx, t, 0.5);
  }
  setVol(m: number, s: number) { this.vol.music = m; this.vol.sfx = s; this.apply(); }
  setAmb(rain: number, street: number) { this.rain = rain; this.street = street; this.apply(); }

  tone(f: number, dur: number, type: OscillatorType = 'sine', vol = 0.2, o: any = {}) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + (o.at || 0);
    const os = c.createOscillator(), g = c.createGain(); os.type = type; os.frequency.setValueAtTime(f, t);
    if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (o.atk || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let n: AudioNode = os; if (o.lp) { const f2 = c.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = o.lp; os.connect(f2); n = f2; }
    n.connect(g); g.connect(o.dest || this.sfxG); os.start(t); os.stop(t + dur + 0.05);
  }
  nz(dur: number, vol = 0.2, o: any = {}) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + (o.at || 0);
    const s = c.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = o.rate || 1;
    const f = c.createBiquadFilter(); f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 2000, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur); f.Q.value = o.q || 1;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (o.atk || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(o.dest || this.sfxG); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  sfx(n: string, p: any = 0) {
    if (!this.ctx || this.vol.sfx <= 0) return;
    const now = performance.now(); const lim: any = { scrub: 60, solder: 80, blip: 25, step: 120 };
    if (lim[n] && this.last[n] && now - this.last[n] < lim[n]) return; this.last[n] = now;
    switch (n) {
      case 'click': this.tone(1500, 0.03, 'square', 0.05); break;
      case 'tick': this.tone(900, 0.02, 'square', 0.04); break;
      case 'blip': this.tone(p || 380, 0.04, 'square', 0.035, { lp: 2500 }); break;
      case 'pick': this.nz(0.05, 0.12, { f: 3000, q: 2 }); this.tone(500, 0.05, 'triangle', 0.08); break;
      case 'put': this.nz(0.06, 0.18, { f: 900, q: 1 }); this.tone(220, 0.07, 'triangle', 0.1); break;
      case 'bell': [2093, 2637, 3136].forEach((f, i) => this.tone(f, 1.4, 'sine', 0.09 / (i + 1), { at: i * 0.02 })); this.tone(1046, 1.6, 'sine', 0.06); break;
      case 'step': this.nz(0.09, 0.22, { f: 260, type: 'lowpass', q: 0.5 }); break;
      case 'screw': for (let i = 0; i < 5; i++) { this.tone(1800 + (i % 2) * 250, 0.025, 'square', 0.035, { at: i * 0.055 }); this.nz(0.03, 0.04, { f: 5000, at: i * 0.055 }); } break;
      case 'screwin': for (let i = 0; i < 4; i++) this.tone(1500 + i * 120, 0.025, 'square', 0.035, { at: i * 0.05 }); this.tone(500, 0.06, 'triangle', 0.1, { at: 0.22 }); break;
      case 'drop': this.tone(2600, 0.06, 'sine', 0.1); this.tone(3400, 0.05, 'sine', 0.07, { at: 0.07 }); this.tone(2900, 0.04, 'sine', 0.05, { at: 0.13 }); break;
      case 'pop': this.tone(520, 0.12, 'sine', 0.22, { to: 90 }); this.nz(0.05, 0.2, { f: 700 }); break;
      case 'snap': this.tone(1100, 0.03, 'square', 0.07); this.tone(700, 0.05, 'square', 0.06, { at: 0.03 }); this.nz(0.03, 0.1, { f: 4000 }); break;
      case 'buzz': for (let i = 0; i < 3; i++) this.tone(82, 0.22, 'sawtooth', 0.12, { at: i * 0.3, lp: 400 }); break;
      case 'cash': this.nz(0.08, 0.2, { f: 2500, at: 0 }); this.tone(1568, 0.5, 'triangle', 0.14, { at: 0.1 }); this.tone(2093, 0.6, 'triangle', 0.12, { at: 0.18 }); break;
      case 'coin': this.tone(1760, 0.12, 'square', 0.07); this.tone(2349, 0.25, 'square', 0.07, { at: 0.07 }); break;
      case 'notify': this.tone(988, 0.15, 'sine', 0.14); this.tone(1319, 0.3, 'sine', 0.14, { at: 0.12 }); break;
      case 'error': this.tone(150, 0.25, 'sawtooth', 0.12, { lp: 700 }); this.tone(110, 0.3, 'sawtooth', 0.12, { at: 0.12, lp: 700 }); break;
      case 'good': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.13, { at: i * 0.09 })); break;
      case 'bad': [392, 330, 262].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.13, { at: i * 0.13 })); break;
      case 'solder': this.nz(0.1, 0.12, { f: 7000, type: 'highpass' }); break;
      case 'scrub': this.nz(0.08, 0.16, { f: 2200 + Math.random() * 1500, q: 0.7 }); break;
      case 'wipe': this.nz(0.12, 0.12, { f: 1200, q: 0.5 }); break;
      case 'door': this.nz(0.25, 0.2, { f: 150, type: 'lowpass' }); this.tone(90, 0.2, 'sine', 0.2, { to: 60 }); break;
      case 'paper': this.nz(0.15, 0.14, { f: 4500, to: 2000, q: 0.4 }); break;
      case 'boot': [330, 440, 554, 659].forEach((f, i) => this.tone(f, 0.18, 'sine', 0.1, { at: i * 0.1 })); break;
      case 'off': this.tone(500, 0.2, 'sine', 0.1, { to: 150 }); break;
      case 'thunder': this.nz(2.2, 0.5, { f: 200, to: 60, type: 'lowpass', atk: 0.3 }); break;
      case 'car': this.nz(1.6, 0.16, { f: 300, to: 800, type: 'bandpass', atk: 0.6, q: 0.6 }); break;
      case 'beep': this.tone(p || 880, 0.22, 'sine', 0.16); break;
      case 'ring': for (let i = 0; i < 2; i++) { this.tone(440, 0.4, 'sine', 0.1, { at: i * 0.6 }); this.tone(480, 0.4, 'sine', 0.1, { at: i * 0.6 }); } break;
      case 'shutter': this.nz(0.04, 0.2, { f: 3000 }); this.nz(0.05, 0.2, { f: 2000, at: 0.07 }); break;
      case 'power': this.tone(60, 0.5, 'sawtooth', 0.04, { lp: 300 }); break;
      case 'meter': this.tone(1200, 0.05, 'square', 0.04); break;
    }
  }
  // музыка
  startMusic() {
    if (!this.ctx || this.musicOn) return; this.musicOn = true; this.nextT = this.ctx.currentTime + 0.1; this.step = 0;
    this.timer = setInterval(() => this.sched(), 120);
  }
  stopMusic() { this.musicOn = false; clearInterval(this.timer); }
  chords = [[57, 60, 64, 67, 71], [53, 57, 60, 64, 67], [48, 55, 59, 64, 67], [55, 59, 62, 66, 69]];
  mtof(m: number) { return 440 * Math.pow(2, (m - 69) / 12); }
  sched() {
    const c = this.ctx; if (!c || !this.musicOn) return; const spb = 60 / 74 / 4;
    while (this.nextT < c.currentTime + 0.35) {
      const s = this.step % 64, bar = Math.floor(s / 16) % 4, st = s % 16, ch = this.chords[bar], t = this.nextT - c.currentTime;
      const dest = this.musicG;
      if (st === 0) { ch.forEach((m, i) => this.tone(this.mtof(m + 0), spb * 15, 'triangle', 0.05, { at: t + i * 0.012, atk: 0.2, lp: 1400, dest })); this.tone(this.mtof(ch[0] - 24), spb * 7, 'sine', 0.22, { at: t, dest, atk: 0.02 }); }
      if (st === 8) this.tone(this.mtof(ch[0] - 24), spb * 6, 'sine', 0.16, { at: t, dest, atk: 0.02 });
      if (st === 0 || st === 10) this.tone(120, 0.18, 'sine', 0.3, { at: t, to: 42, dest });
      if (st === 4 || st === 12) this.nz(0.14, 0.06, { at: t, f: 1800, q: 0.8, dest });
      if (st % 2 === 0) this.nz(0.03, 0.025, { at: t, f: 8000, type: 'highpass', dest });
      // мелодия
      if ((st % 4 === 2 || st === 7 || st === 13) && Math.random() < 0.5) { const sc = [0, 3, 5, 7, 10, 12, 15]; const m = 69 + sc[(Math.random() * sc.length) | 0] + (bar === 1 ? -4 : bar === 2 ? -9 : bar === 3 ? -2 : 0); const f = this.mtof(m); this.tone(f, 0.5, 'triangle', 0.09, { at: t, lp: 2200, dest }); this.tone(f, 0.5, 'triangle', 0.05, { at: t, lp: 2200, dest: this.delay }); }
      this.nextT += spb; this.step++;
    }
  }
}
export const A = new AudioEngine();
