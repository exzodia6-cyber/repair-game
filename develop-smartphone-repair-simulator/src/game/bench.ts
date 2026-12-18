// @ts-nocheck
// Рабочий стол: ремонт смартфона руками (drag&drop, инструменты, мини-игры)
import { trap, W, H, R, P, ell, rr, rro, line, circle, ring, dither, shade, mix, rng, text, wrap, panel, button, inside, mk, cx, noiseTex, money, fmtTime } from './gfx';
import { S, upg, TS, CLOSE, invCount, invAdd, toast, rand } from './state';
import { canTakePart, notePartUsed, refundPart, finishManual } from './orders';
import { A } from './audio';
import { PART_TYPES, PART_ORDER, FAULTS, MIC_PRICE } from './data';
import { COMPS, CONNS, TOOLNAMES, layoutOf, phoneRect, createPhone, canRemove, canInstall, accessible, connReady, assembleIssues, faultIssues, powerOK, chargeOK, compBad, drawFrame, drawCover, drawShield, drawBattery, drawCamera, drawBoard, drawPort, drawSpeaker, drawMic, drawFlex, drawButton, drawConn, drawDisplay, drawMidframe, looseSprite, looseSize } from './parts';
import { osDraw, osUpdate, osClick, pressPower, holdPower, initOS, shutdown } from './os';

const TICKET = { x: 8, y: 6, w: 150, h: 70 };
const TRAY = { x: 420, y: 8, w: 104, h: 56 };
const SPARE = { x: 532, y: 12, w: 34, h: 30 };
const PARK = { x: 118, y: 84, w: 100, h: 190 };
const CABLE = { x: 8, y: 292, w: 104, h: 44 };
const METER = { x: 420, y: 262, w: 98, h: 74 };
const IRON = { x: 528, y: 262, w: 104, h: 74 };
const TOOLS = [
  { id: 'ph', name: 'Крестовая отвёртка', x: 8, y: 84, w: 104, h: 14 }, { id: 'pt', name: 'Отвёртка-звёздочка', x: 8, y: 104, w: 104, h: 14 },
  { id: 'tweezers', name: 'Пинцет', x: 8, y: 124, w: 104, h: 18 }, { id: 'spudger', name: 'Медиатор', x: 8, y: 148, w: 80, h: 16 },
  { id: 'suction', name: 'Присоска', x: 8, y: 172, w: 100, h: 24 }, { id: 'brush', name: 'Щётка', x: 8, y: 204, w: 104, h: 16 },
  { id: 'napkin', name: 'Салфетка', x: 8, y: 228, w: 48, h: 36 }, { id: 'loupe', name: upg_name(), x: 62, y: 228, w: 54, h: 40 },
];
function upg_name() { return 'Лупа'; }
const BOXES = PART_ORDER.map((t, i) => ({ t, x: 420 + (i % 2) * 106, y: 80 + Math.floor(i / 2) * 36, w: 100, h: 32 }));
const BTNS = [['flip', 'Повернуть (Q)', 4, 112], ['power', 'Питание (P)', 120, 96], ['hint', 'Подсказка (H)', 220, 112], ['done', 'Готово', 336, 60], ['back', 'К клиенту', 400, 80]];

// ---------- инструменты (рисование) ----------
function seg(c: any, x: number, y: number, a: number, t0: number, t1: number, w: number, col: string, n = 0) {
  const dx = Math.cos(a), dy = Math.sin(a), steps = Math.max(1, Math.ceil(Math.abs(t1 - t0))); c.fillStyle = col;
  for (let i = 0; i <= steps; i++) { const t = t0 + (t1 - t0) * i / steps; c.fillRect(Math.round(x + dx * t - dy * n - w / 2), Math.round(y + dy * t + dx * n - w / 2), w, w); }
}
export function drawTool(c: any, id: string, x: number, y: number, a: number, o: any = {}) {
  const sh = o.shadow, K = (col: string) => sh ? 'rgba(10,6,2,.32)' : col; const Sg = (t0: number, t1: number, w: number, col: string, n = 0) => seg(c, x, y, a, t0, t1, w, K(col), n);
  if (id === 'ph' || id === 'pt') { const hc = id === 'ph' ? '#c8402a' : '#2f6fb0'; Sg(0, 3, 3, '#555'); Sg(3, 32, 2, '#b4bcc4'); Sg(32, 38, 4, '#3a3a40'); Sg(38, 90, 9, hc); Sg(40, 88, 2, shade(hc, 0.4), -3); Sg(40, 88, 2, shade(hc, -0.4), 3); for (let t = 44; t < 86; t += 8) Sg(t, t + 2, 9, shade(hc, -0.25)); Sg(90, 94, 8, shade(hc, -0.4)); if (!sh) { P(c, '#fff', x, y); } }
  if (id === 'tweezers') { for (const sd of [-1, 1]) for (let t = 0; t < 62; t++) { const n = sd * (0.5 + t * 0.07); c.fillStyle = K('#c8d0d8'); c.fillRect(Math.round(x + Math.cos(a) * t - Math.sin(a) * n), Math.round(y + Math.sin(a) * t + Math.cos(a) * n), 2, 2); if (t > 22) { c.fillStyle = K('#4a86c6'); c.fillRect(Math.round(x + Math.cos(a) * t - Math.sin(a) * (n + sd)), Math.round(y + Math.sin(a) * t + Math.cos(a) * (n + sd)), 2, 2); } } Sg(60, 64, 6, '#8a929a'); }
  if (id === 'spudger') { Sg(0, 7, 4, '#e8a24a'); Sg(7, 15, 7, '#e8a24a'); Sg(15, 24, 10, '#e8a24a'); Sg(2, 22, 2, '#ffd890', -2); Sg(24, 66, 6, '#26262c'); Sg(26, 64, 2, '#4a4a52', -2); Sg(66, 70, 7, '#e8a24a'); }
  if (id === 'suction') { ell(c, x, y, 9, 7, K('#15151a')); ell(c, x, y, 8, 6, K('#2e2e36')); ell(c, x - 2, y - 2, 4, 2, K('#5a5a66')); Sg(6, 34, 5, '#3a3a44'); Sg(34, 46, 9, '#c8402a'); Sg(36, 44, 5, '#7a2a1a'); }
  if (id === 'brush') { Sg(0, 10, 8, '#2a2420'); Sg(0, 3, 8, '#caa84a'); Sg(10, 18, 6, '#a0a8b0'); Sg(18, 72, 5, '#b88a4a'); Sg(18, 72, 2, '#dcae70', -1); Sg(72, 76, 5, '#8a5a2a'); }
  if (id === 'napkin') { rr(c, x - 9, y - 9, 18, 18, 2, K('#9ab0d8')); rr(c, x - 8, y - 8, 16, 16, 2, K('#f4f4fa')); if (!sh) { R(c, '#d4d8e8', x - 8, y, 16, 1); R(c, '#d4d8e8', x, y - 8, 1, 16); P(c, '#7a9ad8', x - 4, y - 4); } }
  if (id === 'loupe') { for (let r2 = 14; r2 <= 17; r2++) ring(c, x, y, r2, K(r2 > 15 ? '#2a2a30' : '#8a8a94')); Sg(17, 48, 5, '#2a2a30'); Sg(48, 52, 6, '#c8402a'); if (!sh) { R(c, 'rgba(255,255,255,.18)', x - 10, y - 10, 6, 3); } }
  if (id === 'iron') { Sg(0, 12, 2, o.hot ? '#ff9a4a' : '#d0d4d8'); Sg(12, 28, 5, '#8a9098'); Sg(28, 38, 6, '#e0b030'); Sg(38, 94, 8, '#222226'); Sg(40, 92, 2, '#4a4a52', -2); if (o.hot && !sh) { R(c, '#ffd09a', x - 1, y - 1, 2, 2); dither(c, 'rgba(255,150,60,.4)', x - 4, y - 4, 8, 8); } }
}
function cable(c: any, x0: number, y0: number, x1: number, y1: number, col: string, sag = 20) {
  const n = 40; c.fillStyle = col; for (let i = 0; i <= n; i++) { const t = i / n; c.fillRect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag), 2, 2); }
}

export class Bench {
  game: any; ph: any; cur: any; loose: any[] = []; tool: string | null = null; held: any = null; tip: any = null; tray: string[] = []; act: any = null; msg: any = null; hintT = 0; reading: any = null;
  mx = 0; my = 0; pmx = 0; pmy = 0; down = false; t = 0; flip = 0; flipDir = 0; pwrDown = -1; confirm: any = null; deskBg: any = null; bgKey = ''; fx: any[] = []; cableHeld = false; hover: any = null; autoHint = false; mishaps = 0; spin = 0;
  constructor(game: any) { this.game = game; }
  enter(cur: any) {
    this.cur = cur; if (!cur.ph) { cur.ph = createPhone(cur.visit); initOS(cur.ph); cur.loose = []; cur.tray = ['x']; cur.tray = []; } this.ph = cur.ph; this.loose = cur.loose; this.tray = cur.tray;
    this.tool = null; this.held = null; this.tip = null; this.act = null; this.msg = null; this.confirm = null; this.autoHint = S.day === 1 && S.tut; this.mishaps = cur.mishaps || 0; this.flip = 0; this.reading = null;
    this.say(this.autoHint ? 'Следуйте подсказкам сверху. Правая кнопка мыши — положить инструмент.' : 'Рабочий стол. H — подсказка.', 4);
    A.sfx('paper');
  }
  exit() { this.cur.mishaps = this.mishaps; this.release(true); }
  release(all = false) { if (this.tip) { this.tray.push(this.tip.type); this.tip = null; } this.tool = null; if (this.held) { this.dropLoose(this.held, this.mx, this.my, true); this.held = null; } this.act = null; }
  say(t: string, d = 2.6, col = '#ffe2a0') { this.msg = { t, d, col }; }
  bad(t: string) { this.say(t, 2.8, '#ff8a7a'); A.sfx('error'); this.mishaps += 0; }
  pr() { return phoneRect(this.ph.m); }
  spd() { return 1 - 0.3 * upg('tools'); }
  // ---------- обновление ----------
  update(dt: number) {
    this.t += dt; const g = this.game; this.mx = g.mx; this.my = g.my;
    if (this.msg) { this.msg.d -= dt; if (this.msg.d <= 0) this.msg = null; }
    if (this.flipDir) { this.flip += dt * 3.2; if (this.flip >= 1) { this.flip = 0; this.flipDir = 0; } else if (this.flip >= 0.5 && !this.flipDone) { this.ph.side = this.ph.side === 'front' ? 'back' : 'front'; this.flipDone = true; } }
    osUpdate(this.ph, dt);
    this.fx.forEach(f => { f.t += dt; f.x += (f.vx || 0) * dt; f.y += (f.vy || 0) * dt; }); this.fx = this.fx.filter(f => f.t < f.life);
    this.hintT = Math.max(0, this.hintT - dt);
    const dx = this.mx - this.pmx, dy = this.my - this.pmy, mv = Math.hypot(dx, dy);
    // длительные действия
    const a = this.act; const sp = this.spd();
    if (a && this.down) {
      const ph = this.ph, pr = this.pr(), lx = this.mx - pr.x, ly = this.my - pr.y;
      if (a.k === 'unscrew' || a.k === 'screw') {
        if (Math.hypot(lx - a.s.x, ly - a.s.y) > 12) { a.t = Math.max(0, a.t - dt * 2); if (a.t <= 0) this.act = null; } else {
          a.t += dt; this.spin += dt * 20; a.s.ang += dt * (a.k === 'unscrew' ? -14 : 14); if (((a.t * 12) | 0) !== a.lastTick) { a.lastTick = (a.t * 12) | 0; if (a.lastTick % 2 === 0) A.sfx('tick'); }
          const need = (a.k === 'unscrew' ? 0.9 : 0.7) * sp;
          if (a.t >= need) { if (a.k === 'unscrew') { a.s.in = false; this.tip = { type: a.s.type }; A.sfx('snap'); this.say('Винт на кончике отвёртки. Отнесите его в лоток и кликните по лотку.', 3); this.emit(pr.x + a.s.x, pr.y + a.s.y, 'spark'); } else { a.s.in = true; this.tip = null; A.sfx('screwin'); } this.act = null; }
        }
      }
      if (a.k === 'loosen') {
        if (this.hoverComp() !== 'battery') { this.act = null; } else { a.t += dt; a.c.adh = Math.max(0, a.c.adh - dt * 0.7 / sp); if (((a.t * 6) | 0) !== a.lt) { a.lt = (a.t * 6) | 0; A.sfx('wipe'); } if (a.c.adh <= 0.03) { a.c.adh = 0; this.say('Клей отошёл — аккумулятор можно вынуть рукой.', 3); A.sfx('snap'); this.act = null; } }
      }
      if (a.k === 'pull') { a.dist = Math.hypot(this.mx - a.x0, this.my - a.y0); if (a.dist > 34 * (1 - 0.15 * upg('tools'))) { this.removeComp(a.id, 'suction'); this.act = null; A.sfx('pop'); } }
      if (a.k === 'scrub' && mv > 0.5) {
        const tg = a.tg, ok = tg.rect && this.inRect(this.mx, this.my, tg.rect, 2);
        if (ok) { const amt = mv * 0.0042 * (1 + 0.3 * upg('lamp')); const st = tg.st; A.sfx(this.tool === 'napkin' ? 'wipe' : 'scrub');
          if (this.tool === 'brush') { if ((st.crust || 0) > 0) st.crust = Math.max(0, st.crust - amt); else if ((st.dirt || 0) > 0) st.dirt = Math.max(0, st.dirt - amt * 1.2); }
          else { if ((st.crust || 0) > 0.03) { } else { if ((st.resid || 0) > 0) st.resid = Math.max(0, st.resid - amt * 1.2); if ((st.dirt || 0) > 0) st.dirt = Math.max(0, st.dirt - amt * 0.7); } }
          if (Math.random() < 0.3) this.emit(this.mx, this.my, 'dust'); if ((st.crust || 0) < 0.02 && (st.resid || 0) < 0.02 && (st.dirt || 0) < 0.03 && !tg.done) { tg.done = true; st.crust = st.resid = st.dirt = 0; this.say('Чисто!', 2, '#9aff9a'); A.sfx('good'); } }
      }
      if (a.k === 'solder') {
        const pad = a.pad; const pr2 = this.pr(); const px = pr2.x + pad.x, py = pr2.y + pad.y;
        if (Math.hypot(this.mx - px, this.my - py) > 9) { a.pad.heat = Math.max(0, a.pad.heat - dt); this.act = null; }
        else { A.sfx('solder'); if (Math.random() < 0.6) this.emit(px, py, 'smoke'); if (!a.done) { pad.heat += dt / (0.9 * sp); if (pad.heat >= 1) { a.done = true; pad.heat = 0; if (pad.s === 1) pad.s = 0; else if (pad.s === 0) pad.s = 1; else if (pad.s === 2) pad.s = 0; A.sfx('snap'); this.say(pad.s === 1 ? 'Припой расплавлен.' : 'Контакт пропаян.', 1.8, '#9aff9a'); } } else { a.over = (a.over || 0) + dt; if (a.over > 1.8 / (1 + 0.5 * upg('desk'))) { pad.s = 3; a.pcomp.bad = 1; this.bad('Площадка перегрета и сгорела! Деталь повреждена.'); this.mishaps++; this.act = null; } } }
      }
    }
    if (a && !this.down) this.act = null;
    if (this.pwrDown >= 0) { this.pwrDown += dt; if (this.pwrDown > 1.2) { this.pwrDown = -1; holdPower(this.ph); } }
    this.pmx = this.mx; this.pmy = this.my;
  }
  emit(x: number, y: number, kind: string) { const n = kind === 'spark' ? 6 : 1; for (let i = 0; i < n; i++) this.fx.push({ x, y, kind, t: 0, life: kind === 'smoke' ? 0.9 : 0.5, vx: rand(-20, 20), vy: kind === 'smoke' ? -24 : rand(-30, 10) }); }
  inRect(x: number, y: number, r: any, p = 0) { return x >= r.x - p && y >= r.y - p && x < r.x + r.w + p && y < r.y + r.h + p; }
  hoverComp() { const h = this.hitPhone(this.mx, this.my, true); return h && h.k === 'comp' ? h.id : null; }
  // ---------- попадание ----------
  toLocal(x: number, y: number) { const p = this.pr(); return [x - p.x, y - p.y]; }
  hitPhone(x: number, y: number, comps = false) {
    const ph = this.ph, pr = this.pr(); if (!this.inRect(x, y, pr, 6)) return null; const lx = x - pr.x, ly = y - pr.y, L = layoutOf(ph.m);
    if (ph.side === 'back') {
      for (const s of ph.screws) if (ph.c[s.part].in && Math.hypot(lx - s.x, ly - s.y) < 6) return { k: 'screw', s };
      if (!ph.c.cover.in) {
        for (const grp of ['mic', 'port']) { const pads = grp === 'port' ? (ph.c.port.in ? ph.c.port.pads : null) : ph.c.mic.pads; if (pads && !(grp === 'port' && ph.c.board.in === false && false)) L.pads[grp].forEach((p: any, i: number) => { }); }
        for (const grp of ['mic', 'port']) { const pads = grp === 'port' ? (ph.c.port.in ? ph.c.port.pads : null) : ph.c.mic.pads; if (!pads) continue; for (let i = 0; i < pads.length; i++) { const p = L.pads[grp][i]; if (Math.hypot(lx - p.x, ly - p.y) < 6) return { k: 'pad', pad: pads[i], p, comp: ph.c[grp], grp }; } }
        if (ph.c.board.in) for (const id of Object.keys(CONNS)) { if (connReady(ph, id)) { const r = L.conns[id]; if (this.inRect(lx, ly, { x: r.x, y: r.y - 8, w: r.w, h: r.h + 8 }, 2)) return { k: 'conn', id }; } }
      }
      const order = ['cover', 'shield', 'camera', 'battery', 'speaker', 'mic', 'port', 'flex', 'board', 'button'];
      for (const id of order) { if (!ph.c[id].in) continue; const r = id === 'cover' ? { x: 0, y: 0, w: ph.m.w, h: ph.m.h } : L.comps[id]; if (this.inRect(lx, ly, r, id === 'mic' ? 3 : 0)) return { k: 'comp', id, r }; }
      return { k: 'frame' };
    } else { if (ph.c.display.in) return { k: 'comp', id: 'display', r: { x: 0, y: 0, w: ph.m.w, h: ph.m.h } }; return { k: 'frame' }; }
  }
  looseAt(x: number, y: number) { for (let i = this.loose.length - 1; i >= 0; i--) { const o = this.loose[i], sp = looseSprite(o.id, this.ph.m, o.st); if (Math.abs(x - o.x) < sp.w / 2 + 3 && Math.abs(y - o.y) < sp.h / 2 + 3) return o; } return null; }
  // ---------- действия ----------
  removeComp(id: string, how: string) {
    const ph = this.ph, st = ph.c[id]; const o = { id, st: JSON.parse(JSON.stringify(st)), x: this.mx, y: this.my, uid: Math.random() }; o.st.in = false; if (id === 'mic') o.st.pads = JSON.parse(JSON.stringify(st.pads));
    st.in = false; if (id === 'cover') { } if (id === 'display') { ph.conn.dispConn = false; if (ph.power !== 'off') shutdown(ph); } if (id === 'battery') { } if (id === 'board') { Object.keys(CONNS).forEach(k => ph.conn[k] = false); }
    if (id === 'port') { /* pads travel with port */ } if (id === 'mic') { st.bad = false; }
    st.bad = id === 'mic' ? false : false; this.held = o; this.heldHow = how; if (id === 'board') { o.st.crust = st.crust; o.st.resid = st.resid; }
    // в телефоне теперь пустое место: сбрасываем состояние неисправности места
    if (id === 'port') { st.pads = null; } if (id === 'board') { st.crust = 0; st.resid = 0; } if (id === 'port' || id === 'speaker') { st.dirt = 0; }
    A.sfx('pick'); this.emit(this.mx, this.my, 'spark'); this.say(COMPS[id].name + ' извлечена(о). Положите на стол или установите новую.', 3);
  }
  dropLoose(o: any, x: number, y: number, force = false) {
    const ph = this.ph, pr = this.pr(), L = layoutOf(ph.m), id = o.id, d = COMPS[id];
    // возврат новой детали в коробку
    if (o.st.isNew) { const bx = BOXES.find(b => b.t === id && this.inRect(x, y, b)); if (bx) { invAdd(this.invKeyOf(id), 1); refundPart(this.cur, this.invKeyOf(id)); A.sfx('put'); this.say('Деталь возвращена в коробку.'); return; } }
    if (this.inRect(x, y, pr, 4) && !ph.c[id].in) {
      const err = canInstall(ph, id); const lx = x - pr.x, ly = y - pr.y; const slot = id === 'cover' || id === 'display' ? { x: 0, y: 0, w: ph.m.w, h: ph.m.h } : L.comps[id];
      if (!err && this.inRect(lx, ly, slot, 16)) {
        if (id === 'mic' && ph.c.mic.pads.some((p: any) => p.s !== 1)) { this.bad('Сначала расплавьте припой на площадках (паяльник).'); }
        else {
          const keepPads = id === 'mic' ? ph.c.mic.pads : null; const ns = JSON.parse(JSON.stringify(o.st)); ns.in = true; ns.adh = id === 'battery' ? 0 : 0;
          if (id === 'mic') { ns.pads = keepPads; ns.pads.forEach((p: any) => { if (p.s === 3) p.s = 1; }); }
          if (id === 'port') { if (!ns.pads) ns.pads = [0, 1, 2, 3].map(() => ({ s: 0, heat: 0 })); }
          ph.c[id] = ns; if (id === 'display') ph.conn.dispConn = false; if (id === 'board') { } if (!ns.isNew && id === 'display') { }
          A.sfx('snap'); this.say(COMPS[id].name + ' установлена(о).', 2, '#9aff9a'); this.emit(x, y, 'spark'); return;
        }
      } else if (err) { this.bad(err); } else if (!force) this.say('Не на своём месте: ' + COMPS[id].name.toLowerCase() + ' ставится на метку.', 2.5);
      // выкинуть на парковку
      x = PARK.x + 20 + Math.random() * (PARK.w - 40); y = PARK.y + 20 + Math.random() * (PARK.h - 40);
    }
    const sp = looseSprite(id, ph.m, o.st); o.x = Math.max(sp.w / 2 + 2, Math.min(W - sp.w / 2 - 2, x)); o.y = Math.max(sp.h / 2 + 2, Math.min(H - 20 - sp.h / 2, y));
    if (this.inRect(o.x, o.y, pr, 4)) { o.x = PARK.x + PARK.w / 2; o.y = PARK.y + PARK.h / 2; }
    this.loose.push(o); A.sfx('put');
  }
  invKeyOf(id: string) { return id === 'mic' ? 'mic' : this.ph.m.id + ':' + id; }
  newPart(type: string) {
    const ph = this.ph; const key = this.invKeyOf(type); if (!canTakePart(this.cur, key)) { this.bad('Нет свободной детали (на складе нет или она зарезервирована под другой заказ).'); return; }
    invAdd(key, -1); notePartUsed(this.cur, key); const st: any = { in: false, bad: false, isNew: true, adh: 0 }; if (type === 'port') st.pads = [0, 1, 2, 3].map(() => ({ s: 0, heat: 0 })); if (type === 'mic') st.pads = [{ s: 1, heat: 0 }, { s: 1, heat: 0 }];
    this.held = { id: type, st, x: this.mx, y: this.my, uid: Math.random() }; this.heldHow = 'hand'; A.sfx('pick'); this.say('Новая деталь: ' + PART_TYPES[type][0] + '. Перенесите её на место.', 2.5);
  }
  // ---------- мышь ----------
  onDown(x: number, y: number, btn: number) {
    this.down = true; this.mx = x; this.my = y; const ph = this.ph;
    if (this.confirm) { if (inside(x, y, 200, 190, 110, 20)) { this.confirm = null; this.finish(true); } else if (inside(x, y, 330, 190, 110, 20)) this.confirm = null; return; }
    if (btn === 2) { if (this.held) { this.dropLoose(this.held, x, y); this.held = null; } else this.putBack(); return; }
    // панель кнопок
    if (y >= 342) { for (const [id, , bx, bw] of BTNS) if (x >= bx && x < bx + bw) { this.btn(id); return; } return; }
    if (this.held) return;
    // выбор инструмента
    for (const tl of TOOLS) { if (this.inRect(x, y, tl) && this.toolFree(tl.id)) { this.pick(tl.id); return; } }
    if (this.inRect(x, y, METER) && this.tool !== 'meter') { this.pick('meter'); return; }
    if (this.inRect(x, y, IRON) && this.tool !== 'iron') { this.pick('iron'); return; }
    const tl = this.tool;
    // лоток, коробка винтов
    if (this.inRect(x, y, TRAY)) { if (this.tip) { this.tray.push(this.tip.type); this.tip = null; A.sfx('drop'); this.say('Винт в лотке.', 1.5, '#9aff9a'); } else if (tl === 'ph' || tl === 'pt') { const i = this.tray.lastIndexOf(tl); if (i >= 0) { this.tray.splice(i, 1); this.tip = { type: tl }; A.sfx('pick'); this.say('Винт на магнитном наконечнике.', 1.5); } else this.bad('В лотке нет винтов под эту отвёртку.'); } return; }
    if (this.inRect(x, y, SPARE) && (tl === 'ph' || tl === 'pt') && !this.tip) { this.tip = { type: tl }; A.sfx('pick'); this.say('Запасной винт взят.', 1.5); return; }
    // коробки с деталями
    if (!tl) for (const b of BOXES) if (this.inRect(x, y, b)) { this.newPart(b.t); return; }
    // лежащие детали
    if (!this.inRect(x, y, this.pr())) {
      const cands = this.loose.filter((o: any) => { const sp = looseSprite(o.id, this.ph.m, o.st); return Math.abs(x - o.x) < sp.w / 2 + 3 && Math.abs(y - o.y) < sp.h / 2 + 3; });
      if (cands.length) {
        const top = cands[cands.length - 1];
        if (tl === 'meter') { this.measure(top.id, top.st); return; }
        if (tl === 'brush' || tl === 'napkin') { this.startScrub({ st: top.st, rect: this.looseRect(top) }); return; }
        const okf = (o: any) => { const d = COMPS[o.id].tool; return tl === 'tweezers' ? d === 'tweezers' : tl === 'suction' ? d === 'suction' : tl === null ? d !== 'tweezers' : false; };
        const hit = [...cands].reverse().find(okf);
        if (hit) { this.loose.splice(this.loose.indexOf(hit), 1); this.held = hit; this.heldHow = tl || 'hand'; A.sfx('pick'); return; }
        if (tl === null || tl === 'tweezers' || tl === 'suction') { this.bad('Эту деталь так не взять: ' + TOOLNAMES[COMPS[top.id].tool] + '.'); return; }
      }
    }
    // USB кабель
    if (!tl && this.inRect(x, y, CABLE) && !ph.plug) { this.cableHeld = true; A.sfx('pick'); return; }
    // телефон
    const pr = this.pr(); const lx = x - pr.x, ly = y - pr.y;
    // кнопка питания на корпусе
    const bx = ph.side === 'front' ? pr.x + pr.w : pr.x - 4, by = pr.y + 56;
    if (inside(x, y, bx - 2, by, 8, 26) && !tl) { this.pwrDown = 0; this.pwrStart = this.t; A.sfx('click'); return; }
    if (ph.plug && !tl && ly > pr.h - 12 && ly < pr.h + 8 && lx > 30 && lx < pr.w - 30) { ph.plug = false; A.sfx('put'); this.say('Кабель отключён.'); return; }
    const h = this.hitPhone(x, y);
    if (!h) return;
    // экран ОС
    if (ph.side === 'front' && ph.c.display.in && !tl && inside(lx, ly, 6, 6, pr.w - 12, pr.h - 12)) { osClick(ph, lx - 6, ly - 6, pr.w - 12, pr.h - 12); return; }
    if (tl === 'meter') { if (h.k === 'comp') this.measure(h.id, ph.c[h.id]); else if (h.k === 'conn') this.measure(CONNS[h.id].owner, ph.c[CONNS[h.id].owner], h.id); return; }
    if (tl === 'loupe') return;
    if (h.k === 'screw' && (tl === 'ph' || tl === 'pt')) { const s = h.s; if (!ph.c[s.part].in) return; if (s.in) { if (this.tip) { this.bad('Сначала уберите винт с отвёртки в лоток.'); return; } if (s.type !== tl) { this.bad('Не подходит: здесь винт ' + (s.type === 'ph' ? 'под крестовую отвёртку.' : 'под звёздочку.')); return; } if (!accessible(ph, s.part) && s.part !== 'cover') { this.bad('Мешает другая деталь.'); return; } this.act = { k: 'unscrew', s, t: 0 }; A.sfx('screw'); } else { if (!this.tip) return; if (this.tip.type !== s.type) { this.bad('Винт не того типа.'); return; } this.act = { k: 'screw', s, t: 0 }; A.sfx('screw'); } return; }
    if (h.k === 'screw') { if (!tl) this.say('Нужна отвёртка.', 1.8); return; }
    if (h.k === 'conn') {
      const on = ph.conn[h.id];
      if (!on) { if (!ph.c[CONNS[h.id].owner].in && h.id !== 'dispConn') { this.say('Нет детали для подключения.'); return; } if (h.id === 'dispConn' && !ph.c.display.in) { this.say('Дисплей не установлен.'); return; } ph.conn[h.id] = true; A.sfx('snap'); this.say(CONNS[h.id].name + ': подключён.', 1.8, '#9aff9a'); return; }
      if (tl === 'spudger') { ph.conn[h.id] = false; A.sfx('pop'); this.say(CONNS[h.id].name + ': отсоединён.', 1.8, '#9aff9a'); if (ph.power !== 'off' && (h.id === 'battConn' || h.id === 'dispConn')) shutdown(ph); } else this.say('Подденьте разъём медиатором.', 2); return;
    }
    if (h.k === 'pad' && tl === 'iron') {
      if (ph.conn.battConn && ph.c.battery.in) { this.bad('КОРОТКОЕ ЗАМЫКАНИЕ! Сначала отключите батарею.'); this.emit(x, y, 'spark'); return; }
      this.act = { k: 'solder', pad: h.pad, pcomp: h.comp, done: false, over: 0 }; A.sfx('solder'); return;
    }
    if ((tl === 'brush' || tl === 'napkin') && h.k === 'comp') {
      const id = h.id; if (id === 'board' || id === 'port' || id === 'speaker') {
        if (ph.conn.battConn && ph.c.battery.in && id === 'board') { this.bad('Отключите батарею перед чисткой платы!'); return; }
        const L = layoutOf(ph.m); const rect = { x: pr.x + L.comps[id].x, y: pr.y + L.comps[id].y, w: L.comps[id].w, h: L.comps[id].h }; this.startScrub({ st: ph.c[id], rect }); return; }
      this.say('Здесь чистить нечего.', 1.6); return; }
    if (h.k === 'comp') {
      const id = h.id, d = COMPS[id];
      if (tl === 'spudger' && id === 'battery') { if (ph.conn.battConn) { this.bad('Сначала отсоедините батарею от платы.'); return; } for (const k of d.cov) if (ph.c[k].in) { this.bad('Мешает: ' + COMPS[k].name.toLowerCase()); return; } if (ph.c.battery.adh <= 0.03) { this.say('Клей уже отошёл.'); return; } this.act = { k: 'loosen', c: ph.c.battery, t: 0, lt: 0 }; return; }
      const want = d.tool;
      if (want === 'suction') { if (tl !== 'suction') { this.bad(id === 'cover' ? 'Крышка приклеена: нужна присоска.' : 'Дисплей приклеен: нужна присоска.'); return; } const err = canRemove(ph, id); if (err) { this.bad(err); return; } this.act = { k: 'pull', id, x0: x, y0: y, dist: 0 }; A.sfx('pick'); return; }
      if (want === 'tweezers') { if (tl !== 'tweezers') { this.bad('Мелкая деталь: нужен пинцет.'); return; } const err = canRemove(ph, id); if (err) { this.bad(err); return; } this.removeComp(id, 'tweezers'); return; }
      if (want === 'hand') { if (tl) { this.bad('Эту деталь берут рукой. Положите инструмент (ПКМ).'); return; } const err = canRemove(ph, id); if (err) { this.bad(err); return; } this.removeComp(id, 'hand'); return; }
    }
  }
  startScrub(tg: any) { this.act = { k: 'scrub', tg }; A.sfx(this.tool === 'napkin' ? 'wipe' : 'scrub'); }
  looseRect(o: any) { const sp = looseSprite(o.id, this.ph.m, o.st); return { x: o.x - sp.w / 2, y: o.y - sp.h / 2, w: sp.w, h: sp.h }; }
  toolFree(id: string) { return this.tool !== id; }
  pick(id: string) { if (this.tool) this.putBack(); this.tool = id; if (id === 'loupe') { } A.sfx('pick'); if (id === 'iron') this.say('Паяльник нагрет. Держите на площадке ~1 сек.', 2.5); if (id === 'meter') this.say('Мультиметр: прикоснитесь щупом к детали.', 2.5); }
  putBack() { if (this.tip) { this.tray.push(this.tip.type); this.tip = null; } if (this.tool) { this.tool = null; A.sfx('put'); } this.act = null; }
  measure(id: string, st: any, conn?: string) {
    const ph = this.ph; this.cur.visit.diagnosed = true; A.sfx('meter'); const c = ph.c; let v = '—', ok = true;
    const bad = compBad(st, id);
    if (id === 'battery') { v = st.bad ? '0.4V' : '3.9V'; ok = !st.bad; } else if (id === 'port') { v = st.bad === 'bent' ? '0.0V' : (st.dirt > 0.1 ? '2.1V' : (st.pads && st.pads.some((p: any) => p.s === 2) ? '4.2V~' : '5.0V')); ok = !bad; }
    else if (id === 'board') { v = (st.crust || 0) > 0.05 ? '1.2V' : '3.3V'; ok = !bad; } else if (id === 'speaker') { v = st.bad ? 'OL' : '8.0 Ом'; ok = !st.bad; } else if (id === 'mic') { v = st.bad ? '0.0V' : '2.1V'; ok = !st.bad; }
    else if (id === 'camera') { v = st.bad ? '0.0V' : '2.8V'; ok = !st.bad; } else if (id === 'flex') { v = st.bad ? 'OL' : '0.4 Ом'; ok = !st.bad; } else if (id === 'button') { v = st.bad ? 'OL' : '0.2 Ом'; ok = !st.bad; }
    else if (id === 'display') { v = '1.8V'; ok = true; } else { v = '3.3V'; }
    this.reading = { v, ok, name: (conn ? CONNS[conn].name : COMPS[id].name), t: 4 }; this.say(this.reading.name + ': ' + v + (ok ? '' : '  — отклонение!'), 3, ok ? '#9aff9a' : '#ff8a7a');
  }
  onUp(x: number, y: number, btn: number) {
    this.down = false; const ph = this.ph;
    if (this.pwrDown >= 0) { const was = this.t - this.pwrStart; this.pwrDown = -1; if (was < 1.2) { const r = pressPower(ph); if (r !== 'ok') { this.say(r === 'button' ? 'Кнопка не реагирует.' : r === 'nobatt' ? 'Нет питания: батарея/плата не подключены.' : 'Нет дисплея: экран не подключён.', 2.5, '#ff8a7a'); } } }
    if (this.cableHeld) { this.cableHeld = false; const pr = this.pr(); if (this.inRect(x, y, { x: pr.x + 10, y: pr.y + pr.h - 30, w: pr.w - 20, h: 50 })) { ph.plug = true; A.sfx('snap'); this.say('Кабель подключён к разъёму.', 2, '#9aff9a'); } else A.sfx('put'); return; }
    if (this.held) { const o = this.held; this.held = null; this.dropLoose(o, x, y); }
    this.act = null;
  }
  onMove(x: number, y: number) { this.mx = x; this.my = y; }
  onKey(k: string) {
    if (this.confirm) return;
    if (k === 'q' || k === 'й') this.btn('flip'); if (k === 'p' || k === 'з') this.btn('power'); if (k === 'h' || k === 'р') this.btn('hint'); if (k === 'enter') this.btn('done');
  }
  btn(id: string) {
    const ph = this.ph; A.sfx('click');
    if (id === 'flip') { if (this.flipDir) return; this.flipDir = 1; this.flip = 0.001; this.flipDone = false; A.sfx('paper'); if (this.autoHint === false) { } }
    if (id === 'power') { const r = pressPower(ph); if (r !== 'ok') this.say(r === 'button' ? 'Кнопка не реагирует.' : r === 'nobatt' ? 'Нет питания: батарея/плата не подключены.' : 'Дисплей не подключён.', 2.5, '#ff8a7a'); else this.cur.visit.diagnosed = true; }
    if (id === 'hint') { this.hintT = 9; }
    if (id === 'back') { this.game.go('shop', { from: 'bench', job: this.cur }); }
    if (id === 'done') this.finish(false);
  }
  finish(force: boolean) {
    const ph = this.ph; const a = assembleIssues(ph); if (a.length) { this.bad(a[0] + '.'); return; }
    const f = faultIssues(ph); if (f.length && !force) { this.confirm = { f }; return; }
    this.release(); this.cur.mishaps = this.mishaps; finishManual(this.cur, { fixed: f.length === 0, issues: f, wiped: !!ph.wiped, mishaps: this.mishaps }); this.game.go('shop', { from: 'bench', done: true, job: this.cur });
  }
  // ---------- подсказка ----------
  removalHint(id: string): string {
    const ph = this.ph, d = COMPS[id]; if (d.side !== ph.side) return d.side === 'back' ? 'Переверните телефон на заднюю сторону (Q).' : 'Переверните телефон на лицевую сторону (Q).';
    for (const k of d.cov) if (ph.c[k].in) return this.removalHint(k);
    const sc = ph.screws.find((s: any) => s.part === id && s.in); if (sc) return 'Выкрутите винты (' + (sc.type === 'ph' ? 'крестовая' : 'звёздочка') + ') и перенесите в лоток.';
    if (d.allConns) { const k = Object.keys(CONNS).find(k => ph.conn[k]); if (k) return 'Отсоедините медиатором: ' + CONNS[k].name.toLowerCase() + '.'; }
    if (d.conn && ph.conn[d.conn]) return 'Отсоедините шлейф медиатором (' + CONNS[d.conn].name.toLowerCase() + ').';
    if (d.adh && ph.c[id].adh > 0.03) return 'Подденьте аккумулятор медиатором (зажмите кнопку мыши).';
    if (d.pads && ph.c[id].pads.some((p: any) => p.s !== 1)) return 'Паяльником прогрейте контакты микрофона (отключите батарею!).';
    return 'Извлеките: ' + d.name.toLowerCase() + ' (' + { suction: 'присоской: зажмите и потяните', tweezers: 'пинцетом', hand: 'рукой' }[d.tool] + ').';
  }
  planNext(): string {
    const ph = this.ph, v = this.cur.visit; if (!v.diagnosed && !ph.os.tested && ph.power === 'off') return 'Осмотрите телефон: включите (P) или проверьте деталь мультиметром.';
    for (const f of v.faults) {
      const rep = (id: string) => { const st = ph.c[id]; if (st.in && !compBad(st, id)) return null; if (st.in) return this.removalHint(id); const held = this.held && this.held.id === id; if (held) return 'Установите деталь на метку в телефоне.'; const lo = this.loose.find((o: any) => o.id === id && o.st.isNew); if (lo) return 'Возьмите новую деталь со стола и установите.'; if (!ph.c[id].in) { const e = canInstall(ph, id); if (e && e.includes('Перевер')) return e; if (e) return this.removalHint(id); if (invCount && (S.inv[this.invKeyOf(id)] > 0)) return 'Возьмите новую деталь из коробки справа (рукой).'; return 'Нет детали на складе — закажите в магазине на компьютере.'; } return null; };
      let r: any = null;
      if (f === 'crack' || f === 'screen') r = rep('display'); else if (f === 'camera') r = rep('camera'); else if (f === 'battery') r = rep('battery'); else if (f === 'port_bent') r = rep('port'); else if (f === 'speaker') r = rep('speaker'); else if (f === 'mic') r = rep('mic'); else if (f === 'flex') r = rep('flex'); else if (f === 'button') r = rep('button');
      else if (f === 'port_cold') { if (ph.c.port.pads && ph.c.port.pads.some((p: any) => p.s !== 0)) r = ph.c.cover.in ? this.removalHint('port') : (ph.conn.battConn ? 'Отключите батарею медиатором, затем прогрейте контакты разъёма паяльником.' : 'Паяльником прогрейте контакты разъёма (каждый ~1 сек).'); }
      else if (f === 'water') { if ((ph.c.board.crust || 0) > 0.02 || (ph.c.board.resid || 0) > 0.02) r = ph.c.cover.in || ph.c.shield.in ? this.removalHint('board').replace('Извлеките', 'Доберитесь до платы:') : (ph.conn.battConn ? 'Отключите батарею. Затем пройдитесь щёткой, потом салфеткой по плате.' : ((ph.c.board.crust || 0) > 0.02 ? 'Счистите коррозию щёткой.' : 'Протрите плату салфеткой.')); }
      else if (f === 'dirt') { if ((ph.c.port.dirt || 0) > 0.03) r = ph.c.cover.in ? this.removalHint('port') : 'Прочистите разъём щёткой (двигайте мышью по нему).'; }
      else if (f === 'soft') { if (ph.soft) r = powerOK(ph) !== 'ok' ? 'Для включения нужна батарея, плата и дисплей.' : (ph.power === 'off' ? 'Включите телефон (P), затем удерживайте кнопку питания на боку.' : ph.power === 'recovery' ? 'В меню выберите «Прошить ОС».' : 'Удерживайте кнопку питания на боку корпуса (1,5 сек).'); }
      if (r) return r;
    }
    const as = assembleIssues(ph); if (as.length) {
      const u = as[0];
      if (u.includes('винт')) return 'Вкрутите все винты из лотка на свои места (нужна отвёртка).'; if (u.includes('шлейф') || u.includes('Не подключён')) return 'Подключите шлейфы: ' + u.split(': ')[1] + '.'; return u + '.'; }
    if (!ph.os.tested && v.faults.some((f: string) => f !== 'dirt')) return 'Проверьте работу: включите (P) и запустите «Тест устройства» в Настройках.';
    return 'Всё готово! Нажмите «Готово», чтобы вернуть телефон клиенту.';
  }
  // ---------- отрисовка ----------
  bg() {
    const key = JSON.stringify([S.upg]); if (this.deskBg && this.bgKey === key) return this.deskBg; this.bgKey = key;
    const k = mk(W, H), c = cx(k); const nd = upg('desk');
    c.drawImage(noiseTex(W, H, nd ? '#4a3a30' : '#6e4a2a', 3, 0.07, 6), 0, 0); const r = rng(9);
    for (let x = 0; x < W; x += 80) { R(c, 'rgba(0,0,0,.35)', x, 0, 1, H); R(c, 'rgba(255,220,170,.08)', x + 1, 0, 1, H); for (let i = 0; i < 9; i++) R(c, 'rgba(0,0,0,.14)', x + 3 + r() * 70, r() * H, 1, 8 + r() * 40); }
    for (let i = 0; i < 40; i++) R(c, 'rgba(255,230,190,.14)', r() * W, r() * H, 4 + r() * 14, 1);
    // коврик
    const mat = '#2e5a46'; rr(c, 196, 6, 248, 348, 8, 'rgba(0,0,0,.4)'); rr(c, 192, 2, 248, 348, 8, '#1a3326'); rr(c, 194, 4, 244, 344, 7, mat);
    for (let i = 0; i < 1500; i++) P(c, r() < 0.5 ? '#35664f' : '#27503c', 196 + r() * 240, 6 + r() * 340);
    for (let x = 198; x < 436; x += 12) R(c, 'rgba(150,230,190,.13)', x, 8, 1, 340); for (let y = 10; y < 346; y += 12) R(c, 'rgba(150,230,190,.13)', 196, y, 240, 1);
    for (let x = 198; x < 436; x += 24) { R(c, 'rgba(210,255,230,.3)', x, 6, 1, 4); R(c, 'rgba(210,255,230,.3)', x, 342, 1, 4); }
    text(c, 'ESD MAT', 316, 338, 'rgba(200,255,225,.35)', { align: 'center', shadow: 0 });
    // парковка деталей — антистатический лоток
    rr(c, PARK.x - 2, PARK.y - 2, PARK.w + 4, PARK.h + 4, 5, '#0f1012'); rr(c, PARK.x, PARK.y, PARK.w, PARK.h, 4, '#3a3d46'); for (let i = 0; i < 400; i++) P(c, r() < 0.5 ? '#454955' : '#2e3139', PARK.x + r() * PARK.w, PARK.y + r() * PARK.h); R(c, '#5a5f6c', PARK.x + 2, PARK.y + 1, PARK.w - 4, 1);
    text(c, 'ДЕТАЛИ', PARK.x + PARK.w / 2, PARK.y + 4, 'rgba(255,255,255,.28)', { align: 'center', shadow: 0 });
    // лоток для винтов
    rr(c, TRAY.x - 2, TRAY.y - 2, TRAY.w + 4, TRAY.h + 4, 4, '#0c0c10'); rr(c, TRAY.x, TRAY.y, TRAY.w, TRAY.h, 3, '#9aa2ac'); for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { rr(c, TRAY.x + 4 + j * 33, TRAY.y + 4 + i * 26, 31, 24, 2, '#5a626c'); R(c, '#3a4048', TRAY.x + 4 + j * 33, TRAY.y + 4 + i * 26, 31, 1); R(c, '#7c858f', TRAY.x + 4 + j * 33, TRAY.y + 27 + i * 26, 31, 1); } R(c, '#dfe6ee', TRAY.x + 2, TRAY.y + 1, TRAY.w - 4, 1);
    // коробка запасных винтов
    rr(c, SPARE.x - 1, SPARE.y - 1, SPARE.w + 2, SPARE.h + 2, 3, '#10100c'); rr(c, SPARE.x, SPARE.y, SPARE.w, SPARE.h, 2, '#c9a96a'); R(c, '#f4ead5', SPARE.x + 3, SPARE.y + 4, SPARE.w - 6, 11); text(c, 'ВИНТ', SPARE.x + 3, SPARE.y + 6, '#3a2a1a', { shadow: 0 }); for (let i = 0; i < 8; i++) P(c, '#c0c6ce', SPARE.x + 4 + i * 3, SPARE.y + 20 + (i % 2) * 2);
    // билет, мелочи
    // мультиметр-корпус
    rr(c, METER.x + 3, METER.y + 4, METER.w, METER.h, 6, 'rgba(0,0,0,.35)'); rr(c, METER.x - 1, METER.y - 1, METER.w + 2, METER.h + 2, 7, '#1c1708'); rr(c, METER.x, METER.y, METER.w, METER.h, 6, '#e0b52a'); R(c, '#f4d868', METER.x + 3, METER.y + 2, METER.w - 6, 1); rr(c, METER.x + 8, METER.y + 8, METER.w - 16, 22, 2, '#2a3a2a'); circle(c, METER.x + 49, METER.y + 52, 14, '#26262c'); circle(c, METER.x + 49, METER.y + 52, 11, '#4a4a54'); R(c, '#e0b52a', METER.x + 48, METER.y + 40, 2, 10); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; R(c, '#26262c', METER.x + 49 + Math.cos(a) * 18, METER.y + 52 + Math.sin(a) * 18, 2, 2); } circle(c, METER.x + 16, METER.y + 66, 3, '#c0392b'); circle(c, METER.x + 82, METER.y + 66, 3, '#111');
    // паяльная станция
    rr(c, IRON.x + 3, IRON.y + 4, IRON.w, IRON.h, 5, 'rgba(0,0,0,.35)'); rr(c, IRON.x, IRON.y, IRON.w, IRON.h, 5, '#2a2c34'); R(c, '#4a4e5a', IRON.x + 2, IRON.y + 1, IRON.w - 4, 1); rr(c, IRON.x + 6, IRON.y + 46, 40, 22, 3, '#3a3a40'); rr(c, IRON.x + 9, IRON.y + 48, 34, 18, 2, '#c8a83a'); for (let i = 0; i < 40; i++) P(c, '#8a6a1a', IRON.x + 10 + r() * 32, IRON.y + 49 + r() * 16); R(c, '#14141a', IRON.x + 60, IRON.y + 8, 3, 48); R(c, '#14141a', IRON.x + 78, IRON.y + 8, 3, 48); circle(c, IRON.x + 74, IRON.y + 62, 8, '#aab0b8'); circle(c, IRON.x + 74, IRON.y + 62, 6, '#6a7078'); circle(c, IRON.x + 74, IRON.y + 62, 2, '#2a2a30'); R(c, '#c0392b', IRON.x + 8, IRON.y + 8, 12, 6); circle(c, IRON.x + 14, IRON.y + 11, 2, '#ff6a4a');
    // кружка кофе внизу слева
    rr(c, 154, 296, 28, 26, 4, '#0c0a08'); rr(c, 155, 297, 26, 24, 3, '#f0e8d8'); R(c, '#2a1a10', 157, 298, 22, 4); R(c, '#6a3a1a', 158, 299, 20, 2); ring(c, 184, 309, 6, '#f0e8d8'); ring(c, 184, 309, 5, '#f0e8d8'); R(c, '#c0392b', 157, 308, 22, 3);
    // запасные детали (декор)
    rr(c, 118, 284, 70, 8, 2, '#0f1012'); for (let i = 0; i < 6; i++) { R(c, '#2a2c34', 120 + i * 11, 285, 9, 6); P(c, '#c9b063', 122 + i * 11, 287); }
    rr(c, 120, 330, 64, 8, 2, '#0f1012'); for (let i = 0; i < 6; i++) { R(c, '#d8d8de', 122 + i * 10, 331, 7, 6); }
    return (this.deskBg = k);
  }
  draw(c: any) {
    const ph = this.ph, pr = this.pr(), m = ph.m, t = this.t; c.drawImage(this.bg(), 0, 0);
    // билет
    this.drawTicket(c);
    // инструменты на столе
    for (const tl of TOOLS) { const held = this.tool === tl.id, cxx = tl.x + 4, cy = tl.y + tl.h / 2; if (held) { rr(c, tl.x, tl.y, tl.w, tl.h, 3, 'rgba(0,0,0,.22)'); continue; } this.drawRest(c, tl); }
    // мультиметр/паяльник
    this.drawMeter(c); this.drawIron(c);
    // коробки
    this.drawBoxes(c); this.drawTray(c); this.drawCableRest(c);
    // тень телефона
    rr(c, pr.x + 5, pr.y + 7, pr.w, pr.h, m.r, 'rgba(0,0,0,.4)');
    // телефон (с анимацией переворота)
    c.save(); let sx = 1; if (this.flipDir) sx = Math.max(0.03, Math.abs(Math.cos(Math.PI * this.flip))); c.translate(pr.x + pr.w / 2, pr.y); c.scale(sx, 1); c.translate(-pr.w / 2, 0);
    this.drawPhone(c, pr); c.restore();
    // боковая кнопка
    const bx = ph.side === 'front' ? pr.x + pr.w : pr.x - 3, by = pr.y + 58; R(c, '#0a0a0e', bx - 1, by - 1, 5, 26); R(c, shade(m.body, -0.1), bx, by, 3, 24); R(c, shade(m.body, 0.3), bx, by, 1, 24); if (ph.c.button.bad) R(c, '#6a2a1a', bx, by + 20, 3, 4);
    if (ph.plug) { cable(c, 424, 316, pr.x + pr.w / 2 - 6, pr.y + pr.h + 6, '#e8e8ee', 8); R(c, '#2a2a30', pr.x + pr.w / 2 - 8, pr.y + pr.h - 2, 16, 8); R(c, '#d0d4d8', pr.x + pr.w / 2 - 5, pr.y + pr.h - 1, 10, 3); if (chargeOK(ph)) { R(c, '#ffe14a', pr.x + pr.w / 2 - 1, pr.y + pr.h + 10, 3, 6); } }
    // лежащие детали
    for (const o of this.loose) { const sp = looseSprite(o.id, m, o.st); const x = Math.round(o.x - sp.w / 2), y = Math.round(o.y - sp.h / 2); c.globalAlpha = 0.35; c.drawImage(sp.cv, 0, 0, sp.cv.width, sp.cv.height, x + 3 - sp.ox + 0, y + 4 - sp.oy, sp.cv.width, sp.cv.height); c.globalAlpha = 1; c.save(); c.globalCompositeOperation = 'source-over'; c.drawImage(sp.cv, x - sp.ox, y - sp.oy); c.restore(); }
    // подписи при наведении
    this.hover = null; const lo = !this.held && !this.tool ? this.looseAt(this.mx, this.my) : null; if (lo) this.hover = COMPS[lo.id].name + (compBad(lo.st, lo.id) ? ' (неисправна)' : '') + (lo.st.isNew ? ' (новая)' : '');
    // лампа и свет
    this.drawLamp(c);
    // эффекты
    for (const f of this.fx) { const a = 1 - f.t / f.life; if (f.kind === 'spark') R(c, 'rgba(255,220,120,' + a + ')', f.x, f.y, 2, 2); else if (f.kind === 'smoke') { R(c, 'rgba(220,220,220,' + a * 0.5 + ')', f.x, f.y, 3, 3); } else R(c, 'rgba(255,255,255,' + a * 0.5 + ')', f.x, f.y, 2, 2); }
    // удерживаемое
    if (this.held) { const o = this.held, sp = looseSprite(o.id, m, o.st); c.globalAlpha = 0.3; c.drawImage(sp.cv, this.mx - sp.w / 2 - sp.ox + 6, this.my - sp.h / 2 - sp.oy + 10); c.globalAlpha = 1; c.drawImage(sp.cv, Math.round(this.mx - sp.w / 2 - sp.ox), Math.round(this.my - sp.h / 2 - sp.oy)); if (this.heldHow === 'tweezers') drawTool(c, 'tweezers', this.mx, this.my + 3, -1.05); if (this.heldHow === 'suction') drawTool(c, 'suction', this.mx, this.my, -1.05); }
    // кабель в руке
    if (this.cableHeld) { cable(c, 40, 316, this.mx, this.my, '#e8e8ee', 14); R(c, '#2a2a30', this.mx - 4, this.my - 8, 8, 10); R(c, '#d0d4d8', this.mx - 3, this.my - 3, 6, 4); }
    // тянущая присоска
    const a = this.act; if (a && a.k === 'pull') { const k = Math.min(1, a.dist / 34); R(c, 'rgba(255,255,255,.12)', pr.x, pr.y, pr.w, pr.h * (1 - k * 0.0)); }
    // инструмент в руке
    this.drawHeldTool(c);
    // лупа
    if (this.tool === 'loupe') this.drawLoupe(c);
    this.drawHud(c);
    // подсказки наведения
    if (!this.held && !this.tool && !this.hover) { const h = this.hitPhone(this.mx, this.my, true); if (h && (h.k === 'comp' || h.k === 'conn') && upg('micro')) { const id = h.k === 'conn' ? CONNS[h.id].owner : h.id; this.hover = (h.k === 'conn' ? CONNS[h.id].name : COMPS[id].name) + (h.k === 'comp' && compBad(ph.c[id], id) ? ' — видны дефекты' : ''); } }
    if (this.tool && TOOLS.find(t2 => t2.id === this.tool) === undefined) { }
    if (this.hover) { const w = this.hover.length * 8 + 8; R(c, 'rgba(10,8,6,.85)', Math.min(W - w - 2, this.mx + 12), this.my + 14, w, 12); text(c, this.hover, Math.min(W - w + 2, this.mx + 16), this.my + 16, '#ffe2a0', { shadow: 0 }); }
    if (this.confirm) { R(c, 'rgba(0,0,0,.6)', 0, 0, W, H); panel(c, 180, 120, 280, 110); text(c, 'Остались неисправности:', 320, 130, '#ffd23c', { align: 'center' }); this.confirm.f.slice(0, 3).forEach((s: string, i: number) => text(c, '- ' + s, 195, 148 + i * 11, '#ff9a8a', { shadow: 0 })); button(c, 200, 190, 110, 20, 'Вернуть так', inside(this.mx, this.my, 200, 190, 110, 20)); button(c, 330, 190, 110, 20, 'Продолжить', inside(this.mx, this.my, 330, 190, 110, 20)); }
  }
  drawTicket(c: any) {
    const t = TICKET; R(c, 'rgba(0,0,0,.3)', t.x + 3, t.y + 4, t.w, t.h); R(c, '#e9dfc2', t.x, t.y, t.w, t.h); for (let y = t.y + 12; y < t.y + t.h; y += 9) R(c, 'rgba(120,150,200,.35)', t.x, y, t.w, 1); R(c, '#b8452f', t.x + 14, t.y, 1, t.h); R(c, '#c0392b', t.x + 60, t.y - 3, 28, 8); R(c, '#d8d0b8', t.x + 4, t.y + t.h - 6, 3, 3);
    const v = this.cur.visit; text(c, 'ЗАКАЗ ' + (this.cur.id || 1) + ' ' + this.ph.m.name, t.x + 18, t.y + 2, '#2a2018', { shadow: 0 }); wrap(v.complaint, 16).slice(0, 5).forEach((l, i) => text(c, l, t.x + 18, t.y + 13 + i * 9, '#3a3a60', { shadow: 0 }));
    if (this.cur.price) text(c, money(this.cur.price), t.x + t.w - 4, t.y + 2, '#2a6a2a', { align: 'right', shadow: 0 });
  }
  drawRest(c: any, tl: any) {
    const x = tl.x + 4, y = tl.y + tl.h / 2;
    if (tl.id === 'napkin') { rr(c, tl.x + 3, tl.y + 4, 44, 32, 3, 'rgba(0,0,0,.3)'); rr(c, tl.x, tl.y, 46, 34, 3, '#4a6aa0'); rr(c, tl.x + 2, tl.y + 2, 42, 30, 2, '#e8ecf4'); R(c, '#4a6aa0', tl.x + 2, tl.y + 12, 42, 10); text(c, 'СПИРТ', tl.x + 23, tl.y + 13, '#fff', { align: 'center', shadow: 0 }); R(c, '#c8d0e0', tl.x + 8, tl.y + 24, 30, 1); return; }
    if (tl.id === 'loupe') { drawTool(c, 'loupe', tl.x + 19, tl.y + 19, 0.7, { shadow: true }); drawTool(c, 'loupe', tl.x + 17, tl.y + 17, 0.7); R(c, 'rgba(190,230,255,.25)', tl.x + 5, tl.y + 5, 24, 24); return; }
    const a = 0; drawTool(c, tl.id, x + 3, y + 3, a, { shadow: true }); drawTool(c, tl.id, x, y, a);
    if (tl.id === 'suction') { /* чашка слева */ }
  }
  drawMeter(c: any) {
    const M = METER, held = this.tool === 'meter'; const lcd = this.reading && this.reading.t > 0 ? this.reading.v : '--.--'; text(c, lcd, M.x + M.w - 12, M.y + 15, '#9af09a', { align: 'right', shadow: 0 }); R(c, 'rgba(0,0,0,.15)', M.x + 8, M.y + 8, M.w - 16, 4);
    if (this.reading) this.reading.t -= 0.016;
    if (held) { cable(c, M.x + 16, M.y + 68, this.mx - 10, this.my, '#c0392b', 24); cable(c, M.x + 82, M.y + 68, this.mx + 8, this.my, '#222', 24); }
  }
  drawIron(c: any) { const I = IRON, held = this.tool === 'iron'; if (!held) { drawTool(c, 'iron', I.x + 48, I.y + 34, -2.4, { shadow: true }); drawTool(c, 'iron', I.x + 46, I.y + 32, -2.4, { hot: true }); } else { cable(c, I.x + 70, I.y + 10, this.mx + 30, this.my - 60, '#1a1a1e', 30); } }
  drawBoxes(c: any) {
    const m = this.ph.m; BOXES.forEach(b => { const n = S.inv[this.invKeyOf(b.t)] || 0; R(c, 'rgba(0,0,0,.35)', b.x + 3, b.y + 4, b.w, b.h); R(c, '#0e0a06', b.x - 1, b.y - 1, b.w + 2, b.h + 2); R(c, n ? '#bf9a5e' : '#7a6a50', b.x, b.y, b.w, b.h); R(c, n ? '#d8b878' : '#8a7a60', b.x, b.y, b.w, 2); R(c, 'rgba(0,0,0,.2)', b.x, b.y + b.h - 3, b.w, 3); R(c, '#e8d8a8', b.x + 62, b.y, 8, b.h); const hov = this.inRect(this.mx, this.my, b) && !this.tool; if (hov) R(c, 'rgba(255,255,200,.18)', b.x, b.y, b.w, b.h); R(c, '#f4ead5', b.x + 3, b.y + 7, 58, 18); text(c, PART_TYPES[b.t][1], b.x + 5, b.y + 12, '#2a2018', { shadow: 0 }); circle(c, b.x + 80, b.y + 16, 9, n ? '#2f6a4a' : '#6a2f2f'); text(c, 'x' + n, b.x + 80, b.y + 12, '#fff', { align: 'center', shadow: 0 }); if (hov) { this.hover = PART_TYPES[b.t][0] + ' — ' + m.name + (n ? '' : ' (нет!)'); } }); text(c, this.ph.m.name, 524, 69, '#ffe2a0', { align: 'center', outline: 'rgba(0,0,0,.6)' });
  }
  drawTray(c: any) {
    const T = TRAY; const counts: any = { ph: 0, pt: 0 }; this.tray.forEach(s => counts[s]++);
    ['ph', 'pt'].forEach((ty, row) => { for (let i = 0; i < Math.min(9, counts[ty]); i++) { const x = T.x + 9 + (i % 3) * 9 + row * 0 + (row ? 0 : 0), y = T.y + 9 + Math.floor(i / 3) * 6 + row * 26; const sx = x + (i % 3) * 2 + row * 0; circle(c, T.x + 12 + (i % 3) * 10 + row * 0, T.y + 12 + Math.floor(i / 3) * 6 + row * 26, 2, ty === 'ph' ? '#d0d4da' : '#8a9098'); P(c, '#2a2a30', T.x + 12 + (i % 3) * 10, T.y + 12 + Math.floor(i / 3) * 6 + row * 26); } });
    text(c, 'ph', T.x + 70, T.y + 8, '#2a2a30', { shadow: 0 }); text(c, '+' + counts.ph, T.x + 70, T.y + 18, '#2a2a30', { shadow: 0 }); text(c, 'pt', T.x + 70, T.y + 34, '#2a2a30', { shadow: 0 }); text(c, '+' + counts.pt, T.x + 70, T.y + 44, '#2a2a30', { shadow: 0 });
    if (this.inRect(this.mx, this.my, TRAY) && !this.hover) this.hover = 'Лоток для винтов';
    if (this.tool === 'ph' || this.tool === 'pt') { if (this.inRect(this.mx, this.my, TRAY)) R(c, 'rgba(255,255,255,.1)', T.x, T.y, T.w, T.h); }
  }
  drawCableRest(c: any) { if (this.cableHeld || this.ph.plug) { R(c, 'rgba(0,0,0,.2)', CABLE.x, CABLE.y + 20, 24, 10); return; } for (let i = 0; i < 3; i++) ring(c, 40, 316, 20 - i * 4, '#e8e8ee'); ring(c, 40, 316, 24, '#9a9aa2'); R(c, '#2a2a30', 62, 296, 8, 10); R(c, '#d0d4d8', 63, 292, 6, 5); if (this.inRect(this.mx, this.my, CABLE) && !this.tool) this.hover = 'USB-кабель (перетащите к разъёму внизу телефона)'; }
  drawPhone(c: any, pr: any) {
    const ph = this.ph, m = ph.m, L = layoutOf(m), cs = ph.c;
    if (ph.side === 'front') {
      if (!cs.display.in) { drawMidframe(c, ph); return; }
      const on = ph.power !== 'off'; drawDisplay(c, m, cs.display, { on, seed: ph.seed });
      if (on && this.flipDir === 0) { c.save(); c.translate(6, 6); osDraw(c, ph, m.w - 12, m.h - 12, this.mx - pr.x - 6, this.my - pr.y - 6); c.restore(); drawDisplay(c, m, cs.display, { on, seed: ph.seed, layer: 'over' }); }
      else if (on) { R(c, '#1a1c24', 6, 6, m.w - 12, m.h - 12); }
      return;
    }
    drawFrame(c, ph);
    if (cs.button.in) drawButton(c, L.comps.button, cs.button); if (cs.flex.in) drawFlex(c, L.comps.flex, cs.flex); if (cs.board.in) drawBoard(c, L.comps.board, cs.board, m, ph.seed);
    if (cs.port.in) drawPort(c, L.comps.port, cs.port, m); if (cs.speaker.in) drawSpeaker(c, L.comps.speaker, cs.speaker); if (cs.mic.in) drawMic(c, L.comps.mic, cs.mic);
    // колодки площадок микрофона
    L.pads.mic.forEach((p: any, i: number) => { const s = cs.mic.pads[i].s; if (!cs.mic.in || s !== 0) { ell(c, p.x, p.y, 2, 1, s === 1 ? '#ff9a5a' : '#d8b45a'); } });
    if (cs.battery.in) drawBattery(c, L.comps.battery, cs.battery, m); if (cs.camera.in) drawCamera(c, L.comps.camera, cs.camera, m);
    // шлейфы
    const rib = (x0: number, y0: number, x1: number, y1: number, on: boolean) => { const yy = on ? y1 : y1 - 5; line(c, x0, y0, x1, yy, '#8a4a1a', 3); line(c, x0, y0, x1, yy, '#d98a3a', 1); };
    if (cs.board.in) {
      if (cs.camera.in) { const cc = L.conns.camConn, cr = L.comps.camera; rib(cr.x + cr.w - 2, cr.y + cr.h / 2, cc.x + 6, cc.y + 3, ph.conn.camConn); }
      if (cs.battery.in) { const bc = L.conns.battConn, br = L.comps.battery; rib(br.x + br.w / 2, br.y, bc.x + 6, bc.y + 6, ph.conn.battConn); }
      if (cs.display.in) { const dc = L.conns.dispConn; rib(dc.x + 6, 3, dc.x + 6, dc.y + 4, ph.conn.dispConn); }
      Object.keys(CONNS).forEach(id => { const owner = CONNS[id].owner; if (connReady(ph, id)) drawConn(c, L.conns[id], ph.conn[id], cs[owner].in && (owner !== 'port' && owner !== 'flex' ? true : true)); });
      if (cs.port.in) { const pc = L.conns.portConn, pp = L.comps.port; line(c, pp.x + 4, pp.y, pc.x + 6, pc.y + 6, '#d98a3a', 2); }
    }
    if (cs.shield.in) drawShield(c, L.comps.shield, m);
    if (cs.cover.in) drawCover(c, m, cs.cover, ph.seed);
    // винты и отверстия
    for (const s of ph.screws) { if (!cs[s.part].in) continue; if (s.in) { circle(c, s.x, s.y, 3, '#101014'); circle(c, s.x, s.y, 2, s.type === 'ph' ? '#c8ced6' : '#98a0aa'); P(c, '#fff', s.x - 1, s.y - 1); const a = s.ang; if (s.type === 'ph') { line(c, s.x - Math.cos(a) * 2, s.y - Math.sin(a) * 2, s.x + Math.cos(a) * 2, s.y + Math.sin(a) * 2, '#2a2a30'); line(c, s.x + Math.sin(a) * 2, s.y - Math.cos(a) * 2, s.x - Math.sin(a) * 2, s.y + Math.cos(a) * 2, '#2a2a30'); } else { for (let i = 0; i < 5; i++) { const aa = a + i * 1.2566; P(c, '#1a1a1e', s.x + Math.cos(aa) * 1.5, s.y + Math.sin(aa) * 1.5); } P(c, '#1a1a1e', s.x, s.y); } } else { circle(c, s.x, s.y, 3, '#0a0a0e'); circle(c, s.x, s.y, 2, '#2a2d34'); } }
    // подсветка слота при переносе
    if (this.held && !cs[this.held.id].in) { const id = this.held.id; const r = id === 'cover' || id === 'display' ? null : L.comps[id]; if (r && !canInstall(ph, id)) { c.fillStyle = 'rgba(120,255,160,' + (0.5 + 0.3 * Math.sin(this.t * 8)) + ')'; c.fillRect(r.x - 2, r.y - 2, r.w + 4, 1); c.fillRect(r.x - 2, r.y + r.h + 1, r.w + 4, 1); c.fillRect(r.x - 2, r.y - 2, 1, r.h + 4); c.fillRect(r.x + r.w + 1, r.y - 2, 1, r.h + 4); } }
    // прогресс-кольца
    const a = this.act; if (a && (a.k === 'unscrew' || a.k === 'screw')) { const k = a.t / ((a.k === 'unscrew' ? 0.9 : 0.7) * this.spd()); R(c, '#000', a.s.x - 8, a.s.y - 12, 16, 4); R(c, '#9aff9a', a.s.x - 7, a.s.y - 11, 14 * Math.min(1, k), 2); }
    if (a && a.k === 'solder') { const k = a.pad.heat; R(c, '#000', a.pad.x ? 0 : 0, 0, 0, 0); const pd = layoutOf(m); }
    if (a && a.k === 'loosen') { R(c, '#000', 40, 130, 60, 6); R(c, '#ffb03a', 41, 131, 58 * (1 - a.c.adh), 4); }
  }
  drawHeldTool(c: any) {
    const tl = this.tool; if (!tl) return; const x = this.mx, y = this.my, a = -1.05; const hot = tl === 'iron';
    if (tl === 'meter') { circle(c, x, y, 1, '#fff'); R(c, '#c0392b', x - 10, y - 18, 3, 18); R(c, '#222', x + 8, y - 18, 3, 18); R(c, '#aaa', x - 10, y - 1, 3, 2); R(c, '#aaa', x + 8, y - 1, 3, 2); return; }
    if (tl === 'loupe') return;
    drawTool(c, tl, x + 6, y + 8, a, { shadow: true }); drawTool(c, tl, x, y, a, { hot });
    if (this.tip) { circle(c, x, y, 2, this.tip.type === 'ph' ? '#e0e4ea' : '#9aa2ac'); }
    if (this.act && this.act.k === 'scrub') { }
  }
  drawLoupe(c: any) {
    const x = this.mx, y = this.my, r = upg('micro') ? 36 : 22, z = upg('micro') ? 3 : 2; const sw = Math.ceil(r * 2 / z);
    c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.fillStyle = '#1a1a1a'; c.fillRect(x - r, y - r, r * 2, r * 2);
    c.drawImage(c.canvas, Math.round(x - sw / 2), Math.round(y - sw / 2), sw, sw, Math.round(x - r), Math.round(y - r), r * 2, r * 2); c.restore();
    for (let i = r - 1; i <= r + 2; i++) ring(c, x, y, i, i > r ? '#26262c' : '#6a6a74'); R(c, 'rgba(255,255,255,.15)', x - r * 0.6, y - r * 0.7, r * 0.4, 3);
    drawTool(c, 'loupe', x, y, 0.7, { }); }
  drawLamp(c: any) {
    const nl = upg('lamp');
    // свет от лампы
    c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(255,214,150,' + (nl ? 0.05 : 0.032) + ')'; c.beginPath(); c.ellipse(500, 120, (300 - i * 42) * (nl ? 1.2 : 1), (260 - i * 38) * (nl ? 1.2 : 1), 0, 0, 7); c.fill(); } c.restore();
    c.save(); c.globalCompositeOperation = 'multiply'; const g = c.createRadialGradient(400, 160, 120, 400, 180, 460); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, nl ? 'rgba(130,120,120,1)' : 'rgba(95,85,85,1)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
    // корпус лампы
    R(c, 'rgba(0,0,0,.3)', 584, 14, 40, 60); R(c, '#1c1c22', 588, 6, 36, 8); R(c, '#3a3a44', 590, 7, 32, 2); line(c, 606, 12, 574, 48, '#26262c', 4); line(c, 606, 12, 574, 48, '#5a5a66', 1); line(c, 574, 48, 596, 66, '#26262c', 4); trap(c, 604, 64, 14, 34, 18, nl ? '#e8e8ee' : '#4a6a4a'); R(c, nl ? '#fff6d0' : '#ffe2a0', 590, 80, 28, 3); for (let i = 0; i < 5; i++) if (nl) P(c, '#fff', 592 + i * 6, 81);
  }
  drawHud(c: any) {
    R(c, 'rgba(14,10,8,.9)', 0, 342, W, 18); R(c, '#5a4630', 0, 342, W, 1);
    for (const [id, lab, bx, bw] of BTNS) { const hov = inside(this.mx, this.my, bx, 343, bw, 16); button(c, bx, 343, bw, 16, lab, hov, { col: id === 'done' ? '#3a6a3a' : id === 'back' ? '#6a3a3a' : '#4a3a28' }); }
    text(c, 'Д' + S.day + ' ' + fmtTime(S.min), W - 8, 347, '#ffe2a0', { align: 'right', shadow: 0 }); text(c, money(S.money), W - 80, 347, '#9aff9a', { align: 'right', shadow: 0 });
    if (this.msg) { const w = Math.min(520, this.msg.t.length * 8 + 12); R(c, 'rgba(10,8,6,.85)', 320 - w / 2, 326, w, 14); text(c, this.msg.t, 320, 329, this.msg.col, { align: 'center', shadow: 0 }); }
    if (this.hintT > 0 || this.autoHint) { const h = this.planNext(); const ls = wrap(h, 38); const hh = ls.length * 10 + 8; R(c, 'rgba(10,8,6,.88)', 164, 4, 312, hh); R(c, '#e0a93c', 164, 4, 312, 1); R(c, '#e0a93c', 164, 4 + hh - 1, 312, 1); ls.forEach((l, i) => text(c, l, 320, 8 + i * 10, '#fff2c8', { align: 'center', shadow: 0 })); }
  }
}
