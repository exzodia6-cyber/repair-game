// @ts-nocheck
// Рисование и анимация покупателей (вид по пояс, процедурный пиксель-арт)
import { trap, R, P, ell, rr, rro, line, circle, ring, dither, shade, mix, rng } from './gfx';

export const EMO: any = {
  neutral: { by: 0, bt: 0, eo: 1, mc: 0.3, mo: 0, bl: 0, tint: 0 },
  joy: { by: -1, bt: -0.5, eo: 0.8, mc: 3.2, mo: 1, bl: 0.6, tint: 0 },
  anger: { by: 3, bt: 3.5, eo: 0.75, mc: -2.2, mo: 0, bl: 0, tint: 0.28 },
  sad: { by: -1, bt: -3.5, eo: 0.75, mc: -2.8, mo: 0, bl: 0.1, tint: 0 },
  surprise: { by: -5, bt: 0, eo: 1.35, mc: 0, mo: 6, bl: 0, tint: 0 },
  distrust: { by: 1, bt: 1, eo: 0.6, mc: -0.8, mo: 0, bl: 0, tint: 0, asym: 1 },
  impatient: { by: 1, bt: 1.2, eo: 0.55, mc: -1.2, mo: 0, bl: 0, tint: 0.08 },
};
const KEYS = ['by', 'bt', 'eo', 'mc', 'mo', 'bl', 'tint'];

export class Actor {
  look: any; x = 560; tx = 320; emo = 'neutral'; cur: any = { ...EMO.neutral }; t = Math.random() * 10; talk = 0; speaking = false; blink = 0; nextBlink = 2; alpha = 0; walking = false;
  phone: any = null; gesture = 1; lookx = 0; looky = 0; flipHold = 0; hold = 0; handoff = 0; seed = 1; lift = [0, 0]; wantLift = [0, 0]; tapT = 0; side = 1;
  constructor(look: any, seed = 1) { this.look = look; this.seed = seed; }
  setEmo(e: string) { this.emo = e; }
  update(dt: number) {
    this.t += dt; const tgt = EMO[this.emo] || EMO.neutral;
    KEYS.forEach(k => this.cur[k] += (tgt[k] - this.cur[k]) * Math.min(1, dt * 9)); this.cur.asym = tgt.asym || 0;
    this.nextBlink -= dt; if (this.nextBlink < 0) { this.blink = 0.001; this.nextBlink = 1.5 + Math.random() * 3.5; }
    if (this.blink > 0) { this.blink += dt * 9; if (this.blink >= 2) this.blink = 0; }
    this.talk = this.speaking ? 0.35 + 0.65 * Math.abs(Math.sin(this.t * 16 + Math.sin(this.t * 5) * 2)) : this.talk * 0.7;
    if (this.walking) { const d = this.tx - this.x; this.x += Math.sign(d) * Math.min(Math.abs(d), 95 * dt); if (Math.abs(d) < 1) this.walking = false; }
    // жесты
    let g = 0; if (this.speaking) g = 0.5 + 0.5 * Math.sin(this.t * 3.2);
    const e = this.emo; const amp = e === 'anger' ? 1.4 : e === 'joy' || e === 'surprise' ? 1.1 : 0.7;
    this.wantLift = this.speaking ? [Math.max(0, g) * amp * 0.9, Math.max(0, Math.sin(this.t * 2.3 + 1)) * amp * 0.7] : [0, e === 'impatient' ? 0.05 : 0];
    if (this.phone && this.phone.hand) { this.wantLift = [0, 0.55 + 0.1 * Math.sin(this.t * 2)]; }
    for (let i = 0; i < 2; i++) this.lift[i] += (this.wantLift[i] - this.lift[i]) * Math.min(1, dt * 7);
    this.tapT += dt;
    this.lookx += (Math.sin(this.t * 0.7) * 1.2 - this.lookx) * dt * 2; this.looky += (Math.sin(this.t * 0.5 + 1) * 0.6 - this.looky) * dt;
    this.alpha += ((this.alphaT === undefined ? 1 : this.alphaT) - this.alpha) * Math.min(1, dt * 5);
  }
  draw(c: any) { drawCustomer(c, this.look, this); }
}

function limb(c: any, x0: number, y0: number, x1: number, y1: number, w: number, col: string, dark: string) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0;
  for (let i = 0; i <= n; i++) { const t = i / Math.max(1, n); const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; R(c, dark, x - w / 2 - 1, y - w / 2 - 1, w + 2, w + 2); }
  for (let i = 0; i <= n; i++) { const t = i / Math.max(1, n); const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; R(c, col, x - w / 2, y - w / 2, w, w); R(c, shade(col, 0.15), x - w / 2, y - w / 2, 2, w); }
}
function hand(c: any, x: number, y: number, sk: string, side: number, tap = 0) {
  const d = shade(sk, -0.25), o = '#2a1810';
  rr(c, x - 9, y - 8, 18, 16, 6, o); rr(c, x - 8, y - 7, 16, 14, 6, sk); R(c, shade(sk, 0.15), x - 7, y - 6, 3, 10);
  for (let i = 0; i < 4; i++) { const fx = x - 7 + i * 4; R(c, o, fx + 3, y + 1, 1, 7 + (i === 1 || i === 2 ? 1 : 0) + (i === 3 ? tap : 0)); }
  R(c, d, x - 8, y + 5, 16, 2); rr(c, x + side * 6 - 2, y - 4, 5, 9, 2, sk);
}
export function drawMini(c: any, x: number, y: number, w: number, h: number, body: string, o: any = {}) {
  rr(c, x - 1, y - 1, w + 2, h + 2, 5, '#0c0c10'); rr(c, x, y, w, h, 4, body); R(c, shade(body, 0.35), x + 2, y + 1, w - 4, 1);
  const sc = o.off ? '#111318' : (o.col || '#4a86c6'); rr(c, x + 2, y + 3, w - 4, h - 6, 2, sc);
  if (!o.off) { R(c, shade(sc, 0.3), x + 2, y + 3, w - 4, 3); R(c, 'rgba(255,255,255,.18)', x + 4, y + 8, 3, h - 18); }
  else { R(c, 'rgba(255,255,255,.07)', x + 4, y + 6, 3, h - 14); }
  R(c, '#05060a', x + w / 2 - 1, y + 4, 2, 1);
  if (o.crack) { const r = rng(o.seed || 3); const cx0 = x + w * 0.35, cy0 = y + h * 0.4; for (let i = 0; i < 9; i++) { const a = r() * 6.28, l = 6 + r() * 20; line(c, cx0, cy0, cx0 + Math.cos(a) * l, cy0 + Math.sin(a) * l, '#e8f0f8'); } ring(c, cx0, cy0, 4, '#e8f0f8'); }
}

export function drawCustomer(c: any, L: any, s: any) {
  if (s.alpha <= 0.02) return;
  c.save(); c.globalAlpha = Math.min(1, s.alpha);
  const sk = L.skin, skd = shade(sk, -0.2), skl = shade(sk, 0.12), ol = '#1b120d';
  const x = Math.round(s.x), br = Math.sin(s.t * 1.9), by = Math.round(br * 1 + (s.walking ? Math.abs(Math.sin(s.t * 11)) * -3 : 0));
  const hc = L.hc, hd = shade(hc, -0.35), hl = shade(hc, 0.25);
  const sc = L.sc, scd = shade(sc, -0.28), scl = shade(sc, 0.18);
  const e = s.cur, female = L.hair === 'long' || L.hair === 'bob' || L.hair === 'pony' || L.hair === 'bun' || L.shirt === 'blouse' || L.acc === 'earrings';
  const HY = 96 + by;
  // --- волосы сзади ---
  if (L.hair === 'long') { rr(c, x - 36, HY - 20, 72, 110, 22, hd); rr(c, x - 34, HY - 20, 68, 108, 20, hc); }
  if (L.hair === 'pony') { R(c, hd, x + 24, HY - 6, 12, 14); const sw = Math.round(Math.sin(s.t * 2) * 2); rr(c, x + 28 + sw, HY + 4, 12, 52, 6, hd); rr(c, x + 29 + sw, HY + 4, 10, 50, 5, hc); }
  if (L.hair === 'bun') circle(c, x, HY - 38, 12, hd), circle(c, x, HY - 38, 11, hc), R(c, hl, x - 6, HY - 44, 5, 2);
  if (L.shirt === 'hoodie') { rr(c, x - 40, HY + 26, 80, 40, 18, shade(sc, -0.35)); rr(c, x - 38, HY + 26, 76, 38, 17, scd); }
  // --- торс ---
  rr(c, x - 66, 140 + by, 132, 160, 30, ol); rr(c, x - 65, 141 + by, 130, 160, 29, sc);
  R(c, scl, x - 62, 150 + by, 6, 120); R(c, 'rgba(255,200,130,.18)', x - 64, 146 + by, 3, 110); R(c, scd, x + 50, 152 + by, 12, 120); R(c, scd, x + 56, 150 + by, 8, 120);
  for (let i = 0; i < 4; i++) line(c, x - 30 + i * 18, 200 + by, x - 26 + i * 18, 250, scd);
  const sh = L.shirt;
  const neckY = 136 + by;
  // шея
  R(c, ol, x - 11, neckY - 6, 22, 20); R(c, skd, x - 10, neckY - 6, 20, 19); R(c, sk, x - 10, neckY - 6, 14, 17);
  if (sh === 'tee' || sh === 'sweater' || sh === 'uniform') { ell(c, x, neckY + 11, 20, 10, ol); ell(c, x, neckY + 11, 19, 9, skd); ell(c, x, neckY + 10, 17, 7, sk); if (sh === 'sweater') { R(c, scl, x - 22, neckY + 8, 44, 8); for (let i = 0; i < 22; i++) R(c, scd, x - 22 + i * 2, neckY + 8 + (i & 1) * 3, 1, 3); rr(c, x - 24, neckY + 6, 48, 4, 2, shade(sc, 0.1)); } else R(c, scd, x - 20, neckY + 14, 40, 2); }
  if (sh === 'hoodie') { ell(c, x, neckY + 12, 22, 11, scd); ell(c, x, neckY + 10, 17, 7, skd); R(c, '#e8e0d0', x - 8, neckY + 16, 2, 28); R(c, '#e8e0d0', x + 6, neckY + 16, 2, 28); R(c, '#e8e0d0', x - 8, neckY + 43, 2, 3); R(c, '#e8e0d0', x + 6, neckY + 43, 2, 3); rr(c, x - 26, 210 + by, 52, 28, 6, scd); R(c, sc, x - 24, 212 + by, 48, 1); }
  if (sh === 'suit') { const wh = '#e8e6e0'; trap(c, x, neckY + 2, 36, 28, 36, wh); R(c, '#c8c6c0', x - 1, neckY + 14, 2, 30); line(c, x - 18, neckY + 2, x, neckY + 36, scd); line(c, x + 18, neckY + 2, x, neckY + 36, scd); trap(c, x - 20, neckY + 2, 8, 22, 44, shade(sc, 0.05)); trap(c, x + 20, neckY + 2, 8, 22, 44, shade(sc, -0.1)); R(c, '#e8e6e0', x - 11, neckY, 22, 5); const tc = L.ac; R(c, tc, x - 4, neckY + 6, 8, 6); trap(c, x, neckY + 12, 8, 12, 46, tc); R(c, shade(tc, 0.3), x - 2, neckY + 14, 2, 40); R(c, '#e0c060', x - 11, 190 + by, 3, 3); }
  if (sh === 'jacket') { trap(c, x, neckY + 2, 38, 30, 40, '#d8d4c8'); R(c, scd, x - 1, neckY + 8, 2, 100); trap(c, x - 20, neckY + 2, 8, 22, 40, scl); trap(c, x + 20, neckY + 2, 8, 22, 40, scd); R(c, '#c8c0b0', x - 2, neckY + 8, 4, 100); for (let i = 0; i < 12; i++) R(c, '#9a9a9a', x - 1, neckY + 10 + i * 8, 2, 3); if (L.id === 'boris' || L.sc === '#e58a1f') { R(c, '#e8e8a0', x - 60, 224, 120, 4); R(c, '#e8e8a0', x - 60, 240, 120, 4); } }
  if (sh === 'blouse') { ell(c, x, neckY + 10, 19, 9, '#1b120d'); ell(c, x, neckY + 10, 18, 8, skd); ell(c, x, neckY + 9, 15, 6, sk); trap(c, x - 14, neckY + 6, 6, 16, 14, scl); trap(c, x + 14, neckY + 6, 6, 16, 14, scd); for (let i = 0; i < 6; i++) R(c, shade(sc, 0.5), x - 1, neckY + 18 + i * 10, 2, 2); }
  if (sh === 'cardigan') { R(c, '#e8dccc', x - 26, neckY + 8, 52, 100); ell(c, x, neckY + 9, 19, 9, skd); ell(c, x, neckY + 8, 16, 6, sk); trap(c, x - 26, neckY + 8, 10, 26, 100, sc); trap(c, x + 26, neckY + 8, 10, 26, 100, scd); for (let i = 0; i < 5; i++) { R(c, '#3a2a30', x - 20, neckY + 22 + i * 16, 3, 3); } for (let i = 0; i < 20; i++) R(c, scd, x - 58 + (i % 4) * 30, 160 + i * 6, 2, 2); }
  if (sh === 'uniform') { R(c, '#f0e6d0', x - 30, 180 + by, 14, 10); R(c, '#2a2a2a', x - 28, 183 + by, 10, 2); }
  if (L.acc === 'scarf') { rr(c, x - 28, neckY + 2, 56, 18, 8, '#1b120d'); rr(c, x - 27, neckY + 3, 54, 16, 7, L.ac); for (let i = 0; i < 9; i++) R(c, shade(L.ac, -0.2), x - 26 + i * 6, neckY + 4 + (i & 1) * 4, 3, 10); rr(c, x + 6, neckY + 14, 14, 36, 4, L.ac); R(c, shade(L.ac, -0.25), x + 8, neckY + 20, 10, 2); R(c, shade(L.ac, -0.25), x + 8, neckY + 30, 10, 2); }
  // --- голова ---
  const jaw = female || L.young ? 22 : 25;
  ell(c, x - 27, HY + 6, 5, 7, ol); ell(c, x + 27, HY + 6, 5, 7, ol); ell(c, x - 26, HY + 6, 4, 6, skd); ell(c, x + 26, HY + 6, 4, 6, skd); ell(c, x - 26, HY + 6, 2, 3, shade(sk, -0.35)); ell(c, x + 26, HY + 6, 2, 3, shade(sk, -0.35));
  ell(c, x, HY - 4, 29, 33, ol); ell(c, x, HY + 14, jaw + 2, 24, ol);
  const faceCol = e.tint > 0.01 ? mix(sk, '#d85a4a', e.tint) : sk;
  ell(c, x, HY - 4, 28, 32, shade(faceCol, -0.12)); ell(c, x, HY + 14, jaw + 1, 23, shade(faceCol, -0.12));
  ell(c, x - 2, HY - 5, 25, 30, faceCol); ell(c, x - 2, HY + 13, jaw - 2, 21, faceCol);
  ell(c, x - 10, HY - 16, 7, 4, shade(faceCol, 0.1)); // блик лба
  R(c, shade(faceCol, -0.2), x - 12, HY + 33, 24, 2); // тень под подбородком
  if (e.bl > 0.05) { ell(c, x - 18, HY + 12, 6, 3, 'rgba(230,90,90,' + e.bl * 0.4 + ')'); ell(c, x + 18, HY + 12, 6, 3, 'rgba(230,90,90,' + e.bl * 0.4 + ')'); }
  if (L.old) { for (let i = 0; i < 3; i++) { R(c, skd, x - 20, HY - 24 + i * 3, 40 - i * 6, 1); } R(c, skd, x - 24, HY + 2, 5, 1); R(c, skd, x + 19, HY + 2, 5, 1); R(c, skd, x - 12, HY + 22, 1, 6); R(c, skd, x + 11, HY + 22, 1, 6); }
  // борода
  const bh = L.hc2 || hc;
  if (L.beard === 'full') { for (let dy = 8; dy < 36; dy++) { const hw = Math.round(Math.sqrt(Math.max(0, 1 - Math.pow((dy - 8) / 30, 2))) * (jaw + 1)); if (dy > 22 || true) R(c, dy < 24 ? bh : bh, x - hw, HY + dy, hw * 2 + 1, 1); } R(c, shade(bh, 0.2), x - 8, HY + 30, 8, 2); }
  if (L.beard === 'stubble') { for (let dy = 8; dy < 36; dy++) { const hw = Math.round(Math.sqrt(Math.max(0, 1 - Math.pow((dy - 8) / 30, 2))) * (jaw)); for (let px = -hw; px < hw; px++) if (((px + dy) & 1) === 0 && (px * 7 + dy * 3) % 5 !== 0) P(c, 'rgba(30,20,15,.28)', x + px, HY + dy); } }
  const eyeY = HY - 2; const drawFace = () => {
  const eyeY = HY - 2, eo = Math.max(0.05, e.eo), bk = s.blink > 0 ? (s.blink < 1 ? s.blink : 2 - s.blink) : 0;
  const open = Math.max(0, eo * (1 - bk));
  for (const sd of [-1, 1]) {
    const ex = x + sd * 12, asym = e.asym && sd > 0 ? 0.6 : 1; const oo = Math.min(1.35, open * asym);
    const hgt = Math.max(1, Math.round(7 * Math.min(1, oo) + (oo > 1 ? 2 : 0)));
    R(c, ol, ex - 6, eyeY - 4, 12, 9);
    R(c, '#f2eee6', ex - 5, eyeY - 3, 10, 7); R(c, '#cfc8bc', ex - 5, eyeY + 3, 10, 1);
    const ix = ex - 2 + Math.round(s.lookx * 0.8), iy = eyeY - 2 + Math.round(s.looky);
    const iris = L.eye || '#4a3322'; R(c, iris, ix, iy, 5, 5); R(c, '#0c0806', ix + 1, iy + 1, 3, 3); P(c, '#fff', ix + 1, iy + 1);
    // веки
    const lid = 7 - hgt; if (lid > 0) { R(c, shade(faceCol, -0.08), ex - 5, eyeY - 3, 10, lid); R(c, ol, ex - 6, eyeY - 3 + lid - 1, 12, 1); } else R(c, ol, ex - 6, eyeY - 4, 12, 1);
    if (female) { R(c, ol, ex - (sd > 0 ? -5 : 6), eyeY - 5, 2, 2); R(c, shade(faceCol, -0.25), ex - 5, eyeY + 4, 10, 1); }
    if (e.bt < -1 && !female) R(c, shade(faceCol, -0.2), ex - 5, eyeY + 4, 10, 1);
    // брови
    const by0 = HY - 17 + Math.round(e.by) * (e.asym && sd > 0 ? -1 : 1);
    const inner = by0 + Math.round(e.bt * (e.asym && sd > 0 ? 0.3 : 1)), outer = by0 - Math.round(e.bt * 0.5);
    const th = L.old ? 2 : (female ? 2 : 3); const bc = L.old ? '#b0aca4' : hd;
    line(c, ex - sd * 5, inner, ex + sd * 8, outer, bc, th);
  }
  // нос
  R(c, skd, x + 1, HY + 4, 4, 12); R(c, skl, x - 3, HY + 4, 2, 9); R(c, shade(faceCol, -0.32), x - 4, HY + 17, 3, 2); R(c, shade(faceCol, -0.32), x + 2, HY + 17, 3, 2); R(c, skl, x - 1, HY + 15, 3, 2); R(c, skd, x - 5, HY + 16, 12, 1);
  // рот
  const my = HY + 27, mw = 9; const op = Math.round(s.talk * 6 + e.mo); const lipc = female ? '#b04a58' : '#8a4a40';
  if (op > 1) { const hh = Math.min(10, op); rr(c, x - mw + 1, my, mw * 2 - 1, hh, 3, '#2a0c10'); R(c, '#f4f0ea', x - mw + 3, my + 1, mw * 2 - 5, Math.min(3, hh - 1)); if (hh > 4) R(c, '#c8605a', x - 4, my + hh - 3, 8, 2); R(c, lipc, x - mw, my - 1, mw * 2 + 1, 1); R(c, lipc, x - mw + 1, my + hh, mw * 2 - 1, 2); }
  else { for (let i = -mw; i <= mw; i++) { const k = (i / mw); const yy = my - Math.round(e.mc * k * k) + Math.round(e.mc * 0.5) + (e.asym ? Math.round(i * 0.12) : 0); R(c, lipc, x + i, yy, 1, 2); R(c, shade(lipc, -0.4), x + i, yy + 1, 1, 1); } R(c, shade(lipc, 0.25), x - 3, my + 2 + Math.round(e.mc > 1 ? 0 : 0), 6, 1); }
  if (e.mc > 2) { R(c, shade(faceCol, -0.2), x - mw - 2, my - 3, 1, 3); R(c, shade(faceCol, -0.2), x + mw + 2, my - 3, 1, 3); }
  if (L.beard === 'stache') { rr(c, x - 12, my - 6, 24, 5, 2, hc); R(c, hd, x - 12, my - 3, 24, 1); }
  if (L.beard === 'full') { rr(c, x - 12, my - 6, 24, 5, 2, bh); }
  };
  const hs = L.hair;
  const cap = (ry: number, rx = 29) => { c.save(); c.beginPath(); c.rect(x - 60, HY - 70, 120, 58); c.clip(); ell(c, x, HY - 14, rx + 1, ry + 1, ol); ell(c, x, HY - 14, rx, ry, hc); ell(c, x - 8, HY - 24, rx - 14, ry - 12, hl); c.restore(); R(c, hc, x - rx, HY - 14, 3, 12); R(c, hc, x + rx - 3, HY - 14, 3, 12); };
  if (hs === 'short' || hs === 'slick' || hs === 'buzz') { cap(hs === 'buzz' ? 19 : 22); if (hs === 'buzz') dither(c, skl, x - 28, HY - 30, 56, 14); ell(c, x, HY - 4, 25, 18, 'rgba(0,0,0,0)'); R(c, faceCol, x - 22, HY - 14, 44, 8); R(c, hc, x - 24, HY - 17, 48, 3); R(c, hc, x - 26, HY - 14, 5, 10); R(c, hc, x + 21, HY - 14, 5, 10); if (hs === 'slick') { R(c, hl, x - 20, HY - 30, 30, 2); R(c, hd, x - 2, HY - 32, 2, 10); } for (let i = 0; i < 6; i++) R(c, hd, x - 20 + i * 8, HY - 19, 4, 2); }
  if (hs === 'spiky') { cap(20); R(c, faceCol, x - 22, HY - 12, 44, 7); for (let i = -3; i <= 3; i++) { const h = 12 + (3 - Math.abs(i)) * 3; trap(c, x + i * 8, HY - 34 - h, 2, 9, h, hc); R(c, hl, x + i * 8 - 2, HY - 34 - h + 2, 1, h - 2); } R(c, hc, x - 24, HY - 18, 48, 4); }
  if (hs === 'messy') { cap(21); R(c, faceCol, x - 22, HY - 13, 44, 6); for (let i = -4; i <= 4; i++) { R(c, i & 1 ? hc : hd, x + i * 6 - 3, HY - 17, 7, 6 + (i * i) % 4); } R(c, hc, x - 29, HY - 20, 8, 14); R(c, hc, x + 21, HY - 20, 8, 14); for (let i = 0; i < 5; i++) circle(c, x - 22 + i * 11, HY - 36 + (i % 2) * 3, 5, hc); }
  if (hs === 'bun' || hs === 'long' || hs === 'bob' || hs === 'pony') {
    cap(23); R(c, faceCol, x - 20, HY - 12, 40, 5);
    if (hs === 'long') { R(c, hc, x - 30, HY - 18, 12, 52); R(c, hc, x + 18, HY - 18, 12, 52); R(c, hl, x - 28, HY - 10, 2, 36); R(c, hd, x + 26, HY - 10, 2, 40); }
    if (hs === 'bob') { R(c, hc, x - 32, HY - 18, 14, 38); R(c, hc, x + 18, HY - 18, 14, 38); R(c, hd, x - 32, HY + 16, 14, 3); R(c, hd, x + 18, HY + 16, 14, 3); R(c, hl, x - 29, HY - 8, 2, 22); }
    for (let i = 0; i < 7; i++) R(c, hc, x - 22 + i * 7, HY - 18, 7, 5 + (i % 3)); R(c, hd, x - 8, HY - 17, 2, 7); R(c, hd, x + 8, HY - 17, 2, 6); if (hs === 'bun' || hs === 'pony') R(c, hc, x - 29, HY - 14, 4, 14), R(c, hc, x + 25, HY - 14, 4, 14);
  }
  if (hs === 'curly') { for (let i = 0; i < 13; i++) { const a = Math.PI + (i / 12) * Math.PI; circle(c, x + Math.cos(a) * 29, HY - 8 + Math.sin(a) * 36, 8, i & 1 ? hc : shade(hc, -0.1)); } for (let i = 0; i < 5; i++) circle(c, x - 20 + i * 10, HY - 38 + (i & 1) * 2, 7, hc); R(c, faceCol, x - 21, HY - 12, 42, 6); for (let i = 0; i < 6; i++) circle(c, x - 22 + i * 9, HY - 17, 5, i & 1 ? hc : hd); R(c, hl, x - 14, HY - 40, 4, 2); circle(c, x - 31, HY + 8, 6, hc); circle(c, x + 31, HY + 8, 6, hc); }
  if (L.old && hs !== 'bun') { }
  drawFace();
  // аксессуары
  if (L.acc === 'cap') { const cc = L.ac; ell(c, x, HY - 20, 30, 18, ol); ell(c, x, HY - 20, 29, 17, cc); ell(c, x - 6, HY - 28, 18, 8, shade(cc, 0.2)); R(c, faceCol, x - 28, HY - 12, 56, 4); rr(c, x - 31, HY - 14, 62, 6, 3, ol); rr(c, x - 30, HY - 14, 60, 5, 3, shade(cc, -0.15)); rr(c, x - 4, HY - 12, 38, 6, 3, ol); rr(c, x - 3, HY - 12, 36, 5, 3, shade(cc, -0.1)); R(c, '#f0e8d0', x - 6, HY - 30, 12, 6); }
  if (L.acc === 'glasses') { for (const sd of [-1, 1]) { const ex = x + sd * 12; R(c, '#14181e', ex - 9, eyeY - 6, 18, 2); R(c, '#14181e', ex - 9, eyeY + 5, 18, 2); R(c, '#14181e', ex - 9, eyeY - 6, 2, 13); R(c, '#14181e', ex + 7, eyeY - 6, 2, 13); R(c, 'rgba(190,225,255,.22)', ex - 7, eyeY - 4, 14, 9); R(c, 'rgba(255,255,255,.4)', ex - 6, eyeY - 4, 2, 6); } R(c, '#14181e', x - 3, eyeY - 3, 6, 2); R(c, '#14181e', x - 28, eyeY - 4, 8, 2); R(c, '#14181e', x + 20, eyeY - 4, 8, 2); }
  if (L.acc === 'earrings') { circle(c, x - 28, HY + 13, 3, L.ac); circle(c, x + 28, HY + 13, 3, L.ac); P(c, '#fff', x - 29, HY + 12); P(c, '#fff', x + 27, HY + 12); }
  if (L.acc === 'headphones') { for (let a = 0; a <= 20; a++) { const t = Math.PI + a / 20 * Math.PI; R(c, ol, x + Math.cos(t) * 33 - 2, HY - 6 + Math.sin(t) * 38 - 1, 4, 4); R(c, '#3a3a44', x + Math.cos(t) * 33 - 1, HY - 6 + Math.sin(t) * 38, 3, 3); } rr(c, x - 38, HY - 2, 12, 22, 4, ol); rr(c, x - 37, HY - 1, 10, 20, 3, '#c0392b'); rr(c, x + 26, HY - 2, 12, 22, 4, ol); rr(c, x + 27, HY - 1, 10, 20, 3, '#c0392b'); R(c, '#e0705a', x - 36, HY + 1, 2, 12); }
  // --- руки ---
  const sd2 = [-1, 1]; const handPts: any[] = [];
  for (const sd of sd2) {
    const li = s.lift[sd < 0 ? 0 : 1];
    let hx = x + sd * (50 - li * 6), hy = 242 - li * 74 + by;
    if (s.emo === 'anger' && li > 0.1) hx += Math.sin(s.t * 20) * 2;
    if (s.emo === 'impatient' && sd > 0 && li < 0.3) hy += 0;
    if (s.phone && s.phone.hand === (sd > 0 ? 'r' : 'l')) { hx = x + sd * 40; hy = 178 + by; }
    if (s.handoffX !== undefined && sd > 0) { hx = s.handoffX; hy = s.handoffY; }
    const shx = x + sd * 56, shy = 160 + by; const elx = shx + sd * (14 + li * 8), ely = (shy + hy) / 2 + 22;
    limb(c, shx, shy, elx, ely, 26, sc, ol); limb(c, elx, ely, hx, hy - 8, 22, sc, ol);
    R(c, scd, hx - 11, hy - 14, 22, 4); R(c, scl, hx - 11, hy - 16, 22, 2); // манжета
    const tap = s.emo === 'impatient' && sd > 0 ? (Math.floor(s.t * 6) & 1) * 2 : 0;
    handPts.push([hx, hy, sd, tap]);
  }
  for (const [hx, hy, sd, tap] of handPts) hand(c, hx, hy, sk, sd, tap);
  if (s.phone && s.phone.hand) { const [hx, hy] = handPts[s.phone.hand === 'r' ? 1 : 0]; drawMini(c, hx - 11, hy - 42, 24, 46, s.phone.body, { off: s.phone.off, crack: s.phone.crack, seed: s.seed }); hand(c, hx, hy + 2, sk, 1, 0); }
  // тёмная дымка у стойки
  dither(c, 'rgba(10,6,4,.25)', x - 70, 236, 140, 14);
  c.restore();
  s.handPts = handPts;
}
