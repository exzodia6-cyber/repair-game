// @ts-nocheck
// Состояние игры, экономика, сохранения
import { CUSTOMERS, PHONES, FAULTS, FAULT_IDS, EASY_FAULTS, QUESTS, EVENTS, ACCS, MIC_PRICE, phoneById, custById, REVIEWS, UPGRADES, NAMES_M, NAMES_F } from './data';
import { rng } from './gfx';

export const TS = 0.7; // игровых минут в секунду
export const OPEN = 540, CLOSE = 1200;
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const ri = (a: number, b: number) => Math.floor(rand(a, b + 1));
export const pick = (a: any[]) => a[Math.floor(Math.random() * a.length)];

export const settings: any = { music: 0.5, sfx: 0.7, fullscreen: false, hints: true };
try { Object.assign(settings, JSON.parse(localStorage.getItem('masterskaya_settings') || '{}')); } catch (e) { }
export function saveSettings() { try { localStorage.setItem('masterskaya_settings', JSON.stringify(settings)); } catch (e) { } }

export let S: any = {};
export const toasts: any[] = [];
export function toast(msg: string, kind = 'info') { toasts.push({ msg, kind, t: 0 }); if (toasts.length > 4) toasts.shift(); }

function initialInv() { return { 'brio:display': 1, 'brio:battery': 1, 'pixa:battery': 1, 'orbit:speaker': 1, mic: 1 }; }

export function newGame() {
  S = { day: 1, min: OPEN, money: 15000, rep: 50, upg: {}, inv: initialInv(), acc: { case: 3, glass: 3, cable: 3, charger: 1, phones: 1 }, orders: [], queue: [], cur: null, regs: {}, flags: {}, doneQ: {}, doneE: {}, reviews: [], weather: 'cloud', tut: settings.hints !== false, hist: [],
    log: { income: 0, exp: 0, parts: 0, tips: 0, repairs: 0, sold: 0, rev: [], rep0: 50, money0: 15000, fines: 0 }, open: true, over: false, stats: { repairs: 0, earned: 0 }, blackout: 0 };
  startDay();
  return S;
}
export function hasSave() { try { return !!localStorage.getItem('masterskaya_save'); } catch (e) { return false; } }
export function save() {
  if (!S || !S.day || S.over) return;
  try {
    const copy = JSON.parse(JSON.stringify(S));
    if (S.cur && !S.cur.done) { copy.queue.unshift(JSON.parse(JSON.stringify(S.cur.visit))); } copy.cur = null;
    localStorage.setItem('masterskaya_save', JSON.stringify(copy));
  } catch (e) { }
}
export function load() {
  try { const d = localStorage.getItem('masterskaya_save'); if (!d) return false; S = JSON.parse(d); S.cur = null; return true; } catch (e) { return false; }
}
export function wipeSave() { try { localStorage.removeItem('masterskaya_save'); } catch (e) { } }

export const upg = (id: string) => (S.upg && S.upg[id]) || 0;
export function addMoney(n: number, kind = '') {
  S.money += n; if (n > 0) { S.log.income += n; if (kind === 'tip') S.log.tips += n; } else { S.log.exp += -n; if (kind === 'parts') S.log.parts += -n; }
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

// ---------- генерация дня ----------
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
  return v;
}
function weatherFor() { const r = Math.random(); return r < 0.35 ? 'sun' : r < 0.6 ? 'cloud' : r < 0.9 ? 'rain' : 'storm'; }
export function startDay() {
  S.weather = S.day === 1 ? 'cloud' : weatherFor();
  S.min = OPEN; S.open = true; S.blackout = 0;
  S.log = { income: 0, exp: 0, parts: 0, tips: 0, repairs: 0, sold: 0, rev: [], rep0: S.rep, money0: S.money, fines: 0 };
  let n = S.day === 1 ? 2 : Math.min(8, 3 + Math.floor(S.day / 2) + (S.rep > 65 ? 1 : 0) + ri(0, 1));
  const times: number[] = []; const span = (1130 - 560); for (let i = 0; i < n; i++) times.push(Math.round(560 + (span / n) * i + rand(0, span / n * 0.6)));
  const q: any[] = [];
  const pool = CUSTOMERS.filter(c => true);
  for (let i = 0; i < n; i++) {
    let c = pick(pool);
    if (S.day === 1) c = i === 0 ? custById('max') : custById('vika');
    let extra: any = {};
    if (S.day === 1 && i === 0) extra = { model: 'brio', faults: ['crack'], complaint: 'Уронил телефон, весь экран в трещинах! Починить можно?' };
    if (S.day === 1 && i === 1) extra = { model: 'brio', faults: ['battery'] };
    // постоянные клиенты
    const regs = Object.keys(S.regs).filter(k => S.regs[k].trust > 0 && Math.random() < 0.3);
    if (S.day > 1 && regs.length && Math.random() < 0.3) { c = custById(pick(regs)); extra.ret = true; }
    q.push(makeVisit(c, times[i], extra));
  }
  // сюжетные задания
  QUESTS.forEach(qs => { if (qs.day <= S.day && !S.doneQ[qs.id] && S.day >= qs.day) { const c = custById(qs.cust); const v = makeVisit(c, Math.round(rand(600, 900)), { model: qs.model, faults: [qs.fault], complaint: qs.greet, quest: qs.id, pat: qs.pat, keepData: qs.keepData }); q.splice(Math.min(q.length, 1), 0, v); S.doneQ[qs.id] = 'active'; } });
  // события
  let added = 0;
  EVENTS.forEach(e => { if (added || S.day < e.minDay) return; if (e.once && S.doneE[e.id]) return; const ch = e.chance || 0.3; if (Math.random() < ch) { q.push({ kind: 'event', ev: e.id, name: e.name, at: Math.round(rand(620, 1000)), cust: 'ev_' + e.id }); added = 1; S.doneE[e.id] = 1; } });
  // покупатель аксессуаров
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
  const rep = { rent, util };
  addMoney(-rent); addMoney(-util);
  const r = { day: S.day, income: S.log.income, exp: S.log.exp, parts: S.log.parts, tips: S.log.tips, rent, util, repairs: S.log.repairs, reviews: S.log.rev.slice(), repDelta: S.rep - S.log.rep0, money: S.money, profit: S.money - S.log.money0, fines: S.log.fines, bankrupt: false };
  S.hist.push({ day: S.day, profit: r.profit }); if (S.hist.length > 14) S.hist.shift();
  if (S.money < 0) { r.bankrupt = true; S.over = true; }
  return r;
}
export function nextDay() { S.day++; startDay(); save(); }

// заказы курьеру
export function placeOrder(items: any, cost: number, express: boolean) {
  S.orders.push({ items, cost, day: express ? S.day : S.day + 1, min: express ? Math.min(S.min + 120, 1260) : OPEN + 20, express });
}
export function tickDelivery() {
  const out: any[] = [];
  S.orders = S.orders.filter((o: any) => {
    if (S.day > o.day || (S.day === o.day && S.min >= o.min)) { Object.keys(o.items).forEach(k => { if (k.startsWith('acc:')) { const id = k.slice(4); S.acc[id] = Math.min(accCap(), (S.acc[id] || 0) + o.items[k]); } else invAdd(k, o.items[k]); }); out.push(o); return false; } return true;
  });
  return out;
}
export const rngFor = (seed: number) => rng(seed);
