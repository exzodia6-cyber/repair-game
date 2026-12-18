// @ts-nocheck
// Мир мастерской: стены, окно с улицей, дверь, прилавок, освещение
import { W, H, R, P, ell, rr, rro, line, trap, circle, ring, dither, mk, cx, rng, shade, mix, noiseTex, text, money, fmtTime } from './gfx';
import { S, upg } from './state';

export const REG = { x: 26, y: 262, w: 106, h: 72 };
export const NOTE = { x: 150, y: 292, w: 88, h: 50 };
export const MON = { x: 452, y: 244, w: 132, h: 96 };
export const PHSPOT = { x: 320, y: 298 };
export const CAL = { x: 372, y: 38, w: 32, h: 42 };
export const CLOCK = { x: 320, y: 22, r: 15 };
export const SHOW = { x: 14, y: 188, w: 172, h: 64 };
export const SHELF = { x: 402, y: 44, w: 96, h: 150 };
export const DOOR = { x: 508, y: 26, w: 104, h: 226 };
export const WIN = { x: 14, y: 36, w: 172, h: 140 };
export const SIGN = { x: 516, y: 120, w: 40, h: 22 };

const KEYS = [[9, '#f7d9a0', '#bcd8e8'], [12, '#8fc4e6', '#d6ecf6'], [16, '#86b4d6', '#f0e0b8'], [18, '#e8905c', '#f8cf86'], [19.2, '#9a5a7a', '#f0925e'], [20.5, '#262a58', '#a8586a']];
export function skyCols(min: number, weather: string) {
  const h = min / 60; let a = KEYS[0], b = KEYS[0];
  for (let i = 0; i < KEYS.length - 1; i++) if (h >= KEYS[i][0] && h <= KEYS[i + 1][0]) { a = KEYS[i]; b = KEYS[i + 1]; }
  if (h > 20.5) a = b = KEYS[5]; if (h < 9) a = b = KEYS[0];
  const t = a === b ? 0 : (h - a[0]) / (b[0] - a[0]);
  let top = mix(a[1], b[1], t), bot = mix(a[2], b[2], t);
  const dark = h > 18 ? Math.min(1, (h - 18) / 2.5) : 0;
  if (weather !== 'sun') { const g = weather === 'cloud' ? 0.45 : 0.75; const gc = mix('#7e8a96', '#2c323c', dark); top = mix(top, gc, g); bot = mix(bot, mix('#a4aeb6', '#3c4250', dark), g * 0.9); }
  return [top, bot, dark];
}
export function ambient(min: number, weather: string) {
  const h = min / 60; let col = '#ffffff';
  if (h < 11) col = mix('#ffd9a8', '#ffffff', (h - 9) / 2);
  else if (h < 16) col = '#ffffff';
  else if (h < 18.5) col = mix('#ffffff', '#ffc890', (h - 16) / 2.5);
  else col = mix('#ffc890', '#6a6aa8', Math.min(1, (h - 18.5) / 1.7));
  if (weather === 'rain') col = mix(col, '#9aa6c0', 0.4); if (weather === 'storm') col = mix(col, '#7a86a8', 0.55);
  if (S.blackout > 0) col = mix(col, '#2a2a40', 0.75);
  return col;
}

export class World {
  wall: any; counter: any; key = ''; t = 0; cars: any[] = []; walkers: any[] = []; drops: any[] = []; rain: any[] = []; clouds: any[] = [];
  door = 0; doorTarget = 0; steam: any[] = []; lightning = 0; nextCar = 1; nextWalker = 2; flick = 0;
  constructor() { for (let i = 0; i < 90; i++) this.rain.push({ x: Math.random() * W, y: Math.random() * H, s: 5 + Math.random() * 4 }); for (let i = 0; i < 5; i++) this.clouds.push({ x: Math.random() * 640, y: 40 + Math.random() * 40, s: 2 + Math.random() * 3, w: 30 + Math.random() * 30 }); for (let i = 0; i < 12; i++) this.drops.push({ x: WIN.x + 4 + Math.random() * (WIN.w - 8), y: WIN.y + Math.random() * WIN.h, s: Math.random() * 0.6 + 0.1, l: 3 + Math.random() * 4 }); }
  rebuild() { this.key = JSON.stringify(S.upg); this.wall = this.buildWall(); this.counter = this.buildCounter(); }
  update(dt: number) {
    if (this.key !== JSON.stringify(S.upg) || !this.wall) this.rebuild();
    this.t += dt; this.door += (this.doorTarget - this.door) * Math.min(1, dt * 6);
    this.nextCar -= dt; if (this.nextCar < 0) { const dir = Math.random() < 0.5 ? 1 : -1; this.cars.push({ x: dir > 0 ? -50 : 700, dir, v: 50 + Math.random() * 50, col: ['#b8452f', '#3d6fae', '#d9b73c', '#5a7a5a', '#cfcfcf', '#2a2a2a', '#8a4a8a'][(Math.random() * 7) | 0], lane: Math.random() < 0.5 ? 0 : 1 }); this.nextCar = 3 + Math.random() * 6; if (Math.random() < 0.7) import('./audio').then(m => m.A.sfx('car')); }
    this.cars.forEach(c => c.x += c.dir * c.v * dt); this.cars = this.cars.filter(c => c.x > -80 && c.x < 730);
    this.nextWalker -= dt; if (this.nextWalker < 0) { const dir = Math.random() < 0.5 ? 1 : -1; this.walkers.push({ x: dir > 0 ? -10 : 650, dir, v: 14 + Math.random() * 10, col: ['#c24a5a', '#4a6a9a', '#6a8a4a', '#d6a32b', '#5a4a6a'][(Math.random() * 5) | 0], umb: S.weather === 'rain' || S.weather === 'storm', ph: Math.random() * 6 }); this.nextWalker = 4 + Math.random() * 7; }
    this.walkers.forEach(w => w.x += w.dir * w.v * dt); this.walkers = this.walkers.filter(w => w.x > -30 && w.x < 670);
    const rainy = S.weather === 'rain' || S.weather === 'storm';
    this.rain.forEach(r => { r.y += r.s * 60 * dt * (S.weather === 'storm' ? 1.4 : 1); r.x -= 8 * dt * 3; if (r.y > H) { r.y = -10; r.x = Math.random() * (W + 30); } });
    this.drops.forEach(d => { if (rainy) { d.y += d.s * 8 * dt; if (d.y > WIN.y + WIN.h) { d.y = WIN.y; d.x = WIN.x + 4 + Math.random() * (WIN.w - 8); } } });
    this.clouds.forEach(c => { c.x += c.s * dt; if (c.x > 700) c.x = -60; });
    if (S.weather === 'storm') { if (Math.random() < dt * 0.12) { this.lightning = 1; import('./audio').then(m => setTimeout(() => m.A.sfx('thunder'), 400)); } }
    this.lightning = Math.max(0, this.lightning - dt * 3);
    if (Math.random() < dt * 3) this.steam.push({ x: 597 + Math.random() * 5, y: 296, a: 1, v: 6 + Math.random() * 4 });
    this.steam.forEach(s => { s.y -= s.v * dt; s.x += Math.sin(s.y * 0.3 + this.t) * 0.3; s.a -= dt * 0.7; }); this.steam = this.steam.filter(s => s.a > 0);
  }
  // ---------- улица ----------
  street(c: any, x: number, y: number, w: number, h: number) {
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    const [top, bot, dark] = skyCols(S.min, S.weather);
    const bands = 16; for (let i = 0; i < bands; i++) R(c, mix(top, bot, i / (bands - 1)), x, y + (h * 0.78 * i) / bands, w, Math.ceil(h * 0.78 / bands) + 1);
    if (S.weather === 'sun' || S.weather === 'cloud') { const sunx = x + w * 0.3 + (S.min - 540) * 0.1; if (dark < 0.5) { circle(c, sunx, y + 20 + Math.max(0, (S.min / 60 - 16)) * 14, 9, mix('#fff3c0', '#ffb070', Math.max(0, (S.min / 60 - 15) / 4))); } }
    this.clouds.forEach(cl => { const col = S.weather === 'sun' ? '#ffffffcc' : mix('#b6bcc6', '#4a505c', dark); R(c, col, cl.x - 640 + x - x + (x > 400 ? 0 : 0), y + cl.y - 30, cl.w, 6); R(c, col, cl.x + 8 - 640, y + cl.y - 34, cl.w - 14, 5); R(c, col, cl.x, y + cl.y - 30, cl.w, 6); R(c, col, cl.x + 8, y + cl.y - 34, cl.w - 14, 5); });
    // далёкие дома
    const r = rng(7); const gy = y + h - 34;
    for (let i = 0; i < 14; i++) { const bx = i * 34 - 10, bw = 30 + ((i * 7) % 12), bh = 38 + ((i * 13) % 40); R(c, mix(mix('#8a96a8', '#4a5468', dark), mix(top, '#8a96a8', 0.5), 0.35), bx, gy - bh, bw, bh); }
    // ближние дома
    const cols = ['#a0624a', '#8a7a5a', '#6a7a8a', '#9a8a6a'];
    for (let i = 0; i < 6; i++) {
      const bx = i * 80 - 14, bw = 70, bh = 62 + ((i * 17) % 24), col = mix(cols[i % 4], '#2a2a40', dark * 0.55 + (S.weather === 'sun' ? 0 : 0.15));
      R(c, col, bx, gy - bh, bw, bh); R(c, shade(col, -0.25), bx, gy - bh, bw, 3); R(c, shade(col, 0.12), bx, gy - bh + 3, 2, bh);
      for (let wy = 0; wy < 3; wy++) for (let wx = 0; wx < 4; wx++) { const lit = dark > 0.25 && (i + wx + wy * 2) % 3 !== 0; R(c, lit ? '#ffd98a' : mix('#7a9ab0', '#202840', dark * 0.8), bx + 6 + wx * 16, gy - bh + 8 + wy * 18, 9, 11); R(c, shade(col, -0.35), bx + 6 + wx * 16, gy - bh + 8 + wy * 18 + 5, 9, 1); }
    }
    // фонарь
    const lx = x + w * 0.76; R(c, '#2a2e34', lx, gy - 54, 2, 54); R(c, '#2a2e34', lx - 6, gy - 56, 8, 2); if (dark > 0.2) { R(c, '#ffe2a0', lx - 7, gy - 54, 6, 2); dither(c, 'rgba(255,220,140,.35)', lx - 16, gy - 54, 22, 26); }
    // дорога и тротуар
    R(c, mix('#5a5e66', '#22262e', dark * 0.7), x, gy, w, 40); R(c, mix('#a09a8e', '#4a4a56', dark * 0.7), x, gy - 1, w, 10); R(c, mix('#7a756c', '#34343e', dark * 0.7), x, gy + 9, w, 2);
    for (let i = 0; i < 12; i++) R(c, mix('#c8c0a0', '#6a6a70', dark * 0.6), x + ((i * 28 - this.t * 0) % 400), gy + 26, 14, 2);
    // пешеходы
    this.walkers.forEach(wk => { const wx = Math.round(wk.x), wy = gy - 2, st = Math.sin(this.t * 7 + wk.ph) > 0;
      R(c, '#30303a', wx - 2, wy - 8, 2, 8 + (st ? 0 : -1)); R(c, '#30303a', wx + 1, wy - 8, 2, 8 + (st ? -1 : 0)); R(c, wk.col, wx - 3, wy - 18, 7, 11); ell(c, wx, wy - 21, 3, 3, '#e0b090'); R(c, '#2a2018', wx - 3, wy - 24, 7, 2);
      if (wk.umb) { R(c, '#2a2a2a', wx, wy - 33, 1, 12); rr(c, wx - 10, wy - 36, 21, 5, 3, mix(wk.col, '#202030', 0.2)); } });
    // машины
    this.cars.forEach(cr => { const cy = gy + 12 + cr.lane * 11, d = cr.dir, bx = Math.round(cr.x), col = mix(cr.col, '#20203a', dark * 0.45);
      R(c, 'rgba(0,0,0,.3)', bx, cy + 12, 40, 3); rr(c, bx, cy, 40, 12, 3, col); rr(c, bx + 8, cy - 7, 22, 9, 3, shade(col, -0.1)); R(c, mix('#9ac4d8', '#2a3a50', dark), bx + 10, cy - 5, 8, 6); R(c, mix('#9ac4d8', '#2a3a50', dark), bx + 20, cy - 5, 8, 6);
      R(c, shade(col, 0.25), bx + 2, cy + 1, 36, 1); circle(c, bx + 9, cy + 12, 4, '#15151a'); circle(c, bx + 31, cy + 12, 4, '#15151a'); circle(c, bx + 9, cy + 12, 1, '#9a9a9a'); circle(c, bx + 31, cy + 12, 1, '#9a9a9a');
      const hx = d > 0 ? bx + 38 : bx; R(c, dark > 0.15 ? '#fff0b0' : '#e8e0c0', hx, cy + 3, 2, 3); R(c, '#c02020', d > 0 ? bx : bx + 38, cy + 3, 2, 3); if (dark > 0.15) dither(c, 'rgba(255,240,170,.4)', d > 0 ? bx + 40 : bx - 14, cy + 1, 14, 8); });
    // дождь
    if (S.weather === 'rain' || S.weather === 'storm') { c.fillStyle = 'rgba(190,210,235,.55)'; this.rain.forEach(r => { c.fillRect(Math.round(r.x), Math.round(r.y), 1, 6); }); R(c, 'rgba(60,70,90,.18)', x, y, w, h); }
    if (this.lightning > 0.3) R(c, 'rgba(255,255,255,' + (this.lightning * 0.7) + ')', x, y, w, h);
    c.restore();
  }
  // ---------- стена (статика) ----------
  buildWall() {
    const k = mk(W, 262), c = cx(k); const reno = upg('reno'), sh = upg('shelf'), sw = upg('show');
    const base = reno ? '#b5a07c' : '#8d7b62';
    c.drawImage(noiseTex(W, 262, base, 11, reno ? 0.025 : 0.05), 0, 0);
    const r = rng(33);
    // ромбовидные обои после ремонта / пятна до
    if (reno) { for (let y = 16; y < 196; y += 12) for (let x = ((y / 12) & 1) * 6; x < W; x += 12) { R(c, shade(base, 0.07), x + 4, y + 4, 2, 2); R(c, shade(base, -0.05), x + 4, y + 6, 2, 1); } }
    else { for (let i = 0; i < 26; i++) { const x = r() * W, y = 16 + r() * 170, w = 10 + r() * 40, hh = 6 + r() * 20; dither(c, 'rgba(60,40,20,.28)', x, y, w, hh, i & 1); } for (let i = 0; i < 8; i++) { let x = r() * W, y = 16 + r() * 100; for (let j = 0; j < 14; j++) { P(c, '#3d2f20', x, y); x += (r() * 3 - 1) | 0; y += 1 + (r() * 2 | 0); } } for (let i = 0; i < 6; i++) R(c, '#a89574', r() * W, 20 + r() * 160, 6 + r() * 12, 4 + r() * 8); }
    // потолок
    R(c, reno ? '#e9e0cc' : '#a49c88', 0, 0, W, 14); R(c, reno ? '#c0b496' : '#6e6450', 0, 14, W, 3); R(c, 'rgba(255,255,255,.18)', 0, 0, W, 1); for (let x = 0; x < W; x += 64) R(c, 'rgba(0,0,0,.12)', x, 0, 1, 14);
    // труба под потолком
    R(c, '#59606a', 0, 19, W, 4); R(c, '#8a929c', 0, 19, W, 1); R(c, '#3a4048', 0, 22, W, 1); for (let x = 60; x < W; x += 190) { R(c, '#3a4048', x, 18, 3, 6); }
    // панели
    const pc = reno ? '#4a7f78' : '#3c635a';
    R(c, pc, 0, 196, W, 66); for (let x = 0; x < W; x += 34) { R(c, shade(pc, 0.1), x + 1, 202, 30, 1); R(c, shade(pc, -0.25), x + 1, 255, 30, 1); R(c, shade(pc, -0.18), x + 32, 202, 2, 54); } R(c, '#d6c8a0', 0, 194, W, 4); R(c, '#fff0c8', 0, 194, W, 1); R(c, '#8a7a56', 0, 197, W, 1);
    if (!reno) for (let i = 0; i < 40; i++) R(c, 'rgba(20,10,0,.25)', r() * W, 200 + r() * 55, 2 + r() * 5, 1);
    // дыры окон
    c.globalCompositeOperation = 'destination-out'; R(c, '#000', WIN.x, WIN.y, WIN.w, WIN.h); R(c, '#000', DOOR.x + 6, DOOR.y + 6, DOOR.w - 12, DOOR.h - 6); c.globalCompositeOperation = 'source-over';
    // окно: рама
    const wf = '#e8dfc8';
    R(c, '#2a2118', WIN.x - 5, WIN.y - 5, WIN.w + 10, 5); R(c, '#2a2118', WIN.x - 5, WIN.y - 5, 5, WIN.h + 10); R(c, '#2a2118', WIN.x + WIN.w, WIN.y - 5, 5, WIN.h + 10); R(c, '#2a2118', WIN.x - 5, WIN.y + WIN.h, WIN.w + 10, 5);
    R(c, wf, WIN.x - 4, WIN.y - 4, WIN.w + 8, 4); R(c, wf, WIN.x - 4, WIN.y - 4, 4, WIN.h + 8); R(c, shade(wf, -0.2), WIN.x + WIN.w, WIN.y - 4, 4, WIN.h + 8); R(c, shade(wf, -0.25), WIN.x - 4, WIN.y + WIN.h, WIN.w + 8, 4);
    R(c, wf, WIN.x + WIN.w / 2 - 2, WIN.y, 4, WIN.h); R(c, shade(wf, -0.2), WIN.x + WIN.w / 2 + 1, WIN.y, 1, WIN.h); R(c, wf, WIN.x, WIN.y + 62, WIN.w, 3);
    R(c, '#c9bfa6', WIN.x - 9, WIN.y + WIN.h + 5, WIN.w + 18, 5); R(c, '#fff4d8', WIN.x - 9, WIN.y + WIN.h + 5, WIN.w + 18, 1); R(c, '#5a4a36', WIN.x - 9, WIN.y + WIN.h + 10, WIN.w + 18, 2);
    // цветок на подоконнике
    rr(c, WIN.x + 14, WIN.y + WIN.h - 10, 16, 15, 2, '#b8522e'); R(c, '#8a3a1e', WIN.x + 14, WIN.y + WIN.h - 10, 16, 2); for (let i = 0; i < 5; i++) { line(c, WIN.x + 22, WIN.y + WIN.h - 10, WIN.x + 14 + i * 4, WIN.y + WIN.h - 26 - (i % 2) * 4, '#3f8a4a', 2); circle(c, WIN.x + 14 + i * 4, WIN.y + WIN.h - 27 - (i % 2) * 4, 2, '#5aa85a'); } R(c, '#e8506a', WIN.x + 22, WIN.y + WIN.h - 32, 3, 3);
    // шторы
    R(c, '#7a3a3a', WIN.x - 4, WIN.y - 2, 18, WIN.h - 4); R(c, '#5a2a2a', WIN.x + 4, WIN.y - 2, 2, WIN.h - 4); R(c, '#5a2a2a', WIN.x + 10, WIN.y - 2, 2, WIN.h - 4); R(c, '#7a3a3a', WIN.x + WIN.w - 14, WIN.y - 2, 18, WIN.h - 4); R(c, '#5a2a2a', WIN.x + WIN.w - 8, WIN.y - 2, 2, WIN.h - 4); R(c, '#4a4a4a', WIN.x - 10, WIN.y - 8, WIN.w + 20, 2);
    // дверь: рама
    const df = '#2c2f36';
    R(c, df, DOOR.x, DOOR.y, DOOR.w, 6); R(c, df, DOOR.x, DOOR.y, 6, DOOR.h); R(c, df, DOOR.x + DOOR.w - 6, DOOR.y, 6, DOOR.h); R(c, '#4a4e58', DOOR.x + 1, DOOR.y + 1, DOOR.w - 2, 1); R(c, '#4a4e58', DOOR.x + 1, DOOR.y + 1, 1, DOOR.h);
    // колокольчик
    R(c, '#4a3a20', DOOR.x + DOOR.w / 2 - 12, DOOR.y - 8, 24, 3); trap(c, DOOR.x + DOOR.w / 2, DOOR.y - 5, 6, 10, 7, '#d9a93c'); R(c, '#fff0a0', DOOR.x + DOOR.w / 2 - 2, DOOR.y - 4, 1, 4);
    // полки
    const sy = [SHELF.y + 28, SHELF.y + 70, SHELF.y + 112].concat(sh ? [SHELF.y + 150] : []);
    R(c, '#20180f', SHELF.x - 3, SHELF.y, 3, SHELF.h + (sh ? 8 : 0)); R(c, '#20180f', SHELF.x + SHELF.w, SHELF.y, 3, SHELF.h + (sh ? 8 : 0)); R(c, '#2a2016', SHELF.x, SHELF.y, SHELF.w, SHELF.h + (sh ? 8 : 0));
    const cb = ['#c8a066', '#9a7a4a', '#d6b87a', '#b08a52', '#6a8aa8', '#a85a4a', '#7a9a6a'];
    sy.forEach((y, si) => {
      const rr2 = rng(100 + si); let x = SHELF.x + 3;
      while (x < SHELF.x + SHELF.w - 12) { const bw = 12 + (rr2() * 14 | 0), bh = 16 + (rr2() * 14 | 0), col = cb[(rr2() * cb.length) | 0]; if (x + bw > SHELF.x + SHELF.w - 2) break;
        R(c, col, x, y - bh, bw, bh); R(c, shade(col, 0.2), x, y - bh, bw, 2); R(c, shade(col, -0.3), x + bw - 2, y - bh, 2, bh); R(c, '#f4ead5', x + 2, y - bh + 5, bw - 6, 5); R(c, '#3a2a1a', x + 3, y - bh + 7, bw - 9, 1); if (rr2() < 0.4) { R(c, '#d6452f', x + 2, y - 5, 4, 3); } x += bw + 1; }
      R(c, shade('#7a5230', sh ? 0.1 : 0), SHELF.x, y, SHELF.w, 4); R(c, '#a47642', SHELF.x, y, SHELF.w, 1); R(c, '#3a2410', SHELF.x, y + 3, SHELF.w, 1);
      if (sh) for (let x2 = SHELF.x + 2; x2 < SHELF.x + SHELF.w - 2; x2 += 2) P(c, si % 2 ? '#78d6ff' : '#ffd878', x2, y + 5);
    });
    // роутер и лампа на полке (статика)
    R(c, '#202428', SHELF.x + 60, SHELF.y - 8, 28, 8); R(c, '#3a3f48', SHELF.x + 60, SHELF.y - 8, 28, 1); R(c, '#202428', SHELF.x + 63, SHELF.y - 20, 1, 12); R(c, '#202428', SHELF.x + 82, SHELF.y - 20, 1, 12);
    // часы-рамка
    circle(c, CLOCK.x, CLOCK.y, CLOCK.r + 3, '#2a1c10'); circle(c, CLOCK.x, CLOCK.y, CLOCK.r + 1, '#9a6a32'); circle(c, CLOCK.x, CLOCK.y, CLOCK.r - 1, '#f2e8d0');
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; R(c, '#2a2018', CLOCK.x + Math.sin(a) * 12, CLOCK.y - Math.cos(a) * 12, i % 3 ? 1 : 2, i % 3 ? 1 : 2); }
    // календарь
    R(c, '#2a1c10', CAL.x - 1, CAL.y - 1, CAL.w + 2, CAL.h + 2); R(c, '#f4ead5', CAL.x, CAL.y, CAL.w, CAL.h); R(c, '#b8452f', CAL.x, CAL.y, CAL.w, 12); R(c, '#e0e0e0', CAL.x + 6, CAL.y - 3, 2, 5); R(c, '#e0e0e0', CAL.x + 24, CAL.y - 3, 2, 5);
    // плакаты
    const poster = (x: number, y: number, w: number, h: number, col: string, kind: number) => { R(c, '#1a120a', x - 1, y - 1, w + 2, h + 2); R(c, col, x, y, w, h); R(c, 'rgba(255,255,255,.2)', x, y, w, 2);
      if (kind === 0) { rr(c, x + w / 2 - 9, y + 12, 18, 32, 3, '#1c2028'); R(c, '#6ab0e8', x + w / 2 - 7, y + 15, 14, 24, 1); line(c, x + w / 2 - 6, y + 36, x + w / 2 + 6, y + 18, '#bfe0ff'); R(c, '#f4ead5', x + 4, y + 4, w - 8, 3); R(c, '#f4ead5', x + 8, y + h - 8, w - 16, 3); }
      else { circle(c, x + w / 2, y + 26, 11, '#f4d36b'); R(c, '#2a4a6a', x, y + 34, w, h - 34); R(c, '#f4ead5', x + 5, y + 5, w - 10, 3); } R(c, '#c8c0a0', x - 2, y - 2, 3, 3); };
    poster(222, 44, 44, 62, reno ? '#4a7fb0' : '#5a7a9a', 0); poster(206, 120, 24, 34, '#c8683a', 1);
    // выключатель, розетка, провода
    R(c, '#e8e0cc', 196, 156, 8, 12); R(c, '#9a9484', 198, 158, 4, 4); R(c, '#e8e0cc', 410, 206, 12, 12); R(c, '#2a2a2a', 412, 210, 2, 3); R(c, '#2a2a2a', 418, 210, 2, 3);
    c.strokeStyle = '#15110d'; c.lineWidth = 1; for (const pts of [[[200, 17], [198, 60], [204, 120], [200, 156]], [[388, 18], [392, 90], [380, 150], [414, 206]], [[520, 18], [500, 60], [506, 120], [490, 190]]]) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.quadraticCurveTo(pts[i - 1][0] + 6, (pts[i - 1][1] + pts[i][1]) / 2, pts[i][0], pts[i][1]); c.stroke(); }
    // дверь: ручка и наклейки
    R(c, '#aab2bc', DOOR.x + 10, DOOR.y + 100, 3, 44); R(c, '#e8f0f8', DOOR.x + 10, DOOR.y + 100, 1, 44);
    // витрина
    const sx = SHOW.x, sy2 = SHOW.y, sw2 = SHOW.w, sh2 = SHOW.h;
    R(c, '#1d1a16', sx - 2, sy2 - 2, sw2 + 4, sh2 + 4); R(c, sw ? '#17222c' : '#232a30', sx, sy2, sw2, sh2);
    for (let i = 0; i < 3; i++) { const yy = sy2 + 4 + i * 20; R(c, sw ? '#8aa0b0' : '#6a6e70', sx, yy + 16, sw2, 2); for (let j = 0; j < (sw ? 8 : 5); j++) { const px = sx + 8 + j * (sw ? 21 : 33); const ph = ['#3d6fae', '#3a3f4d', '#2f9a86', '#d98a2e', '#e6ddd0'][(i + j) % 5]; rr(c, px, yy + 1, 10, 15, 2, '#0e0e12'); R(c, ph, px + 1, yy + 2, 8, 12); R(c, shade(ph, 0.4), px + 1, yy + 2, 2, 12); R(c, '#f4ead5', px + 2, yy + 17 + (i === 2 ? -17 : 0), 7, 1); } }
    if (sw) for (let x2 = sx; x2 < sx + sw2; x2 += 3) { P(c, '#bfe8ff', x2, sy2 + 1); }
    R(c, 'rgba(255,255,255,.12)', sx + 4, sy2 + 3, 14, 56); R(c, 'rgba(255,255,255,.08)', sx + 24, sy2 + 3, 6, 56);
    R(c, '#6a4a2a', sx - 3, sy2 - 4, sw2 + 6, 4); R(c, '#9a6a3a', sx - 3, sy2 - 4, sw2 + 6, 1);
    // растение на витрине
    rr(c, 150, SHOW.y - 20, 22, 18, 3, '#7a6a5a'); R(c, '#4a4036', 150, SHOW.y - 20, 22, 2); for (let i = 0; i < 9; i++) { const a = -1.4 + i * 0.35; line(c, 161, SHOW.y - 20, 161 + Math.cos(a) * 20, SHOW.y - 20 + Math.sin(a) * 24 - 10, i % 2 ? '#2f7a3f' : '#4a9a52', 3); circle(c, 161 + Math.cos(a) * 20, SHOW.y - 30 + Math.sin(a) * 24, 3, '#58aa5e'); }
    // кабель-канал и вентилятор — кронштейн
    R(c, '#4a4a50', 366, 126, 30, 3); R(c, '#2a2a2e', 380, 127, 4, 10);
    // ТВ-антенна: наклейка Wi-Fi
    for (let i = 0; i < 3; i++) ring(c, 520, 76, 4 + i * 3, '#b9b49a');
    return k;
  }
  // ---------- прилавок (статика) ----------
  buildCounter() {
    const k = mk(W, H - 250), c = cx(k); const oy = 250; const nd = upg('desk');
    const base = nd ? '#5b3b26' : '#7d5231';
    c.drawImage(noiseTex(W, H - oy, base, 5, 0.06, 6), 0, 0);
    const r = rng(8);
    for (let y = 0; y < H - oy; y += 11) { R(c, shade(base, -0.28), 0, y, W, 1); R(c, shade(base, 0.12), 0, y + 1, W, 1); for (let i = 0; i < 6; i++) R(c, shade(base, -0.12), r() * W, y + 3 + r() * 6, 10 + r() * 50, 1); }
    for (let x = 0; x < W; x += 150) for (let y = 0; y < H - oy; y += 11) if (((x / 150 + y / 11) | 0) % 2 === 0) R(c, shade(base, -0.3), x + ((y * 7) % 90), y, 1, 11);
    // царапины и пятна
    for (let i = 0; i < 40; i++) R(c, 'rgba(255,230,190,.22)', r() * W, r() * (H - oy), 3 + r() * 16, 1);
    if (!nd) { ring(c, 586, 56, 6, 'rgba(40,20,10,.45)'); ring(c, 586, 56, 5, 'rgba(40,20,10,.3)'); dither(c, 'rgba(20,10,0,.3)', 280, 70, 30, 14); }
    // дальняя кромка
    R(c, shade(base, 0.35), 0, 0, W, 3); R(c, '#2a170a', 0, 3, W, 1); R(c, 'rgba(0,0,0,.35)', 0, 4, W, 3); dither(c, 'rgba(0,0,0,.35)', 0, 7, W, 3);
    if (nd) for (let i = 0; i < 6; i++) R(c, 'rgba(255,255,255,.08)', 40 + i * 100, 10, 2, 90);
    return k;
  }
  // ---------- рисование ----------
  drawBack(c: any) {
    this.street(c, WIN.x, WIN.y, WIN.w, WIN.h);
    // дверь — улица
    this.street(c, DOOR.x + 6, DOOR.y + 6, DOOR.w - 12, DOOR.h - 6);
    c.drawImage(this.wall, 0, 0);
    // стекло окна: блики и капли
    R(c, 'rgba(255,255,255,.1)', WIN.x + 10, WIN.y, 12, WIN.h); R(c, 'rgba(255,255,255,.07)', WIN.x + 28, WIN.y, 5, WIN.h);
    if (S.weather === 'rain' || S.weather === 'storm') this.drops.forEach(d => { R(c, 'rgba(210,225,245,.55)', d.x, d.y, 2, 2); R(c, 'rgba(210,225,245,.25)', d.x, d.y - d.l, 1, d.l); });
    // дверное полотно
    this.drawDoor(c);
    // часы
    const m = S.min, hh = (m / 60) % 12, mm = m % 60;
    line(c, CLOCK.x, CLOCK.y, CLOCK.x + Math.sin(hh / 12 * Math.PI * 2) * 7, CLOCK.y - Math.cos(hh / 12 * Math.PI * 2) * 7, '#1a1410', 2);
    line(c, CLOCK.x, CLOCK.y, CLOCK.x + Math.sin(mm / 60 * Math.PI * 2) * 11, CLOCK.y - Math.cos(mm / 60 * Math.PI * 2) * 11, '#1a1410', 1);
    const sa = this.t * 2 * Math.PI / 60 * 6; line(c, CLOCK.x, CLOCK.y, CLOCK.x + Math.sin(sa) * 12, CLOCK.y - Math.cos(sa) * 12, '#b8452f', 1); P(c, '#b8452f', CLOCK.x, CLOCK.y);
    // календарь число
    text(c, String(S.day), CAL.x + CAL.w / 2, CAL.y + 20, '#2a1c10', { align: 'center', shadow: 0 }); text(c, 'ДЕНЬ', CAL.x + CAL.w / 2, CAL.y + 3, '#fff0d8', { align: 'center', shadow: 0 });
    // вентилятор
    const fx = 381, fy = 112; circle(c, fx, fy, 14, '#3a3a40'); circle(c, fx, fy, 12, '#9a9aa2'); circle(c, fx, fy, 11, '#5a6068');
    for (let b = 0; b < 3; b++) { const a = this.t * 14 + b * 2.094; const ex = fx + Math.cos(a) * 10, ey = fy + Math.sin(a) * 10; line(c, fx, fy, ex, ey, '#c8cdd4', 3); }
    circle(c, fx, fy, 3, '#2a2a30'); ring(c, fx, fy, 14, '#1c1c20'); ring(c, fx, fy, 14, '#1c1c20');
    for (let i = 0; i < 4; i++) { const a = i * 0.8; line(c, fx, fy, fx + Math.cos(a) * 14, fy + Math.sin(a) * 14, 'rgba(20,20,24,.7)'); }
    // светодиоды роутера
    const on = (this.t * 3) | 0; R(c, (on % 3 === 0) ? '#5aff7a' : '#1a4a24', SHELF.x + 64, SHELF.y - 6, 2, 2); R(c, (on % 2 === 0) ? '#ffb23c' : '#4a3010', SHELF.x + 69, SHELF.y - 6, 2, 2); R(c, '#5aff7a', SHELF.x + 74, SHELF.y - 6, 2, 2);
    // вывеска ОТКРЫТО
    R(c, '#3a2a1a', SIGN.x + 19, SIGN.y - 12, 1, 12); rro(c, SIGN.x, SIGN.y, SIGN.w, SIGN.h, 2, S.open ? '#1a3a26' : '#3a1a1a', '#0a0a0a'); const fl = S.open && ((this.t * 2) | 0) % 9 !== 0; text(c, S.open ? 'ОТКРЫТО' : 'ЗАКРЫТО', SIGN.x + SIGN.w / 2, SIGN.y + 7, S.open ? (fl ? '#7dff9a' : '#2f8a48') : '#ff7a6a', { align: 'center', shadow: 0 }); if (false) text(c, '', 0, 0);
  }
  drawDoor(c: any) {
    const d = this.door, x = DOOR.x + 6, y = DOOR.y + 6, w = DOOR.w - 12, h = DOOR.h - 6;
    if (d < 0.02) {
      R(c, 'rgba(210,235,255,.1)', x, y, w, h); R(c, 'rgba(255,255,255,.14)', x + 10, y, 14, h); R(c, 'rgba(255,255,255,.08)', x + 34, y, 5, h);
      R(c, '#2c2f36', x, y + h - 36, w, 3); R(c, '#2c2f36', x, y + 80, w, 3);
    } else {
      const ww = Math.round(w * (1 - d * 0.85)); R(c, 'rgba(40,50,60,.5)', x + w - ww, y, ww, h); R(c, '#2c2f36', x + w - ww, y, 3, h); R(c, 'rgba(210,235,255,.18)', x + w - ww, y, ww, h);
    }
  }
  drawCounterBase(c: any) { c.drawImage(this.counter, 0, 250); }
  // освещение сверху
  light(c: any) {
    const col = ambient(S.min, S.weather); const prev = c.globalCompositeOperation;
    c.globalCompositeOperation = 'multiply'; c.fillStyle = col; c.fillRect(0, 0, W, H);
    // виньетка
    const g = c.createRadialGradient(W / 2, H * 0.45, 140, W / 2, H * 0.5, 420); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, S.blackout > 0 ? 'rgba(40,40,60,1)' : 'rgba(150,130,120,1)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'lighter';
    const night = Math.max(0, (S.min / 60 - 16.5) / 3.5) + (S.weather !== 'sun' ? 0.25 : 0) + (S.blackout > 0 ? -0.5 : 0);
    const lamp = (x: number, y: number, rad: number, a: number) => { for (let i = 0; i < 6; i++) { const k2 = 1 - i / 6; c.fillStyle = 'rgba(255,196,110,' + (a * 0.06) + ')'; c.beginPath(); c.ellipse(x, y, rad * k2, rad * k2 * 0.85, 0, 0, 7); c.fill(); } };
    if (S.blackout <= 0) { const fl = 1 + Math.sin(this.t * 40) * 0.02; lamp(206, 40, 150, (0.7 + night) * fl); lamp(440, 40, 150, (0.7 + night) * fl); if (upg('lamp')) lamp(282, 270, 120, 1.2); }
    c.globalCompositeOperation = prev;
    // абажуры (подвесные лампы)
    for (const lx of [206, 440]) { R(c, '#15110d', lx, 17, 1, 8); trap(c, lx, 24, 8, 26, 12, '#2a3a2e'); R(c, '#3f5a46', lx - 4, 24, 3, 12); R(c, S.blackout > 0 ? '#3a3020' : '#ffe9a8', lx - 11, 36, 23, 2); }
  }
}
