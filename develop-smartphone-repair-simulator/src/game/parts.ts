// @ts-nocheck
// Устройство смартфонов: раскладка деталей, правила разборки, рисование компонентов
import { trap, R, P, ell, rr, rro, line, circle, ring, dither, shade, mix, rng, text, mk, cx } from './gfx';
import { phoneById, FAULTS } from './data';

export const COMPS: any = {
  cover: { name: 'Задняя крышка', cov: [], tool: 'suction', scr: 'cover', side: 'back', big: true },
  shield: { name: 'Защитная пластина', cov: ['cover'], tool: 'tweezers', scr: 'shield', side: 'back' },
  battery: { name: 'Аккумулятор', cov: ['cover'], tool: 'hand', conn: 'battConn', adh: true, side: 'back' },
  camera: { name: 'Основная камера', cov: ['cover'], tool: 'tweezers', conn: 'camConn', side: 'back' },
  board: { name: 'Материнская плата', cov: ['cover', 'shield'], tool: 'hand', scr: 'board', side: 'back', allConns: true },
  port: { name: 'Плата разъёма', cov: ['cover'], tool: 'hand', scr: 'port', conn: 'portConn', side: 'back' },
  speaker: { name: 'Динамик', cov: ['cover'], tool: 'tweezers', side: 'back' },
  mic: { name: 'Микрофон', cov: ['cover'], tool: 'tweezers', pads: 2, side: 'back' },
  flex: { name: 'Шлейф', cov: ['cover'], tool: 'tweezers', conn: 'flexConn', side: 'back' },
  button: { name: 'Кнопка питания', cov: ['cover', 'board'], tool: 'tweezers', side: 'back' },
  display: { name: 'Дисплей', cov: [], tool: 'suction', conn: 'dispConn', side: 'front', big: true },
};
export const CONNS: any = { battConn: { owner: 'battery', cov: ['cover', 'shield'], name: 'Разъём батареи' }, dispConn: { owner: 'display', cov: ['cover', 'shield'], name: 'Разъём дисплея' }, camConn: { owner: 'camera', cov: ['cover', 'shield'], name: 'Разъём камеры' }, portConn: { owner: 'port', cov: ['cover'], name: 'Разъём платы зарядки' }, flexConn: { owner: 'flex', cov: ['cover'], name: 'Разъём шлейфа' } };
export const REPLACEABLE = ['display', 'battery', 'camera', 'port', 'speaker', 'flex', 'button', 'mic'];
export const TOOLNAMES: any = { hand: 'руками', tweezers: 'пинцетом', suction: 'присоской', spudger: 'медиатором', ph: 'крестовой отвёрткой', pt: 'звёздочкой' };

const LAY: any = {
  std: { camera: [.09, .05, .28, .14], board: [.05, .04, .90, .31], shield: [.40, .06, .52, .22], battery: [.09, .38, .75, .38], port: [.08, .80, .52, .13], speaker: [.66, .80, .26, .13], mic: [.60, .945, .06, .03], flex: [.87, .33, .07, .45], button: [.91, .10, .06, .12], battConn: [.46, .24], dispConn: [.80, .24], camConn: [.44, .10], portConn: [.10, .29], flexConn: [.86, .30] },
  inv: { camera: [.52, .05, .36, .14], board: [.05, .56, .90, .26], shield: [.08, .58, .52, .20], battery: [.10, .22, .78, .30], port: [.08, .86, .45, .11], speaker: [.60, .86, .30, .11], mic: [.54, .955, .06, .03], flex: [.03, .24, .06, .34], button: [.91, .62, .06, .12], battConn: [.30, .60], dispConn: [.52, .72], camConn: [.14, .70], portConn: [.74, .60], flexConn: [.06, .56] },
};
const layCache: any = {};
export function layoutOf(m: any) {
  if (layCache[m.id]) return layCache[m.id];
  const kind = m.layout === 'inv' ? 'inv' : 'std', mir = m.layout === 'flip', L = LAY[kind], w = m.w, h = m.h; const out: any = { comps: {}, conns: {}, screws: {} };
  for (const k of Object.keys(L)) {
    const v = L[k]; if (v.length === 4) { let x = Math.round(v[0] * w), y = Math.round(v[1] * h), ww = Math.max(8, Math.round(v[2] * w)), hh = Math.max(5, Math.round(v[3] * h)); if (mir) x = w - x - ww; out.comps[k] = { x, y, w: ww, h: hh }; }
    else { let x = Math.round(v[0] * w), y = Math.round(v[1] * h); if (mir) x = w - x; out.conns[k] = { x: x - 6, y: y - 3, w: 12, h: 7 }; }
  }
  const cb = out.comps; const cover: any[] = [], n = m.bs.n;
  if (n === 2) cover.push([w * .22, h - 8], [w * .78, h - 8]); else if (n === 3) cover.push([w / 2, 8], [8, h - 8], [w - 8, h - 8]); else { cover.push([8, 8], [w - 8, 8], [8, h - 8], [w - 8, h - 8]); if (n === 6) cover.push([8, h / 2], [w - 8, h / 2]); }
  out.screws.cover = cover.map(p => ({ x: Math.round(p[0]), y: Math.round(p[1]) }));
  const s = cb.shield, sh = [[s.x + 5, s.y + 5], [s.x + s.w - 5, s.y + s.h - 5]]; if (m.shield === 3) sh.push([s.x + s.w - 5, s.y + 5]); out.screws.shield = sh.map(p => ({ x: p[0], y: p[1] }));
  const b = cb.board; out.screws.board = [{ x: b.x + 6, y: b.y + b.h - 5 }, { x: b.x + b.w - 6, y: b.y + b.h - 5 }];
  const p = cb.port; out.screws.port = [{ x: p.x + 4, y: p.y + p.h / 2 | 0 }, { x: p.x + p.w - 4, y: p.y + p.h / 2 | 0 }];
  // площадки пайки
  const mc = cb.mic; out.pads = { mic: [{ x: mc.x - 3, y: mc.y + 2 }, { x: mc.x + mc.w + 2, y: mc.y + 2 }], port: [0, 1, 2, 3].map(i => ({ x: p.x + 9 + i * Math.floor((p.w - 18) / 3), y: p.y + p.h - 3 })) };
  return (layCache[m.id] = out);
}
export const phoneRect = (m: any) => ({ x: Math.round(320 - m.w / 2), y: 181 - Math.round(m.h / 2) + 3, w: m.w, h: m.h });

// -------- экземпляр телефона --------
export function createPhone(visit: any) {
  const m = phoneById(visit.model), L = layoutOf(m);
  const ph: any = { m, visit, side: 'front', c: {}, conn: {}, screws: [], soft: false, power: 'off', powerT: 0, plug: false, flipT: 0, seed: visit.seed || 5, os: null, scratches: [] };
  Object.keys(COMPS).forEach(id => { ph.c[id] = { in: true, bad: false, isNew: false, adh: id === 'battery' ? 1 : 0 }; });
  Object.keys(CONNS).forEach(id => ph.conn[id] = true);
  ['cover'].forEach(k => L.screws.cover.forEach((p: any, i: number) => ph.screws.push({ id: 'c' + i, part: 'cover', x: p.x, y: p.y, type: m.bs.type, in: true, ang: Math.random() * 6 })));
  ['shield', 'board', 'port'].forEach(k => L.screws[k].forEach((p: any, i: number) => ph.screws.push({ id: k[0] + i, part: k, x: p.x, y: p.y, type: m.inType, in: true, ang: Math.random() * 6 })));
  ph.c.mic.pads = L.pads.mic.map(() => ({ s: 0, heat: 0 })); ph.c.port.pads = L.pads.port.map(() => ({ s: 0, heat: 0 }));
  visit.faults.forEach((f: string) => {
    if (f === 'crack') ph.c.display.bad = 'crack'; if (f === 'screen') ph.c.display.bad = 'lines'; if (f === 'camera') ph.c.camera.bad = 1; if (f === 'battery') ph.c.battery.bad = 1;
    if (f === 'port_bent') ph.c.port.bad = 'bent'; if (f === 'port_cold') ph.c.port.pads.forEach((p: any) => p.s = 2); if (f === 'speaker') ph.c.speaker.bad = 1; if (f === 'mic') ph.c.mic.bad = 1;
    if (f === 'water') { ph.c.board.crust = 1; ph.c.board.resid = 1; } if (f === 'dirt') ph.c.port.dirt = 1; if (f === 'flex') ph.c.flex.bad = 1; if (f === 'button') ph.c.button.bad = 1; if (f === 'soft') ph.soft = true;
  });
  if (visit.photos) ph.photos = true;
  return ph;
}
export function compBad(st: any, id: string) { return !!st.bad || (id === 'board' && ((st.crust || 0) > 0.02 || (st.resid || 0) > 0.02)) || (id === 'port' && ((st.dirt || 0) > 0.05 || (st.pads && st.pads.some((p: any) => p.s !== 0)))) || (id === 'mic' && st.pads && st.pads.some((p: any) => p.s !== 0)); }
export function exposed(ph: any, covers: string[]) { return covers.every(k => !ph.c[k].in); }
export function canRemove(ph: any, id: string): string | null {
  const d = COMPS[id], st = ph.c[id];
  for (const k of d.cov) if (ph.c[k].in) return 'Деталь закрыта: ' + COMPS[k].name.toLowerCase();
  if (ph.screws.some((s: any) => s.part === id && s.in)) return 'Деталь закреплена винтами';
  if (d.conn && ph.conn[d.conn]) return 'Сначала отсоедините шлейф';
  if (d.allConns && Object.keys(CONNS).some(k => ph.conn[k])) return 'Отсоедините все шлейфы от платы';
  if (d.adh && st.adh > 0.03) return 'Аккумулятор приклеен: подденьте медиатором';
  if (d.pads && st.pads.some((p: any) => p.s !== 1)) return 'Припой не расплавлен: прогрейте площадки';
  return null;
}
export function canInstall(ph: any, id: string): string | null {
  const d = COMPS[id];
  if (ph.c[id].in) return 'Место занято';
  if (d.side !== ph.side) return d.side === 'front' ? 'Переверните телефон лицевой стороной' : 'Переверните телефон задней стороной';
  for (const k of d.cov) if (ph.c[k].in) return 'Мешает: ' + COMPS[k].name.toLowerCase();
  if (id === 'shield' && !ph.c.board.in) return 'Сначала установите плату';
  if (id === 'cover') { /* ok */ }
  return null;
}
export function accessible(ph: any, id: string) { const d = COMPS[id]; return d.cov.every((k: string) => !ph.c[k].in) && (d.side === ph.side); }
export function connReady(ph: any, id: string) { const d = CONNS[id]; return ph.c.board.in && d.cov.every((k: string) => !ph.c[k].in) && ph.side === 'back'; }

export function assembleIssues(ph: any) {
  const out: string[] = [];
  Object.keys(COMPS).forEach(k => { if (!ph.c[k].in) out.push('Не установлено: ' + COMPS[k].name.toLowerCase()); });
  if (ph.screws.some((s: any) => !s.in)) out.push('Не хватает винтов'); 
  Object.keys(CONNS).forEach(k => { if (!ph.conn[k]) out.push('Не подключён: ' + CONNS[k].name.toLowerCase()); });
  return out;
}
export function faultIssues(ph: any) {
  const out: string[] = [];
  Object.keys(COMPS).forEach(k => { if (compBad(ph.c[k], k)) out.push(COMPS[k].name); });
  if (ph.soft) out.push('Программная ошибка');
  return out;
}
export function powerOK(ph: any) {
  const c = ph.c;
  if (!c.button.in || c.button.bad) return 'button';
  if (!c.board.in || !c.battery.in || !ph.conn.battConn) return 'nobatt';
  if (!c.display.in || !ph.conn.dispConn) return 'nodisp';
  return 'ok';
}
export function chargeOK(ph: any) { const c = ph.c; return ph.plug && c.port.in && ph.conn.portConn && !compBad(c.port, 'port') && c.battery.in && ph.conn.battConn && c.board.in; }

// -------- рисование --------
function lenses(c: any, r: any, type: string, bad: any, big = false) {
  const n = { single: 1, dual: 2, triple: 3, quad: 4 }[type]; const pts: number[][] = []; const mx = r.x + r.w / 2, my = r.y + r.h / 2;
  let rad = Math.min(r.w, r.h) * (n === 1 ? 0.36 : n === 2 ? 0.27 : n === 3 ? 0.25 : 0.2);
  if (n === 1) pts.push([mx, my]); if (n === 2) pts.push([mx - r.w * 0.22, my], [mx + r.w * 0.22, my]); if (n === 3) pts.push([mx - r.w * 0.2, my - r.h * 0.2], [mx - r.w * 0.2, my + r.h * 0.22], [mx + r.w * 0.2, my]); if (n === 4) pts.push([mx - r.w * .22, my - r.h * .22], [mx + r.w * .22, my - r.h * .22], [mx - r.w * .22, my + r.h * .22], [mx + r.w * .22, my + r.h * .22]);
  rad = Math.max(3, Math.round(rad));
  pts.forEach(([x, y], i) => { circle(c, x, y, rad + 1, '#0a0a0c'); circle(c, x, y, rad, '#9aa0a8'); circle(c, x, y, rad - 1, '#3a3e46'); circle(c, x, y, Math.max(1, rad - 2), '#10162a'); circle(c, x, y, Math.max(1, rad - 3), i === 0 ? '#2a3a7a' : '#2a2a5a'); P(c, '#aac4ff', x - 1, y - 1); P(c, '#fff', x - rad / 2 | 0, y - rad / 2 | 0); if (bad) { line(c, x - rad, y - rad, x + rad, y + rad - 1, '#e8f0f8'); line(c, x + 1, y - rad, x - 2, y + rad, '#e8f0f8'); } });
  if (n > 1) { R(c, '#f4e6a0', r.x + r.w - 6, r.y + 3, 3, 3); R(c, '#e8d070', r.x + r.w - 6, r.y + 3, 3, 1); }
}
const bodyTex: any = {};
export function drawFrame(c: any, ph: any) {
  const m = ph.m, w = m.w, h = m.h; const fr = shade(m.body, -0.35);
  rr(c, -2, -2, w + 4, h + 4, m.r + 2, '#08080c'); rr(c, 0, 0, w, h, m.r, fr); R(c, shade(fr, 0.25), m.r, 1, w - m.r * 2, 1);
  rr(c, 3, 3, w - 6, h - 6, Math.max(4, m.r - 3), '#1d2026');
  const r = rng(ph.seed); for (let i = 0; i < 70; i++) { const x = 5 + r() * (w - 10), y = 5 + r() * (h - 10); R(c, r() < 0.5 ? '#262a32' : '#16191e', x, y, 1 + r() * 4, 1); }
  R(c, '#383d48', 8, 4, w - 16, 1); R(c, '#383d48', 8, h - 5, w - 16, 1); R(c, '#2d323c', 3, h * 0.45, 1, 30); R(c, '#2d323c', w - 4, h * 0.2, 1, 40);
  const L = layoutOf(m); // стойки под винты
  ph.screws.forEach((s: any) => { circle(c, s.x, s.y, 3, '#2d323c'); circle(c, s.x, s.y, 2, '#15171c'); });
  Object.keys(L.comps).forEach(k => { if (COMPS[k] && (k === 'battery' || k === 'port' || k === 'speaker' || k === 'camera' || k === 'board' || k === 'shield' || k === 'flex' || k === 'mic' || k === 'button')) { const q = L.comps[k]; if (!ph.c[k].in && !(k === 'button' && ph.c.board.in)) { c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(q.x, q.y, q.w, 1); c.fillRect(q.x, q.y + q.h - 1, q.w, 1); c.fillRect(q.x, q.y, 1, q.h); c.fillRect(q.x + q.w - 1, q.y, 1, q.h); R(c, 'rgba(0,0,0,.18)', q.x + 1, q.y + 1, q.w - 2, q.h - 2); } } });
}
export function drawCover(c: any, m: any, st: any, seed = 1) {
  const w = m.w, h = m.h, b = m.body; rr(c, -1, -1, w + 2, h + 2, m.r + 1, '#0a0a0e'); rr(c, 0, 0, w, h, m.r, b);
  for (let i = 0; i < h; i += 2) { const k = Math.sin(i / h * 3.1) * 0.12; R(c, shade(b, k - 0.03), 2, i, w - 4, 2); }
  rr(c, 0, 0, w, h, m.r, 'rgba(0,0,0,0)'); R(c, shade(b, 0.35), m.r, 1, w - m.r * 2, 1); R(c, shade(b, -0.4), m.r, h - 2, w - m.r * 2, 1); R(c, shade(b, 0.2), 1, m.r, 1, h - m.r * 2); R(c, shade(b, -0.3), w - 2, m.r, 1, h - m.r * 2);
  const r = rng(seed * 7 + 1); if (m.back === 'metal') for (let i = 0; i < 90; i++) R(c, shade(b, r() < 0.5 ? 0.12 : -0.12), 3 + r() * (w - 20), 3 + r() * (h - 6), 4 + r() * 14, 1);
  if (m.back === 'plastic' || m.back === 'matte') for (let i = 0; i < 160; i++) P(c, shade(b, r() < 0.5 ? 0.08 : -0.08), 3 + r() * (w - 6), 3 + r() * (h - 6));
  if (m.back === 'rugged') { R(c, '#1a1a1e', 0, 0, 18, 6); R(c, '#1a1a1e', 0, 0, 6, 18); R(c, '#1a1a1e', w - 18, 0, 18, 6); R(c, '#1a1a1e', w - 6, 0, 6, 18); R(c, '#1a1a1e', 0, h - 6, 18, 6); R(c, '#1a1a1e', 0, h - 18, 6, 18); R(c, '#1a1a1e', w - 18, h - 6, 18, 6); R(c, '#1a1a1e', w - 6, h - 18, 6, 18); for (let i = 0; i < 12; i++) R(c, '#26262c', 12 + i * 10, h - 22, 5, 14); }
  if (m.back === 'glass') { for (let i = 0; i < 6; i++) line(c, w * 0.25 + i * 3, 0, -10 + i * 3, h * 0.6, 'rgba(255,255,255,' + (0.05 + (i % 2) * 0.04) + ')', 2); }
  const L = layoutOf(m), cr = L.comps.camera; rr(c, cr.x - 4, cr.y - 3, cr.w + 8, cr.h + 6, 8, '#0a0a0e'); rr(c, cr.x - 3, cr.y - 2, cr.w + 6, cr.h + 4, 7, m.back === 'glass' ? '#1d2027' : shade(b, -0.5)); R(c, 'rgba(255,255,255,.14)', cr.x, cr.y - 1, cr.w - 2, 1);
  lenses(c, cr, m.cam, false);
  const lw = m.brand.length * 8; text(c, m.brand, w / 2, h * 0.52, shade(b, m.back === 'plastic' ? 0.35 : 0.3), { shadow: 'rgba(0,0,0,.35)' });
  for (let i = 0; i < 4; i++) R(c, shade(b, -0.35), 10 + r() * (w - 20), h - 30 - r() * 20, 1 + r() * 6, 1);
  R(c, 'rgba(255,255,255,.1)', 8, 14, 3, h * 0.45); R(c, 'rgba(255,255,255,.06)', 14, 20, 2, h * 0.35);
  // сколы/потёртости
  for (let i = 0; i < 8; i++) R(c, 'rgba(240,240,240,.3)', 5 + r() * (w - 10), 5 + r() * (h - 10), 3 + r() * 9, 1);
  R(c, shade(b, -0.5), 0, h - 3, 6, 2); R(c, shade(b, -0.5), w - 6, 2, 5, 2);
}
export function drawShield(c: any, r: any, m: any) {
  rr(c, r.x - 1, r.y - 1, r.w + 2, r.h + 2, 3, '#10131a'); rr(c, r.x, r.y, r.w, r.h, 3, '#9aa3ad'); R(c, '#cfd8e0', r.x + 2, r.y + 1, r.w - 4, 1); R(c, '#6a737d', r.x + 2, r.y + r.h - 2, r.w - 4, 1);
  rr(c, r.x + 5, r.y + 5, r.w - 10, r.h - 10, 2, '#8a939d'); R(c, '#b8c2cc', r.x + 6, r.y + 6, r.w - 12, 1); R(c, '#6a737d', r.x + 6, r.y + r.h - 7, r.w - 12, 1);
  const g = rng(9); for (let i = 0; i < 30; i++) R(c, g() < 0.5 ? '#aeb7c1' : '#7e8791', r.x + 3 + g() * (r.w - 6), r.y + 3 + g() * (r.h - 6), 1 + g() * 3, 1);
  for (let i = 0; i < Math.floor(r.w / 14); i++) { circle(c, r.x + 10 + i * 12, r.y + r.h / 2, 1, '#555d66'); }
  R(c, '#c98a4a', r.x + r.w - 20, r.y + r.h - 13, 14, 8); R(c, '#e8b878', r.x + r.w - 20, r.y + r.h - 13, 14, 1); // медная лента
  R(c, '#e8f0f0', r.x + 8, r.y + r.h - 12, 12, 6); R(c, '#2a2a2a', r.x + 9, r.y + r.h - 10, 8, 1); R(c, '#2a2a2a', r.x + 9, r.y + r.h - 8, 5, 1);
}
export function drawBattery(c: any, r: any, st: any, m: any) {
  const bad = st.bad;
  if (bad) { rr(c, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 8, '#0a0a0e'); rr(c, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 7, '#4a5260'); }
  rr(c, r.x - 1, r.y - 1, r.w + 2, r.h + 2, 5, '#0a0a0e'); rr(c, r.x, r.y, r.w, r.h, 4, bad ? '#8a929e' : '#aab2bc');
  R(c, bad ? '#c4ccd6' : '#d4dce4', r.x + 3, r.y + 1, r.w - 6, 2); R(c, bad ? '#5a626e' : '#7a828e', r.x + 3, r.y + r.h - 3, r.w - 6, 2); R(c, 'rgba(255,255,255,.15)', r.x + 4, r.y + 4, 4, r.h - 8);
  const lb = { x: r.x + 6, y: r.y + 12, w: r.w - 12, h: Math.min(r.h - 24, 52) }; if (lb.h > 20) { R(c, '#f0ece0', lb.x, lb.y, lb.w, lb.h); R(c, '#2a2a2e', lb.x, lb.y, lb.w, 8); R(c, m.body, lb.x, lb.y + 8, lb.w, 2); text(c, 'Li-Po', lb.x + 2, lb.y, '#fff', { shadow: 0 }); text(c, m.mah + 'mAh', lb.x + 2, lb.y + 12, '#1a1a1a', { shadow: 0 }); if (lb.h > 32) text(c, '3.85V', lb.x + 2, lb.y + 22, '#3a3a3a', { shadow: 0 }); for (let i = 0; i < 20; i++) R(c, '#1a1a1a', lb.x + 3 + i * 2 + (i % 3), lb.y + lb.h - 8, 1 + (i % 2), 5); R(c, '#e8a02a', lb.x + lb.w - 9, lb.y + 12, 6, 6); }
  R(c, '#d98a2a', r.x + 6, r.y + 3, r.w - 12, 4); R(c, '#f0b45a', r.x + 6, r.y + 3, r.w - 12, 1);
  if (r.h > 40) { R(c, '#e8d9a0', r.x + 4, r.y + r.h - 12, 12, 8); R(c, '#2a2a2a', r.x + 6, r.y + r.h - 10, 8, 1); R(c, '#c02020', r.x + 6, r.y + r.h - 8, 3, 2); }
  if (bad) { for (let i = 0; i < 7; i++) line(c, r.x + 6 + i * (r.w / 7), r.y + r.h - 1, r.x + 14 + i * (r.w / 7), r.y + 6, 'rgba(30,34,40,.45)'); ell(c, r.x + r.w / 2, r.y + r.h / 2, r.w / 2 - 5, r.h / 2 - 8, 'rgba(255,255,255,.07)'); R(c, '#c93a2a', r.x + r.w - 14, r.y + 6, 9, 9); text(c, '!', r.x + r.w - 12, r.y + 7, '#fff', { shadow: 0 }); }
  R(c, '#1c1c22', r.x + r.w / 2 - 6, r.y - 3, 12, 4); R(c, '#e08a2a', r.x + r.w / 2 - 4, r.y - 6, 8, 4);
}
export function drawCamera(c: any, r: any, st: any, m: any) {
  rr(c, r.x - 1, r.y - 1, r.w + 2, r.h + 2, 4, '#0a0a0e'); rr(c, r.x, r.y, r.w, r.h, 3, '#2c3038'); R(c, '#4a505a', r.x + 2, r.y + 1, r.w - 4, 1); lenses(c, { x: r.x, y: r.y, w: r.w, h: r.h }, m.cam, st.bad);
  R(c, '#d98a2a', r.x + r.w - 5, r.y + r.h - 3, 4, 3);
  if (st.bad) { R(c, '#d0d8e0', r.x + 3, r.y + r.h - 4, 2, 2); }
}
const pcbCache: any = {};
export function drawBoard(c: any, r: any, st: any, m: any, seed = 1) {
  const pc = m.pcb; rr(c, r.x - 1, r.y - 1, r.w + 2, r.h + 2, 4, '#050608'); rr(c, r.x, r.y, r.w, r.h, 3, pc); R(c, shade(pc, 0.25), r.x + 2, r.y + 1, r.w - 4, 1); R(c, shade(pc, -0.4), r.x + 2, r.y + r.h - 2, r.w - 4, 1);
  const g = rng(seed * 13 + 3);
  for (let i = 0; i < 46; i++) { let x = r.x + 4 + g() * (r.w - 8), y = r.y + 4 + g() * (r.h - 8); const hz = g() < 0.5; const l = 6 + g() * 22; line(c, x, y, hz ? Math.min(r.x + r.w - 3, x + l) : x, hz ? y : Math.min(r.y + r.h - 3, y + l), shade(pc, 0.16 + g() * 0.08)); }
  const chip = (x: number, y: number, w: number, h: number, lab = 0) => { R(c, '#050507', x - 1, y - 1, w + 2, h + 2); R(c, '#1a1c22', x, y, w, h); R(c, '#2c2f38', x, y, w, 1); R(c, '#2c2f38', x, y, 1, h); for (let i = 2; i < w - 2; i += 2) { R(c, '#c9b063', x + i, y - 1, 1, 1); R(c, '#c9b063', x + i, y + h, 1, 1); } for (let i = 2; i < h - 2; i += 2) { R(c, '#c9b063', x - 1, y + i, 1, 1); R(c, '#c9b063', x + w, y + i, 1, 1); } if (lab) { R(c, '#3a3e48', x + 3, y + h / 2 - 2, w - 8, 1); R(c, '#3a3e48', x + 3, y + h / 2 + 1, w - 12, 1); P(c, '#9aa0aa', x + 2, y + 2); } };
  const cs = Math.min(r.h - 14, 24); chip(r.x + 8 + (r.w > 120 ? r.w * 0.4 : 4), r.y + 8, cs, cs, 1); chip(r.x + r.w - 30, r.y + r.h - 22, 18, 12, 1); chip(r.x + 8, r.y + r.h - 22, 14, 14, 1); if (r.w > 100) chip(r.x + r.w - 52, r.y + 8, 14, 10);
  for (let i = 0; i < 26; i++) { const x = r.x + 5 + g() * (r.w - 10), y = r.y + 4 + g() * (r.h - 8); R(c, '#b8935a', x, y, 3, 2); R(c, '#e0c080', x, y, 1, 2); }
  for (let i = 0; i < 18; i++) P(c, '#d8b45a', r.x + 3 + g() * (r.w - 6), r.y + 3 + g() * (r.h - 6));
  circle(c, r.x + r.w - 8, r.y + 8, 3, '#c9b063'); circle(c, r.x + r.w - 8, r.y + 8, 1, '#1a1c22'); R(c, '#9aa3ad', r.x + 4, r.y + 4, 14, 10); R(c, '#6a737d', r.x + 4, r.y + 12, 14, 2);
  const crust = st.crust || 0, resid = st.resid || 0;
  if (crust > 0.02 || resid > 0.02) { const k = rng(77); for (let i = 0; i < 26; i++) { const x = r.x + 4 + k() * (r.w - 10), y = r.y + 4 + k() * (r.h - 10), sz = 3 + k() * 6; const lv = k(); if (lv < crust) { ell(c, x, y, sz, sz * 0.7, '#6fb89a'); ell(c, x - 1, y - 1, sz * 0.6, sz * 0.4, '#d7efe4'); P(c, '#fff', x - 2, y - 1); } else if (lv < resid) { dither(c, 'rgba(150,130,70,.55)', x - sz, y - sz * 0.6, sz * 2, sz * 1.2, i & 1); } } }
}
export function drawPort(c: any, r: any, st: any, m: any, ph?: any) {
  const pc = m.pcb; rr(c, r.x - 1, r.y - 1, r.w + 2, r.h + 2, 3, '#050608'); rr(c, r.x, r.y, r.w, r.h, 2, pc); R(c, shade(pc, 0.2), r.x + 2, r.y + 1, r.w - 4, 1);
  const g = rng(31); for (let i = 0; i < 12; i++) { const x = r.x + 3 + g() * (r.w - 6), y = r.y + 2 + g() * (r.h - 8); line(c, x, y, x + 8 + g() * 10, y, shade(pc, 0.18)); }
  const bent = st.bad === 'bent', ux = r.x + (r.w - 26) / 2 + (bent ? 3 : 0), uy = r.y + 2 + (bent ? 1 : 0);
  rr(c, ux - 1, uy - 1, 28, 11, 3, '#1c1f24'); rr(c, ux, uy, 26, 9, 3, '#b8c0c8'); R(c, '#e8f0f4', ux + 3, uy, 20, 1); R(c, '#7a828a', ux + 3, uy + 8, 20, 1); rr(c, ux + 3, uy + 2, 20, 5, 2, '#0e0f12'); R(c, '#3a3e46', ux + 5, uy + 4, 16, 1);
  for (let i = 0; i < 9; i++) R(c, '#d8b45a', ux + 5 + i * 2, uy + 2, 1, 1);
  if (bent) { line(c, ux + 22, uy + 1, ux + 26, uy + 7, '#2a2a2a'); R(c, '#05060a', ux + 24, uy + 3, 2, 4); R(c, '#7a828a', ux - 1, uy + 5, 3, 1); line(c, ux + 4, uy + 6, ux + 10, uy + 5, '#e8f0f4'); }
  const dirt = st.dirt || 0; if (dirt > 0.03) { const k = rng(5); for (let i = 0; i < 20 * dirt + 3; i++) { const x = ux + 3 + k() * 20, y = uy + 1 + k() * 7; R(c, k() < 0.5 ? '#6a5f4a' : '#8a8070', x, y, 1 + k() * 3, 1 + k() * 2); } for (let i = 0; i < 6; i++) dither(c, 'rgba(120,110,90,' + (0.6 * dirt) + ')', ux - 2 + i * 4, uy - 1, 5, 11, i & 1); }
  const pads = st.pads || (ph && ph.c.port.pads);
  (layoutOf(m).pads.port).forEach((p: any, i: number) => { const ps = pads ? pads[i] : { s: 0 }; const col = ps.s === 0 ? '#e0e4ea' : ps.s === 1 ? '#ff9a5a' : ps.s === 2 ? '#7a756a' : '#2a1a14'; ell(c, p.x, p.y, 3, 2, '#0a0a0c'); ell(c, p.x, p.y, 2, 1, col); if (ps.s === 0) P(c, '#fff', p.x - 1, p.y - 1); if (ps.s === 2) { P(c, '#2a2a2a', p.x, p.y); } });
  R(c, '#d8b45a', r.x + 2, r.y + r.h - 5, 4, 3); R(c, '#d8b45a', r.x + r.w - 6, r.y + r.h - 5, 4, 3);
}
export function drawSpeaker(c: any, r: any, st: any) {
  rr(c, r.x - 1, r.y - 1, r.w + 2, r.h + 2, 4, '#050608'); rr(c, r.x, r.y, r.w, r.h, 3, '#23262c'); R(c, '#3a3e48', r.x + 2, r.y + 1, r.w - 4, 1);
  for (let y = r.y + 4; y < r.y + r.h - 3; y += 3) for (let x = r.x + 4 + ((y / 3) & 1) * 1; x < r.x + r.w - 3; x += 3) P(c, '#0a0b0e', x, y);
  ring(c, r.x + r.w / 2, r.y + r.h / 2, Math.min(r.w, r.h) / 2 - 3, '#7a4a2a'); R(c, '#c98a4a', r.x + 2, r.y + r.h - 4, 5, 3); R(c, '#2a2a2a', r.x + 7, r.y + r.h - 3, 8, 1);
  if (st.bad) { line(c, r.x + 4, r.y + 3, r.x + r.w - 5, r.y + r.h - 4, '#05060a'); R(c, '#c02020', r.x + r.w - 6, r.y + 2, 3, 3); }
}
export function drawMic(c: any, r: any, st: any, ph?: any) {
  R(c, '#05060a', r.x - 1, r.y - 1, r.w + 2, r.h + 2); R(c, '#aab2ba', r.x, r.y, r.w, r.h); R(c, '#e8f0f4', r.x, r.y, r.w, 1); P(c, '#1a1c20', r.x + r.w / 2, r.y + r.h / 2);
  if (st.bad) R(c, '#6a5a3a', r.x + 1, r.y + 1, 2, 1);
}
export function drawFlex(c: any, r: any, st: any, ph?: any) {
  const pad = (x: number, y: number) => { R(c, '#d8b45a', x, y, r.w, 3); };
  if (!st.bad) { R(c, '#0a0a0e', r.x - 1, r.y - 1, r.w + 2, r.h + 2); R(c, '#d98a3a', r.x, r.y, r.w, r.h); R(c, '#f0b868', r.x, r.y, 1, r.h); R(c, '#a8602a', r.x + r.w - 1, r.y, 1, r.h); for (let y = r.y + 3; y < r.y + r.h - 3; y += 3) R(c, '#8a4a1a', r.x + 2, y, r.w - 4, 1); pad(r.x, r.y); pad(r.x, r.y + r.h - 3); }
  else { const mid = r.y + r.h * 0.5; R(c, '#0a0a0e', r.x - 1, r.y - 1, r.w + 2, (mid - r.y) - 3); R(c, '#d98a3a', r.x, r.y, r.w, mid - r.y - 4); for (let i = 0; i < r.w; i += 2) { R(c, '#d98a3a', r.x + i, mid - 5 + (i % 4), 1, 3 + (i % 3)); } R(c, '#0a0a0e', r.x - 1, mid + 6, r.w + 2, r.h - (mid - r.y) - 6); R(c, '#d98a3a', r.x, mid + 7, r.w, r.y + r.h - mid - 7); for (let i = 0; i < r.w; i += 2) R(c, '#d98a3a', r.x + i, mid + 3 - (i % 3), 1, 4); pad(r.x, r.y); pad(r.x, r.y + r.h - 3); R(c, '#3a2a1a', r.x + 1, mid - 2, r.w - 2, 1); R(c, '#2a1a10', r.x, mid - 3, 2, 2); }
}
export function drawButton(c: any, r: any, st: any) {
  R(c, '#08080c', r.x - 1, r.y - 1, r.w + 2, r.h + 2); R(c, '#cf8a3a', r.x, r.y, r.w, r.h); R(c, '#d8dee4', r.x + 1, r.y + 2, r.w - 2, 5); R(c, '#fff', r.x + 1, r.y + 2, r.w - 2, 1); R(c, '#9aa2aa', r.x + 1, r.y + r.h - 7, r.w - 2, 4);
  if (st.bad) { R(c, '#2a1a10', r.x, r.y + 2, r.w, 3); R(c, '#4a2a14', r.x + 1, r.y + 8, r.w - 2, 2); }
}
export function drawConn(c: any, r: any, on: boolean, hasPart: boolean) {
  R(c, '#05060a', r.x - 1, r.y - 1, r.w + 2, r.h + 2); R(c, '#2c3038', r.x, r.y, r.w, r.h); R(c, '#4a505a', r.x, r.y, r.w, 1);
  for (let i = 1; i < r.w - 1; i += 2) R(c, '#c9b063', r.x + i, r.y + 5, 1, 1);
  if (hasPart) { if (on) { R(c, '#d98a3a', r.x + 1, r.y - 4, r.w - 2, 8); R(c, '#f0b868', r.x + 1, r.y - 4, r.w - 2, 1); R(c, '#1a1c22', r.x, r.y + 3, r.w, 2); } else { R(c, '#d98a3a', r.x + 1, r.y - 12, r.w - 2, 7); R(c, '#f0b868', r.x + 1, r.y - 12, r.w - 2, 1); R(c, '#c9b063', r.x + 1, r.y - 6, r.w - 2, 1); R(c, '#6a737d', r.x - 1, r.y + 1, r.w + 2, 1); } }
}
export function drawNotchFront(c: any, m: any) {
  const w = m.w, sw = w - 12;
  if (m.notch === 'drop') { R(c, '#05060a', w / 2 - 8, 8, 16, 3); trap(c, w / 2, 8, 20, 12, 6, '#05060a'); }
  else if (m.notch === 'punch') ell(c, w / 2, 14, 3, 3, '#05060a');
  else if (m.notch === 'notch') { rr(c, w / 2 - 22, 7, 44, 9, 4, '#05060a'); R(c, '#2a2f3a', w / 2 - 5, 10, 10, 1); P(c, '#1a2a4a', w / 2 + 12, 11); }
  else { R(c, '#05060a', 8, 7, w - 16, 8); R(c, '#1a1e26', w / 2 - 12, 10, 24, 2); P(c, '#1a2a4a', w / 2 + 18, 11); }
}
export function drawDisplay(c: any, m: any, st: any, o: any = {}) {
  const w = m.w, h = m.h; if (o.layer !== 'over') { rr(c, -1, -1, w + 2, h + 2, m.r + 1, '#06060a'); rr(c, 0, 0, w, h, m.r, shade(m.body, -0.3)); rr(c, 2, 2, w - 4, h - 4, m.r - 1, '#0b0c10'); rr(c, 5, 5, w - 10, h - 10, Math.max(3, m.r - 4), '#05060a'); }
  R(c, 'rgba(255,255,255,.1)', 8, 7, w - 16, 1);
  if (!o.on) { for (let i = 0; i < 4; i++) line(c, 20 + i * 18, h - 8, w - 6, 20 + i * 14 + 40, 'rgba(255,255,255,.04)', 2); R(c, 'rgba(255,255,255,.05)', w * 0.2, 12, 10, h - 30); const g = rng(2); for (let i = 0; i < 12; i++) R(c, 'rgba(255,255,255,.08)', 10 + g() * (w - 20), 20 + g() * (h - 40), 2 + g() * 6, 1); }
  drawNotchFront(c, m);
  if (st.bad === 'crack') {
    c.save(); c.beginPath(); c.rect(5, 5, w - 10, h - 10); c.clip();
    const g = rng(o.seed || 4), ix = w * (0.25 + g() * 0.5), iy = h * (0.25 + g() * 0.4);
    for (let i = 0; i < 14; i++) { const a = g() * 6.283, l = 30 + g() * 140; let px = ix, py = iy; const steps = 7; for (let s = 0; s < steps; s++) { const na = a + (g() - 0.5) * 0.7, nl = l / steps; const nx = px + Math.cos(na) * nl, ny = py + Math.sin(na) * nl; line(c, px, py, nx, ny, 'rgba(235,245,255,.85)'); if (g() < 0.35) line(c, nx, ny, nx + Math.cos(na + 1) * 10, ny + Math.sin(na + 1) * 10, 'rgba(235,245,255,.55)'); px = nx; py = ny; } }
    for (let i = 1; i < 5; i++) { for (let a = 0; a < 20; a++) { const t = a / 20 * 6.283 + g(); const rr0 = i * 9 + g() * 3; P(c, 'rgba(235,245,255,.7)', ix + Math.cos(t) * rr0, iy + Math.sin(t) * rr0); } }
    R(c, '#000', ix - 3, iy - 2, 6, 5); for (let i = 0; i < 20; i++) R(c, 'rgba(0,0,0,.8)', ix - 12 + g() * 24, iy - 12 + g() * 24, 1 + g() * 3, 1 + g() * 3);
    R(c, '#05060a', w - 14, 5, 9, 7); line(c, w - 14, 12, w - 5, 5, 'rgba(235,245,255,.8)'); line(c, 5, h - 12, 14, h - 5, 'rgba(235,245,255,.7)'); c.restore();
  }
  if (st.bad === 'lines' && !o.on) { const g = rng(8); for (let i = 0; i < 8; i++) { R(c, ['rgba(255,60,200,.5)', 'rgba(60,255,200,.45)', 'rgba(60,120,255,.5)'][i % 3], 12 + g() * (w - 24), 18, 2 + g() * 4, h - 36); } R(c, '#1a0a2a', w * 0.15, h * 0.55, w * 0.7, 12); for (let i = 0; i < 16; i++) R(c, '#000', 8 + g() * (w - 16), 16 + g() * (h - 32), 6 + g() * 20, 2); }
}
export function drawMidframe(c: any, ph: any) {
  const m = ph.m, w = m.w, h = m.h; rr(c, -1, -1, w + 2, h + 2, m.r + 1, '#08080c'); rr(c, 0, 0, w, h, m.r, shade(m.body, -0.25)); rr(c, 4, 4, w - 8, h - 8, m.r - 2, '#3d424c'); const g = rng(5);
  for (let i = 0; i < 200; i++) R(c, g() < 0.5 ? '#454b57' : '#343942', 6 + g() * (w - 12), 6 + g() * (h - 12), 1 + g() * 3, 1);
  rr(c, 12, 12, w - 24, h - 24, 4, '#2f343d'); R(c, '#4a505c', 12, 12, w - 24, 1); text(c, 'Дисплей снят', w / 2, h / 2 - 4, '#7a8290', { align: 'center', shadow: 0 });
  R(c, '#1a1c22', w * 0.7, 6, 14, 6); R(c, '#d98a3a', w * 0.7 + 2, 0, 10, 8);
  for (let i = 0; i < 6; i++) { circle(c, 8 + (i % 2) * (w - 16), 20 + i * (h - 40) / 5, 2, '#1a1c22'); }
}
// Универсальное рисование детали на (0,0) в её размерах — для лежащих на столе деталей
export function drawLoose(c: any, id: string, m: any, st: any, seed = 1) {
  const L = layoutOf(m); const r = L.comps[id];
  if (id === 'cover') { drawCover(c, m, st, seed); return; }
  if (id === 'display') { drawDisplay(c, m, st, { seed }); return; }
  const q = r ? { x: 0, y: 0, w: r.w, h: r.h } : { x: 0, y: 0, w: 20, h: 10 };
  const sp = (fn: any) => fn(q);
  if (id === 'shield') drawShield(c, q, m); if (id === 'battery') { c.save(); c.translate(0, 4); drawBattery(c, q, st, m); c.restore(); }
  if (id === 'camera') drawCamera(c, q, st, m); if (id === 'board') drawBoard(c, q, st, m, seed); if (id === 'port') drawPort(c, q, st, m); if (id === 'speaker') drawSpeaker(c, q, st);
  if (id === 'mic') drawMic(c, q, st); if (id === 'flex') drawFlex(c, q, st); if (id === 'button') drawButton(c, q, st);
}
export function looseSize(id: string, m: any) { const r = layoutOf(m).comps[id]; if (id === 'cover' || id === 'display') return { w: m.w, h: m.h, k: 0.34 }; if (id === 'battery') return { w: r.w, h: r.h + 8, k: 0.5 }; if (id === 'board') return { w: r.w, h: r.h, k: 0.6 }; return { w: r.w, h: r.h, k: r.w > 70 ? 0.8 : 1 }; }
const spr: any = {};
export function looseSprite(id: string, m: any, st: any) {
  const key = id + m.id + (st.bad ? 'b' : '') + (st.isNew ? 'n' : '') + (st.crust ? 'c' : '') + (st.resid ? 'r' : '') + (st.dirt ? 'd' : '') + (st.pads ? st.pads.map((p: any) => p.s).join('') : '');
  if (spr[key]) return spr[key];
  const sz = looseSize(id, m); const cv = mk(sz.w + 8, sz.h + 12); const c = cx(cv); c.translate(4, 6); drawLoose(c, id, m, st); // полноразмерный спрайт
  const k = sz.k; if (k >= 1) return (spr[key] = { cv, k: 1, ox: 4, oy: 6, w: sz.w, h: sz.h });
  const sm = mk(Math.round((sz.w + 8) * k), Math.round((sz.h + 12) * k)); const sc = sm.getContext('2d'); sc.imageSmoothingEnabled = false; sc.drawImage(cv, 0, 0, sm.width, sm.height);
  return (spr[key] = { cv: sm, k, ox: 4 * k, oy: 6 * k, w: sz.w * k, h: sz.h * k });
}
