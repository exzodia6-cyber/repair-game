// @ts-nocheck
// Базовые пиксельные примитивы для рисования без сглаживания
export const W = 640, H = 360;
export type Ctx = CanvasRenderingContext2D;
export const FONT = '8px "Press Start 2P"';

export function rng(seed: number) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
export function hash(str: string) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

const colCache: Record<string, number[]> = {};
export function rgb(c: string): number[] {
  if (colCache[c]) return colCache[c];
  let r = 0, g = 0, b = 0;
  if (c[0] === '#') { if (c.length === 4) { r = parseInt(c[1] + c[1], 16); g = parseInt(c[2] + c[2], 16); b = parseInt(c[3] + c[3], 16); } else { r = parseInt(c.slice(1, 3), 16); g = parseInt(c.slice(3, 5), 16); b = parseInt(c.slice(5, 7), 16); } }
  return (colCache[c] = [r, g, b]);
}
const shCache: Record<string, string> = {};
export function shade(c: string, k: number): string {
  const key = c + k; if (shCache[key]) return shCache[key];
  const [r, g, b] = rgb(c);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k))));
  const o = '#' + [f(r), f(g), f(b)].map(v => v.toString(16).padStart(2, '0')).join('');
  return (shCache[key] = o);
}
export function mix(a: string, b: string, t: number) {
  const A = rgb(a), B = rgb(b);
  return '#' + [0, 1, 2].map(i => Math.round(A[i] + (B[i] - A[i]) * t).toString(16).padStart(2, '0')).join('');
}
export function mk(w: number, h: number): HTMLCanvasElement { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; x.imageSmoothingEnabled = false; return c; }
export function cx(c: HTMLCanvasElement): Ctx { const x = c.getContext('2d')!; x.imageSmoothingEnabled = false; return x; }

export function R(c: Ctx, col: string, x: number, y: number, w: number, h: number) {
  c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
export function P(c: Ctx, col: string, x: number, y: number) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), 1, 1); }
export function ell(c: Ctx, x: number, y: number, rx: number, ry: number, col: string) {
  c.fillStyle = col; x = Math.round(x); y = Math.round(y);
  for (let dy = -ry; dy <= ry; dy++) { const k = ry === 0 ? 1 : Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry + 0.3))); const hw = Math.round(rx * k); c.fillRect(x - hw, y + dy, hw * 2 + 1, 1); }
}
export function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number, col: string) {
  c.fillStyle = col; x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  r = Math.min(r, w >> 1, h >> 1);
  for (let i = 0; i < h; i++) {
    let inset = 0; const d = i < r ? r - i : (i >= h - r ? i - (h - r - 1) : 0);
    if (d > 0) inset = Math.round(r - Math.sqrt(Math.max(0, r * r - (d - 0.5) * (d - 0.5))));
    c.fillRect(x + inset, y + i, w - inset * 2, 1);
  }
}
// скруглённая панель с обводкой
export function rro(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string, out: string) {
  rr(c, x - 1, y - 1, w + 2, h + 2, r + 1, out); rr(c, x, y, w, h, r, fill);
}
export function line(c: Ctx, x0: number, y0: number, x1: number, y1: number, col: string, th = 1) {
  c.fillStyle = col; x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx - dy; let n = 0;
  while (n++ < 2000) { c.fillRect(x0 - (th >> 1), y0 - (th >> 1), th, th); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 > -dy) { e -= dy; x0 += sx; } if (e2 < dx) { e += dx; y0 += sy; } }
}
export function trap(c: Ctx, cxx: number, y: number, w1: number, w2: number, h: number, col: string) {
  c.fillStyle = col;
  for (let i = 0; i < h; i++) { const w = Math.round(w1 + (w2 - w1) * (i / Math.max(1, h - 1))); c.fillRect(Math.round(cxx - w / 2), Math.round(y + i), w, 1); }
}
export function circle(c: Ctx, x: number, y: number, r: number, col: string) { ell(c, x, y, r, r, col); }
export function ring(c: Ctx, x: number, y: number, r: number, col: string) {
  c.fillStyle = col; x = Math.round(x); y = Math.round(y);
  for (let a = 0; a < 64; a++) { const t = a / 64 * Math.PI * 2; c.fillRect(Math.round(x + Math.cos(t) * r), Math.round(y + Math.sin(t) * r), 1, 1); }
}
const patCache: Record<string, CanvasPattern> = {};
export function dither(c: Ctx, col: string, x: number, y: number, w: number, h: number, phase = 0) {
  let p = patCache[col + phase];
  if (!p) { const k = mk(2, 2), kc = cx(k); kc.fillStyle = col; if (phase) { kc.fillRect(1, 0, 1, 1); kc.fillRect(0, 1, 1, 1); } else { kc.fillRect(0, 0, 1, 1); kc.fillRect(1, 1, 1, 1); } p = patCache[col + phase] = c.createPattern(k, 'repeat')!; }
  c.fillStyle = p; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
export function inside(mx: number, my: number, x: number, y: number, w: number, h: number) { return mx >= x && my >= y && mx < x + w && my < y + h; }

// ---- текст ----
export function text(c: Ctx, s: string, x: number, y: number, col = '#f4ead5', o: any = {}) {
  c.font = FONT; c.textBaseline = 'top';
  const w = s.length * 8;
  if (o.align === 'center') x -= Math.round(w / 2); else if (o.align === 'right') x -= w;
  x = Math.round(x); y = Math.round(y);
  c.textAlign = 'left';
  if (o.outline) { c.fillStyle = o.outline; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) c.fillText(s, x + dx, y + dy); }
  else if (o.shadow !== false && o.shadow !== 0) { c.fillStyle = o.shadow || 'rgba(0,0,0,.55)'; c.fillText(s, x + 1, y + 1); }
  c.fillStyle = col; c.fillText(s, x, y);
  return w;
}
export function wrap(s: string, maxChars: number): string[] {
  const out: string[] = []; let cur = '';
  for (const word of s.split(' ')) {
    if ((cur + ' ' + word).trim().length > maxChars) { if (cur) out.push(cur); cur = word; } else cur = (cur + ' ' + word).trim();
  }
  if (cur) out.push(cur); return out;
}
export function money(n: number) { const s = Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' '); return (n < 0 ? '-' : '') + s + 'р'; }
export function fmtTime(m: number) { m = Math.floor(m); const h = Math.floor(m / 60), mm = m % 60; return String(h).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); }

// ---- панели и кнопки ----
export function panel(c: Ctx, x: number, y: number, w: number, h: number, o: any = {}) {
  const bg = o.bg || '#2a2420', bd = o.bd || '#0e0b09', hi = o.hi || '#6b5a48';
  R(c, bd, x, y, w, h); R(c, bg, x + 1, y + 1, w - 2, h - 2);
  R(c, hi, x + 1, y + 1, w - 2, 1); R(c, hi, x + 1, y + 1, 1, h - 2);
  R(c, shade(bg, -0.4), x + 1, y + h - 2, w - 2, 1); R(c, shade(bg, -0.4), x + w - 2, y + 1, 1, h - 2);
}
export function button(c: Ctx, x: number, y: number, w: number, h: number, label: string, hover: boolean, o: any = {}) {
  const base = o.disabled ? '#3a3632' : (o.col || '#5a4630');
  const bg = hover && !o.disabled ? shade(base, 0.18) : base;
  R(c, '#0e0b09', x, y, w, h); R(c, bg, x + 1, y + 1, w - 2, h - 2);
  R(c, shade(bg, 0.3), x + 1, y + 1, w - 2, 1); R(c, shade(bg, -0.35), x + 1, y + h - 2, w - 2, 1);
  const col = o.disabled ? '#7a746a' : (o.tc || '#fff2d0');
  text(c, label, x + w / 2, y + Math.round((h - 8) / 2), col, { align: 'center' });
}
export function stars(c: Ctx, x: number, y: number, n: number) {
  for (let i = 0; i < 5; i++) {
    const col = i < n ? '#ffd23c' : '#4a4036';
    const px = x + i * 10;
    R(c, col, px + 3, y, 2, 2); R(c, col, px + 2, y + 2, 4, 2); R(c, col, px, y + 3, 8, 2); R(c, col, px + 1, y + 5, 6, 2); R(c, col, px + 1, y + 7, 2, 1); R(c, col, px + 5, y + 7, 2, 1);
  }
}
// простая шумовая текстура
export function noiseTex(w: number, h: number, base: string, seed: number, amt = 0.08, grain = 0): HTMLCanvasElement {
  const k = mk(w, h), c = cx(k), r = rng(seed);
  R(c, base, 0, 0, w, h);
  for (let i = 0; i < w * h * 0.5; i++) { const x = (r() * w) | 0, y = (r() * h) | 0; c.fillStyle = r() < 0.5 ? shade(base, amt) : shade(base, -amt); c.fillRect(x, y, 1 + (grain ? (r() * grain) | 0 : 0), 1); }
  return k;
}
