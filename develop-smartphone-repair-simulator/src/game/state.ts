// @ts-nocheck
// Состояние игры, экономика, сохранения (v2: несколько заказов, склад с резервами, доставка)
import { CUSTOMERS, PHONES, FAULTS, FAULT_IDS, EASY_FAULTS, QUESTS, EVENTS, ACCS, MIC_PRICE, phoneById, custById, REVIEWS, UPGRADES, NAMES_M, NAMES_F } from './data';
import { rng } from './gfx';

export const TS = 0.7; // игровых минут в секунду при x1
export const OPEN = 540, CLOSE = 1200;
export const TAX = 0.06; // налог с каждой выдачи
export const SAVE_VER = 2;
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const ri = (a: number, b: number) => Math.floor(rand(a, b + 1));
export const pick = (a: any[]) => a[Math.floor(Math.random() * a.length)];
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export const settings: any = { music: 0.5, sfx: 0.7, fullscreen: false, hints: true };
try { Object.assign(settings, JSON.parse(localStorage.getItem('masterskaya_settings') || '{}')); } catch (e) { }
export function saveSettings() { try { localStorage.setItem('masterskaya_settings', JSON.stringify(settings)); } catch (e) { } }

export let S: any = {};
export const toasts: any[] = [];
export function toast(msg: string, kind = 'info') { toasts.push({ msg, kind, t: 0 }); if (toasts.length > 4) toasts.shift(); }

// ---- абсолютное время (минуты от начала игры) ----
export const absAt = (day: number, min: number) => (day - 1) * 1440 + min;
export const absNow = () => absAt(S.day, S.min);
export function fmtAbs(a: number) { const d = Math.floor(a / 1440) + 1, m = Math.floor(a % 1440); const t = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); return d > S.day ? 'завтра ' + t : (d < S.day ? 'вчера ' + t : t); }
export function fmtDur(m: number) { m = Math.round(Math.abs(m)); if (m < 60) return m + 'м'; const h = Math.floor(m / 60), r = m % 60; if (h >= 24) return Math.floor(h / 24) + 'д ' + (h % 24) + 'ч'; return h + 'ч' + (r ? ' ' + r + 'м' : ''); }

function initialInv() { return { 'brio:display': 1, 'brio:battery': 1, 'pixa:battery': 1, 'orbit:speaker': 1, mic: 1 }; }

export function newGame() {
  S = { v: SAVE_VER, day: 1, min: OPEN, money: 15000, rep: 50, upg: {}, inv: initialInv(), acc: { case: 3, glass: 3, cable: 3, charger: 1, phones: 1 }, orders: [], ships: [], jobs: [], nextJob: 0, lobby: [], queue: [], cur: null, regs: {}, flags: {}, doneQ: {}, doneE: {}, reviews: [], weather: 'cloud', tut: settings.hints !== false, hist: [], spd: 1, hold: false, ff: false, priv: { respect: 0, snoop: 0 },
    log: { income: 0, exp: 0, parts: 0, tips: 0, repairs: 0, sold: 0, rev: [], rep0: 50, money0: 15000, fines: 0, tax: 0 }, open: true, over: false, stats: { repairs: 0, earned: 0 }, blackout: 0 };
  startDay();
  return S;
}
export function hasSave() { try { return !!localStorage.getItem('masterskaya_save'); } catch (e) { return false; } }
export function save() {
  if (!S || !S.day || S.over) return;
  try {
    const copy = JSON.parse(JSON.stringify(S));
    if (S.cur && !S.cur.done && S.cur.visit) { copy.lobby.unshift(JSON.parse(JSON.stringify(S.cur.visit))); } copy.cur = null;
    localStorage.setItem('masterskaya_save', JSON.stringify(copy));
  } catch (e) { }
}
// миграция старых сохранений (v1 -> v2)
export function migrate() {
  S.v = SAVE_VER; S.jobs = S.jobs || []; S.ships = S.ships || []; S.lobby = S.lobby || []; S.nextJob = S.nextJob || 0; S.spd = S.spd || 1; S.hold = false; S.ff = false; S.priv = S.priv || { respect: 0, snoop: 0 };
  S.log = S.log || {}; S.log.tax = S.log.tax || 0; S.inv = S.inv || {}; S.queue = S.queue || [];
  if (S.orders && S.orders.length) { S.orders.forEach((o: any, i: number) => { S.ships.push({ id: 'old' + i, items: o.items, cost: o.cost, express: !!o.express, sup: 'pro', eta: absAt(o.day, o.min), extra: 0 }); }); }
  S.orders = [];
  S.queue.forEach(ensureTraits); S.lobby.forEach(ensureTraits);
}
export function load() {
  try { const d = localStorage.getItem('masterskaya_save'); if (!d) return false; S = JSON.parse(d); S.cur = null; migrate(); return true; } catch (e) { return false; }
}
export function wipeSave() { try { localStorage.removeItem('masterskaya_save'); } catch (e) { } }

export const upg = (id: string) => (S.upg && S.upg[id]) || 0;
export function addMoney(n: number, kind = '') {
  S.money += n; if (n > 0) { S.log.income += n; if (kind === 'tip') S.log.tips += n; } else { S.log.exp += -n; if (kind === 'parts') S.log.parts += -n; if (kind === 'tax') S.log.tax += -n; }
}
export function addRep(n: number) { S.rep = Math.max(0, Math.min(100, S.rep + n)); }

export function partPrice(model: string, type: string) { if (type === 'mic') return MIC_PRICE; return phoneById(model).price[type]; }
export function buyPrice(model: string, type: string) { const d = [1, 0.95, 0.9][upg('pc')]; return Math.round(partPrice(model, type) * d / 10) * 10; }
export const invKey = (model: string, type: string) => (type === 'mic' ? 'mic' : model + ':' + type);
export const invCount = (model: string, type: string) => S.inv[invKey(model, type)] || 0;
export function invAdd(key: string, n: number) { S.inv[key] = (S.inv[key] || 0) + n; if (S.inv[key] <= 0) delete S.inv[key]; }
export function accCap() { return 8 + upg('shelf') * 8; }

// стоимость и «рыночная» цена ремонта
export function neededParts(faults: string[]) { const s: string[] = []; faults.forEach(f => FAULTS[f].parts.forEach((p: string) => { if (!s.includes(p)) s.push(p); })); return s; }
export function fairPrice(visit: any) {
  let sum = 0; const parts = neededParts(visit.faults); parts.forEach(p => sum += partPrice(visit.model, p) * 1.1);
  let lab = 0; visit.faults.forEach((f: string) => lab += FAULTS[f].labour); if (visit.faults.length > 1) lab *= 0.85;
  return Math.round((sum + lab) / 50) * 50;
}
export function partsCost(visit: any) { let s = 0; neededParts(visit.faults).forEach(p => s += buyPrice(visit.model, p)); return s; }

// ---------- генерация клиентов ----------
const TRAIT: any = { impatient: [0.9, 0.5], polite: [0.2, 0.2], stingy: [0.3, 0.9], picky: [0.5, 0.5], rich: [0.85, 0.1], sad: [0.5, 0.3], gruff: [0.4, 0.7], excited: [0.6, 0.4], nerd: [0.3, 0.6], loud: [0.5, 0.9], tired: [0.5, 0.5], kind: [0.3, 0.3] };
export function ensureTraits(v: any) {
  if (v.kind !== 'repair' || v.urg !== undefined) return; const c = custById(v.cust) || { mood: 'polite' }; const t = TRAIT[c.mood] || [0.4, 0.4];
  v.urg = clamp(t[0] + rand(-0.15, 0.15)); v.hag = clamp(t[1] + rand(-0.2, 0.2)); v.maxWait = v.urg > 0.75 ? pick([60, 90, 120]) : v.urg > 0.5 ? pick([120, 180, 240]) : v.urg > 0.3 ? pick([240, 360, 480]) : 1500;
}
function makeVisit(cust: any, at: number, extra: any = {}) {
  const model = extra.model || pick(cust.models);
  let faults = extra.faults;
  if (!faults) {
    const pool = S.day < 3 ? EASY_FAULTS : FAULT_IDS; faults = [pick(pool)];
    const second = Math.min(0.5, 0.05 + S.day * 0.03);
    if (S.day >= 4 && Math.random() < second) { const f2 = pick(FAULT_IDS); const comp = (f: string) => FAULTS[f].parts[0] || f; if (!faults.some((f: string) => comp(f) === comp(f2)) && !(faults[0] === 'soft' || f2 === 'soft')) faults.push(f2); }
  }
  const cm = FAULTS[faults[0]].cm; const v: any = { kind: 'repair', cust: cust.id, name: cust.name, model, faults, at, complaint: extra.complaint || pick(cm), quest: extra.quest || null, ret: !!extra.ret, pat: extra.pat || cust.pat, tol: cust.tol * rand(0.92, 1.12), budget: cust.budget * rand(0.8, 1.3), photos: !!extra.keepData, seed: ri(1, 99999), phoneColor: null };
  if (extra.quest) v.pat = extra.pat || 100;
  ensureTraits(v);
  if (extra.rich) { v.budget = 99999; v.tol = 1.6; v.urg = Math.min(v.urg, 0.3); v.maxWait = 1500; v.hag = 0.3; }
  return v;
}
function weatherFor() { const r = Math.random(); return r < 0.35 ? 'sun' : r < 0.6 ? 'cloud' : r < 0.9 ? 'rain' : 'storm'; }
export function startDay() {
  S.weather = S.day === 1 ? 'cloud' : weatherFor();
  S.min = OPEN; S.open = true; S.blackout = 0; S.stormDone = false; S.ff = false; S.closeStop = false;
  S.log = { income: 0, exp: 0, parts: 0, tips: 0, repairs: 0, sold: 0, rev: [], rep0: S.rep, money0: S.money, fines: 0, tax: 0 };
  // «ночные» события: посылки приходят после открытия, клиенты за телефонами — утром
  S.lobby = (S.lobby || []).filter((v: any) => v.kind === 'courier' || v.kind === 'pickup' || v.kind === 'late');
  (S.ships || []).forEach((s: any) => { if (s.eta < absAt(S.day, OPEN + 5)) s.eta = absAt(S.day, OPEN + ri(6, 20)); });
  (S.jobs || []).forEach((j: any) => { if (!j.closed && j.pickAt < absAt(S.day, OPEN + 10)) j.pickAt = absAt(S.day, OPEN + ri(12, 50)); });
  const n = S.day === 1 ? ri(5, 7) : ri(5, 15);
  const times: number[] = [];
  let start = OPEN + 4, hi = CLOSE - 70;
  if (S.day === 1) { const t0 = OPEN + ri(4, 11), t1 = t0 + ri(25, 40), t2 = t1 + ri(10, 20); times.push(t0, t1, t2); start = t2 + 25; }
  while (times.length < n) times.push(Math.round(rand(start, hi)));
  times.sort((a, b) => a - b);
  const q: any[] = [];
  for (let i = 0; i < n; i++) {
    let c = pick(CUSTOMERS); let extra: any = {};
    if (S.day === 1 && i < 3) {
      c = custById(['max', 'dmitry', 'vika'][i]);
      extra = [{ model: 'brio', faults: ['crack'], rich: 1, complaint: 'Уронил телефон, весь экран в трещинах! Починить можно?' }, { model: 'orbit', faults: ['screen'], rich: 1 }, { model: 'pixa', faults: ['battery'], rich: 1 }][i];
    } else {
      const regs = Object.keys(S.regs).filter(k => S.regs[k].trust > 0 && Math.random() < 0.3);
      if (S.day > 1 && regs.length && Math.random() < 0.3) { c = custById(pick(regs)); extra.ret = true; }
    }
    q.push(makeVisit(c, times[i], extra));
  }
  // сюжетные задания (не входят в дневную норму)
  QUESTS.forEach(qs => { if (qs.day <= S.day && !S.doneQ[qs.id]) { const c = custById(qs.cust); const v = makeVisit(c, Math.round(rand(600, 900)), { model: qs.model, faults: [qs.fault], complaint: qs.greet, quest: qs.id, pat: qs.pat, keepData: qs.keepData }); q.push(v); S.doneQ[qs.id] = 'active'; } });
  // события
  let added = 0;
  EVENTS.forEach(e => { if (added || S.day < e.minDay) return; if (e.once && S.doneE[e.id]) return; if (e.cond && !e.cond(S)) return; const ch = e.chance || 0.3; if (Math.random() < ch) { q.push({ kind: 'event', ev: e.id, name: e.name, at: Math.round(rand(620, 1000)), cust: 'ev_' + e.id }); added = 1; S.doneE[e.id] = 1; } });
  if (S.day > 1 && Math.random() < 0.5 + upg('show') * 0.2) q.push({ kind: 'acc', cust: pick(CUSTOMERS).id, name: 'Покупатель', at: Math.round(rand(580, 1100)), want: pick(ACCS).id });
  q.sort((a, b) => a.at - b.at);
  S.queue = q;
  S.stormAt = S.weather === 'storm' ? Math.round(rand(600, 1000)) : 0;
}

export function reviewFor(stars: number) { return pick(REVIEWS[stars]); }
export function nextRent() { return 900 + Math.floor(S.day / 8) * 150 + (upg('reno') ? 200 : 0); }
// конец дня
export function endDay() {
  const rent = nextRent(), util = 250 + upg('pc') * 40 + upg('lamp') * 30;
  addMoney(-rent); addMoney(-util);
  const r = { day: S.day, income: S.log.income, exp: S.log.exp, parts: S.log.parts, tips: S.log.tips, rent, util, tax: S.log.tax || 0, repairs: S.log.repairs, reviews: S.log.rev.slice(), repDelta: S.rep - S.log.rep0, money: S.money, profit: S.money - S.log.money0, fines: S.log.fines, bankrupt: false, open: (S.jobs || []).filter((j: any) => !j.closed).length };
  S.hist.push({ day: S.day, profit: r.profit }); if (S.hist.length > 14) S.hist.shift();
  if (S.money < 0) { r.bankrupt = true; S.over = true; }
  return r;
}
export function nextDay() { S.day++; startDay(); save(); }
export const rngFor = (seed: number) => rng(seed);
