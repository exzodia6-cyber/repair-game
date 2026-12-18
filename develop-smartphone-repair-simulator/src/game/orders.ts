// @ts-nocheck
// Логика мастерской 2.0: заказы, склад и резервы, доставка, течение времени
import { S, TS, OPEN, CLOSE, TAX, absNow, absAt, fmtAbs, rand, ri, pick, addMoney, addRep, invAdd, invKey, neededParts, buyPrice, fairPrice, toast, upg, accCap, ensureTraits } from './state';
import { PHONES, PART_TYPES, FAULTS, ACCS, custById, phoneById } from './data';

export const CATEGORY: any = { brio: 'Бюджетный', pixa: 'Бюджетный', orbit: 'Средний класс', tern: 'Защищённый', nova: 'Флагман' };
export const SUPS: any[] = [
  { id: 'opt', name: 'ТехноОпт', price: 0.97, normal: [120, 180], express: [35, 50], nfee: 90, efee: 380, note: 'дёшево, но небыстро' },
  { id: 'pro', name: 'ЗапчастьПро', price: 1.0, normal: [90, 150], express: [25, 40], nfee: 140, efee: 480, note: 'золотая середина' },
  { id: 'fast', name: 'БыстрыйКурьер', price: 1.08, normal: [60, 110], express: [15, 30], nfee: 200, efee: 620, note: 'дороже, зато скорее' },
];
const WEIGHT: any = { display: 1.5, camera: 1.2, battery: 1.1 };
const WMULT: any = { sun: 1, cloud: 1, rain: 1.15, storm: 1.35 };

// ---------- склад и резервы ----------
export function keyInfo(key: string) {
  if (key === 'mic') return { key, type: 'mic', model: null, name: 'Микрофон (универс.)', short: 'Микрофон' };
  const [m, t] = key.split(':'); const ph = phoneById(m); return { key, type: t, model: m, name: PART_TYPES[t][0] + ' ' + ph.name, short: PART_TYPES[t][0] };
}
export function keyPrice(key: string) { const i = keyInfo(key); return buyPrice(i.model || 'brio', i.type); }
export const jobKeys = (visit: any) => neededParts(visit.faults).map((t: string) => invKey(visit.model, t));
export const activeJobs = () => S.jobs.filter((j: any) => !j.closed);
export function reservedCount(key: string, except?: any) { return S.jobs.filter((j: any) => !j.closed && !j.fixed && j !== except && j.res && j.res[key]).length; }
export function freeCount(key: string) { return (S.inv[key] || 0) - reservedCount(key); }
export function incoming(key: string) { let n = 0; S.ships.forEach((s: any) => n += (s.items[key] || 0)); S.lobby.forEach((v: any) => { if (v.kind === 'courier') n += (v.items[key] || 0); }); return n; }
export function autoReserve() {
  activeJobs().filter((j: any) => !j.fixed).sort((a: any, b: any) => a.due - b.due).forEach((j: any) => {
    j.keys.forEach((k: string) => { if (!j.res[k] && !(j.noAuto && j.noAuto[k]) && freeCount(k) > 0) j.res[k] = true; });
  });
}
export function toggleRes(job: any, key: string) {
  if (job.fixed) return;
  if (job.res[key]) { delete job.res[key]; job.noAuto[key] = true; toast('Резерв снят: ' + keyInfo(key).short, 'info'); autoReserve(); return; }
  if (freeCount(key) > 0) { job.res[key] = true; delete job.noAuto[key]; toast('Деталь зарезервирована под заказ №' + job.no, 'good'); return; }
  const holders = S.jobs.filter((j: any) => !j.closed && !j.fixed && j !== job && j.res[key]);
  toast(holders.length ? 'Деталь занята заказом №' + holders[0].no + ' — снимите его резерв' : 'Нет свободной детали', 'bad');
}
export function jobState(job: any) {
  const now = absNow();
  if (job.closed) return { code: 'closed', label: 'Закрыт', col: '#888' };
  if (job.fixed) return job.notified ? { code: 'notified', label: 'Клиент уведомлён', col: '#6fe08a' } : { code: 'ready', label: 'Готов к выдаче', col: '#6fe08a' };
  const miss = job.keys.filter((k: string) => !job.res[k]);
  let base;
  if (!miss.length) base = job.delivered ? { code: 'delivered', label: 'Запчасть доставлена', col: '#c8f0a0' } : { code: 'can', label: 'Можно ремонтировать', col: '#c8f0a0' };
  else if (miss.some((k: string) => incoming(k) > 0)) base = { code: 'ordered', label: 'Запчасть заказана', col: '#6ad0ff' };
  else base = { code: 'need', label: 'Требуется запчасть', col: '#ffb060' };
  if (now > job.due) return { ...base, code: 'late', label: 'Просрочено', col: '#ff5a4a', parts: base };
  return base;
}
export function jobColor(job: any) {
  const s = jobState(job); if (s.code === 'late') return '#ff4a3a'; if (job.fixed) return '#4ade6a'; if (job.due - absNow() <= 30) return '#ffd23c';
  const b = s.parts || s; if (b.code === 'ordered') return '#4ac8ff'; return '#9a8e7c';
}
export const remaining = (job: any) => job.due - absNow();
export function sortedJobs(by: string) { const a = activeJobs().slice(); if (by === 'time') a.sort((x: any, y: any) => x.due - y.due); else a.sort((x: any, y: any) => x.no - y.no); return a; }

export function diagInfo(v: any) {
  const keys = jobKeys(v); const rows = keys.map((k: string) => { const i = keyInfo(k); return { ...i, price: keyPrice(k), free: freeCount(k), total: S.inv[k] || 0, inc: incoming(k) }; });
  let cost = 0, deliv = 0; rows.forEach((r: any) => { cost += r.price; if (r.free <= 0 && r.inc <= 0) deliv = 150; });
  return { rows, cost, deliv, est: cost + deliv, cat: CATEGORY[v.model], fair: fairPrice(v) };
}
export function profitEst(v: any, price: number) { const d = diagInfo(v); return Math.round(price - price * TAX - d.est); }

// ---------- создание и ремонт ----------
export function pickAtFor(due: number) { const d = Math.floor(due / 1440); return Math.min(due, d * 1440 + CLOSE - 10); }
export function createJob(visit: any, price: number, due: number) {
  const job: any = { id: 0, no: 0, visit, cust: visit.cust, name: visit.name, model: visit.model, faults: visit.faults, keys: jobKeys(visit), price, due, taken: absNow(), pickAt: pickAtFor(due), res: {}, noAuto: {}, fixed: false, closed: false, notified: false, partCost: 0, lateCount: 0, delivered: false, inLobby: false, seed: visit.seed };
  job.no = job.id = ++S.nextJob; S.jobs.push(job); autoReserve(); return job;
}
export function canQuick(job: any) { autoReserve(); return !job.fixed && job.keys.every((k: string) => job.res[k]); }
export function quickRepair(job: any) {
  if (!canQuick(job)) return false; let cost = 0;
  job.keys.forEach((k: string) => { invAdd(k, -1); delete job.res[k]; cost += keyPrice(k); });
  job.partCost = (job.partCost || 0) + cost; job.fixed = true; job.flawed = false; job.fixedAt = absNow(); job.method = 'quick'; autoReserve(); return true;
}
// ручной ремонт (bench.ts): доступность детали и учёт
export function canTakePart(job: any, key: string) { return (S.inv[key] || 0) > 0 && ((S.inv[key] || 0) - reservedCount(key, job) > 0); }
export function notePartUsed(job: any, key: string) { if (!job) return; if (job.res) delete job.res[key]; job.partCost = (job.partCost || 0) + keyPrice(key); }
export function refundPart(job: any, key: string) { if (job) job.partCost = Math.max(0, (job.partCost || 0) - keyPrice(key)); }
export function finishManual(job: any, result: any) {
  job.fixed = true; job.flawed = !result.fixed; job.wiped = !!result.wiped; job.mishaps = result.mishaps; job.fixedAt = absNow(); job.method = 'manual'; job.result = result; job.res = {}; autoReserve();
}
export function notifyOwner(job: any) {
  if (!job.fixed || job.notified) return false; job.notified = true; let t = absNow() + ri(20, 45);
  if (t % 1440 > CLOSE - 10) t = Math.floor(t / 1440 + 1) * 1440 + OPEN + ri(10, 40); job.pickAt = Math.min(job.pickAt, t); return true;
}
export function closeJob(job: any) { job.closed = true; job.inLobby = false; job.res = {}; autoReserve(); }

// ---------- согласование ----------
export function judge(v: any, price: number, due: number, tries: number) {
  ensureTraits(v);
  const fair = fairPrice(v), trust = (S.regs[v.cust] && S.regs[v.cust].trust) || 0, wait = due - absNow();
  const limit = Math.min(v.budget, fair * v.tol) * (1 + Math.min(3, trust) * 0.05) * (S.rep > 70 ? 1.08 : 1) * (1 + (wait <= 120 ? v.urg * 0.3 : 0));
  const r = price / limit, tr = wait / v.maxWait;
  if (r > 1.3 || tr > 1.6) return { kind: 'refuse', hard: r > 1.9 || tr > 2.5 || tries >= 2, r, tr };
  if (r <= 1 && tr <= 1) return { kind: 'ok', joy: r <= 0.85, r, tr };
  const out: any = { kind: 'counter', r, tr };
  if (r > 1) out.price = Math.max(50, Math.round(limit * (0.94 + 0.05 * v.hag) / 50) * 50);
  if (tr > 1) out.due = absNow() + Math.max(30, Math.round(v.maxWait / 30) * 30);
  return out;
}
export function rating(job: any) {
  const v = job.visit, fair = fairPrice(v), lateBy = absNow() - job.due; let st = 3 + (job.flawed ? -2 : 1);
  st += lateBy <= 0 ? (v.urg > 0.6 && job.fixedAt <= job.due - 15 ? 1 : 0.5) : (lateBy < 60 ? -1 : -2); st -= (job.lateCount || 0) * 0.5;
  st += job.price <= fair * 1.05 ? 0.5 : job.price > fair * 1.3 ? -1 : 0; if (job.compensated) st += 0.5; if (S.rep > 80) st += 0.3; if (job.noticed) st -= 2;
  return Math.max(1, Math.min(5, Math.round(st)));
}
export function payout(job: any) { const tax = Math.round(job.price * TAX); return { price: job.price, tax, cost: job.partCost || 0, profit: job.price - tax - (job.partCost || 0) }; }

// ---------- доставка ----------
export function quote(cart: any, express: boolean, supId: string) {
  const sup = SUPS.find(s => s.id === supId) || SUPS[1]; let parts = 0, kinds = 0, weight = 0;
  Object.keys(cart).forEach(k => { const q = cart[k]; if (!q) return; kinds++; if (k.startsWith('acc:')) { parts += ACCS.find(a => a.id === k.slice(4)).cost * q; weight += 0.4 * q; } else { parts += Math.round(keyPrice(k) * sup.price / 10) * 10 * q; weight += (WEIGHT[keyInfo(k).type] || 1) * q; } });
  const w = S.weather; let fee = (express ? sup.efee : sup.nfee) + Math.max(0, kinds - 1) * 35 + (weight > 3 ? 60 : 0); fee = Math.round(fee * WMULT[w] / 10) * 10;
  const rg = express ? sup.express : sup.normal; let mins = (rg[0] + rg[1]) / 2 + Math.max(0, kinds - 1) * (express ? 3 : 8);
  if (w === 'rain') mins += express ? 10 : 25; if (w === 'storm') mins += express ? 20 : 50; mins = Math.round(mins / 5) * 5;
  if (!kinds) { parts = 0; fee = 0; }
  return { parts, fee, total: parts + fee, mins, eta: absNow() + mins, sup, kinds };
}
export function placeShip(cart: any, express: boolean, supId: string) {
  const q = quote(cart, express, supId); if (!q.kinds) return null; if (S.money < q.total) return 'money';
  addMoney(-q.total, 'parts'); const w = S.weather; let extra = 0; if (w === 'rain' && Math.random() < 0.25) extra = ri(10, 25); if (w === 'storm' && Math.random() < 0.5) extra = ri(15, 40);
  const s = { id: 's' + Date.now() + ri(0, 999), items: { ...cart }, cost: q.total, express, sup: supId, eta: q.eta, extra: extra + ri(-3, 6), lateToast: false };
  Object.keys(s.items).forEach(k => { if (!s.items[k]) delete s.items[k]; }); S.ships.push(s); return s;
}
export function receiveShip(items: any) {
  Object.keys(items).forEach(k => { if (k.startsWith('acc:')) { const id = k.slice(4); S.acc[id] = Math.min(accCap(), (S.acc[id] || 0) + items[k]); } else { invAdd(k, items[k]); activeJobs().forEach((j: any) => { if (!j.fixed && j.keys.includes(k)) j.delivered = true; }); } });
  autoReserve();
}

// ---------- время ----------
export function nextVisit() { return S.lobby.length ? S.lobby[0] : null; }
function toLobby(v: any) { S.lobby.push({ ...v, arrived: absNow(), waitMax: Math.round(rand(80, 150) * ((v.pat || 80) / 80)) }); }
function step(): string | null {
  let stop: string | null = null; const now = absNow(); const mark = (r: string) => { if (!stop) stop = r; };
  if (S.stormAt && S.min >= S.stormAt && !S.stormDone) { S.stormDone = true; S.blackout = 25; mark('storm'); }
  while (S.open && S.queue.length && S.queue[0].at <= S.min && S.lobby.filter((v: any) => v.kind === 'repair' || v.kind === 'acc' || v.kind === 'event').length < 6) { const v = S.queue.shift(); toLobby(v); mark(v.kind === 'event' ? 'event' : 'customer'); }
  for (let i = S.ships.length - 1; i >= 0; i--) {
    const s = S.ships[i]; if (now >= s.eta && !s.lateToast && s.extra > 0 && now < s.eta + s.extra) { s.lateToast = true; toast('Курьер задерживается из-за ' + (S.weather === 'storm' ? 'грозы' : 'дождя'), 'bad'); }
    if (now >= s.eta + (s.extra || 0)) { S.ships.splice(i, 1); S.lobby.unshift({ kind: 'courier', cust: 'ev_courier', name: 'Курьер', items: s.items, sup: s.sup, cost: s.cost, seed: ri(1, 9999), arrived: now, waitMax: 9999 }); mark('delivery'); }
  }
  if (S.min < CLOSE - 5) S.jobs.forEach((j: any) => { if (!j.closed && !j.inLobby && now >= j.pickAt) { j.inLobby = true; S.lobby.push({ kind: j.fixed ? 'pickup' : 'late', job: j.no, cust: j.cust, name: j.name, seed: j.seed, arrived: now, waitMax: 9999 }); mark('return'); } });
  S.jobs.forEach((j: any) => { if (j.closed || j.fixed) return; const rem = j.due - now; if (rem <= 20 && rem > 0 && !j.warned) { j.warned = true; toast('Скоро срок: заказ №' + j.no + ' (' + Math.ceil(rem) + ' мин)', 'bad'); mark('due'); } if (rem <= 0 && !j.overToast) { j.overToast = true; toast('Заказ №' + j.no + ' просрочен!', 'bad'); mark('due'); } });
  for (let i = S.lobby.length - 1; i >= 0; i--) { const v = S.lobby[i]; if ((v.kind === 'repair' || v.kind === 'acc') && now - v.arrived > v.waitMax) { S.lobby.splice(i, 1); addRep(-0.5); toast(v.name + ' не дождался в очереди и ушёл', 'bad'); } }
  if (S.min >= CLOSE && !S.closeStop) { S.closeStop = true; mark('close'); }
  return stop;
}
// продвигает игровое время; возвращает причину остановки (для «До события»)
export function advance(dt: number, mul: number): string | null {
  let mins = dt * TS * mul, stop: string | null = null; if (S.min >= CLOSE) return null;
  while (mins > 1e-6 && !stop) { const dm = Math.min(mins, 0.5); mins -= dm; S.min = Math.min(CLOSE, S.min + dm); if (S.blackout > 0) S.blackout = Math.max(0, S.blackout - dm); stop = step(); if (S.min >= CLOSE) break; }
  return stop;
}
