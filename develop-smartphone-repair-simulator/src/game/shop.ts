// @ts-nocheck
// Сцена мастерской 2.0: приём клиента, диагностика, цена и срок, стеллаж заказов, быстрый ремонт, выдача, просрочки
import { trap, W, H, R, P, ell, rr, rro, line, circle, ring, shade, mix, text, wrap, panel, button, stars, inside, money, fmtTime } from './gfx';
import { S, upg, CLOSE, OPEN, pick, rand, ri, addMoney, addRep, fairPrice, toast, save, reviewFor, absNow, absAt, fmtAbs, fmtDur, TAX } from './state';
import { REG, NOTE, MON, PHSPOT, CAL, SHOW, SHELF, SIGN } from './world';
import { Actor, drawMini } from './customer';
import { A } from './audio';
import { ShopBase } from './shopbase';
import { CUSTOMERS, custById, EVENTS, QUESTS, phoneById, FAULTS, ACCS, PHONES, PART_TYPES, WEATHER_NAMES, WEEKDAYS } from './data';
import * as O from './orders';
import { drawClock, STOP_TEXT } from './clock';
import { drawPhoneOS, newPhoneUI } from './phoneos';

const DIAG = { x: 350, y: 298, w: 86, h: 46 };
const RACK = { x: 190, y: 56, w: 66, h: 190 };
const HOT: any[] = [['reg', REG], ['note', NOTE], ['mon', MON], ['shelf', SHELF], ['show', SHOW], ['cal', CAL], ['sign', SIGN], ['rack', RACK], ['diag', DIAG]];
const HNAME: any = { reg: 'Касса', note: 'Журнал заказов', mon: 'Компьютер: магазин запчастей', shelf: 'Склад запчастей', show: 'Витрина аксессуаров', cal: 'Календарь', sign: 'Вывеска: закрыть мастерскую', phone: 'Телефон клиента', rack: 'Стеллаж с принятыми телефонами', diag: 'Диагностический прибор' };
const EMO_FAULT: any = { crack: 'sad', screen: 'impatient', camera: 'sad', battery: 'impatient', port_bent: 'sad', port_cold: 'distrust', speaker: 'distrust', mic: 'impatient', water: 'surprise', dirt: 'distrust', flex: 'distrust', button: 'impatient', soft: 'sad' };
const SLOTS = 12;
const slotXY = (i: number) => ({ x: RACK.x + 3 + (i % 2) * 31, y: RACK.y + 6 + Math.floor(i / 2) * 30 });

export class Shop extends ShopBase {
  hits: any[] = []; neg: any = null; diag: any = null; slide: any = null; slideOut: any = null; slideIn: any = null; qr: any = null; pay: any = null; card: any = null; sortBy = 'no'; listOff = 0; rackPage = 0; phoneUI: any = null; phoneJob: any = null; firstDone = false; lookT = 0; inspect: any = null;
  constructor(game: any) { super(game); }
  blocked() { return !!(this.dlg || this.mode === 'deal' || this.pay || this.titleT > 2.5); }
  escClose() { if (this.phoneUI) { this.phoneUI = null; return true; } if (this.mode === 'deal') { this.mode = 'idle'; return true; } if (this.panelId) { this.panelId = ''; return true; } return false; }
  enter(a: any = {}) {
    this.world.rebuild(); this.panelId = this.panelId === 'orders' ? 'orders' : ''; this.closeConfirm = false; this.hits = [];
    if (a.newDay) { this.titleT = 3.5; this.cur = null; S.cur = null; this.dlg = null; this.mode = 'idle'; this.spawnCd = 1; this.panelId = ''; this.neg = null; this.pay = null; this.slide = this.slideOut = this.slideIn = this.qr = null; this.phoneUI = null; }
    if (a.resume) { this.cur = null; S.cur = null; this.dlg = null; this.mode = 'idle'; this.titleT = 3; this.spawnCd = 1; this.panelId = ''; }
    const rainy = S.weather === 'rain' || S.weather === 'storm'; A.setAmb(rainy ? (S.weather === 'storm' ? 0.9 : 0.6) : 0, 0.35);
    if (a.from === 'bench') { this.world.doorTarget = 0; if (a.job) { this.card = a.job; this.panelId = 'orders'; if (a.job.fixed && a.done) toast('Заказ №' + a.job.no + ': ручной ремонт завершён', 'good'); } }
    if (a.from === 'computer' && a.back) { this.card = a.back; this.panelId = 'orders'; }
  }
  // ---------- встреча по видам визитов ----------
  spawn(v: any) {
    this.orderNo++; let cust: any, look: any, voice = 400;
    if (v.kind === 'event') { const e = EVENTS.find(e => e.id === v.ev); cust = { id: 'ev', name: e.name, mood: 'neutral', pat: 100, greet: [''], voice: e.voice }; look = { ...e.look, id: 'ev' }; voice = e.voice; }
    else if (v.kind === 'courier') { const e = EVENTS.find(e => e.id === 'lucky'); cust = { id: 'ev', name: 'Курьер', mood: 'neutral', pat: 100, greet: [''], voice: 350 }; look = { ...e.look, id: 'ev' }; voice = 350; }
    else { cust = custById(v.cust); look = { ...cust.look, id: cust.id, eye: pick(['#4a3322', '#3a5a7a', '#4a6a3a', '#5a4a2a']) }; voice = cust.voice; }
    const actor = new Actor(look, v.seed || 1); actor.x = 590; actor.tx = 320; actor.walking = true; actor.alpha = 0; actor.alphaT = 1; actor.voice = voice;
    this.cur = { visit: v, cust, actor, phase: 'enter', id: this.orderNo, price: 0, tries: 0, accepted: false, done: false, t0: S.min, phoneOn: false, job: null, waitEmo() { const w = S.min - this.t0; return w > this.cust.pat * 0.7 ? 'impatient' : (w > this.cust.pat * 0.4 ? 'distrust' : 'neutral'); } };
    S.cur = this.cur; this.world.doorTarget = 1; A.sfx('door'); setTimeout(() => A.sfx('bell'), 120); this.dlg = null; this.mode = 'idle'; this.neg = null;
  }
  greet() {
    const c = this.cur, v = c.visit, cust = c.cust;
    const ln = (v.ret ? pick(['Это снова я! ', 'Здравствуйте, я к вам опять. ', 'Помните меня? ']) : '') + (v.quest ? '' : pick(cust.greet));
    this.talk(ln || cust.greet[0], { emo: v.ret ? 'joy' : this.emoBase(), choices: [this.ch('Здравствуйте! Что случилось?', () => this.problem()), this.ch('Слушаю вас.', () => this.problem()), this.ch('(молча кивнуть)', () => { c.silent = true; this.problem(); })] });
  }
  problem() {
    const c = this.cur, v = c.visit, m = phoneById(v.model); const fe = EMO_FAULT[v.faults[0]] || 'neutral';
    c.actor.phone = { hand: 'r', body: m.body, off: true, crack: v.faults[0] === 'crack' }; const txt = c.silent ? v.complaint + ' (вздох)' : v.complaint + ' Это ' + m.name + '.';
    this.talk(txt, { emo: v.quest ? 'sad' : fe, choices: [this.ch('Давайте телефон, посмотрим.', () => { this.dlg = null; c.actor.setEmo('neutral'); c.actor.speaking = false; this.slide = { t: 0, sx: c.actor.x + 40, sy: 200 }; A.sfx('put'); })] });
  }
  openDeal() {
    const c = this.cur, v = c.visit; this.mode = 'deal'; c.actor.speaking = false;
    if (!c.neg) { const fair = fairPrice(v); c.neg = { price: Math.round(fair / 50) * 50, due: Math.min(absAt(S.day, CLOSE), absNow() + 120), step: 30, note: '' }; if (c.neg.due <= absNow() + 15) c.neg.due = absNow() + 30; }
    this.neg = c.neg;
  }
  startDiag() { const c = this.cur; if (!c || c.phase !== 'placed' || this.diag) return; this.mode = 'diag'; this.diag = { t: 0 }; A.sfx('meter'); }
  // ---------- согласование ----------
  stepDue(dir: number) {
    const n = this.neg, now = absNow(), endDay = absAt(S.day, CLOSE), nxt = absAt(S.day + 1, OPEN + 120), nxtEnd = absAt(S.day + 1, CLOSE - 120);
    if (dir > 0) { if (n.due < endDay) n.due = Math.min(endDay, n.due + n.step); else if (n.due === endDay) n.due = nxt; else n.due = Math.min(nxtEnd, n.due + n.step); }
    else { if (n.due > nxt) n.due = Math.max(nxt, n.due - n.step); else if (n.due === nxt) n.due = endDay; else n.due = Math.max(now + 15, n.due - n.step); }
    if (n.due < now + 15) n.due = now + 15; if (n.due > endDay && n.due < nxt) n.due = endDay;
  }
  setDelta(m: number) { const n = this.neg; n.due = Math.min(absAt(S.day, CLOSE), absNow() + m); if (n.due < absNow() + 15) n.due = absNow() + 15; }
  submitDeal() {
    const c = this.cur, v = c.visit, n = this.neg, cust = c.cust; if (!v.diagnosed) return; this.mode = 'idle'; const j = O.judge(v, n.price, n.due, c.tries); c.tries++;
    if (j.kind === 'ok') { c.joyPrice = j.joy; this.accept(n.price, n.due, j.joy ? pick(['Недорого! Договорились.', 'Отлично, согласен!', 'Да, это приемлемо. Делайте!']) : pick(['Хорошо, ладно. Согласен.', 'Ну что же, делайте.', 'Вроде честно. По рукам.'])); return; }
    if (j.kind === 'counter') {
      const pr = j.price, du = j.due; let t = '';
      if (pr) t += pick(cust.haggle || ['Дорого!']) + ' Давайте ' + money(pr) + '. '; if (du) t += (pr ? 'И ' : 'Так долго я ждать не могу. ') + 'Мне нужно к ' + fmtAbs(du) + '.';
      this.talk(t.trim(), { emo: 'distrust', choices: [this.ch('Согласен на встречное' + (pr ? ' (' + money(pr) + ')' : '') + (du ? ' к ' + fmtAbs(du) : ''), () => { c.neg.price = pr || n.price; c.neg.due = du || n.due; this.accept(c.neg.price, c.neg.due, pick(['Вот и славно!', 'Спасибо, что пошли навстречу.'])); }), this.ch('Изменить предложение', () => { c.neg.note = 'Клиент хотел: ' + (pr ? money(pr) : '') + (du ? ' к ' + fmtAbs(du) : ''); this.openDeal(); }), this.ch('Отказать: условия не изменятся', () => this.refuse(true))] }); return;
    }
    if (j.hard || c.tries >= 3) { addRep(-1); this.talk(pick(['Вы с ума сошли?! Я ухожу!', 'За такие деньги и сроки? Никогда!', 'Это неуважение! До свидания.']), { emo: 'anger', next: () => this.leave('anger', 'Клиент ушёл: условия не устроили') }); return; }
    this.talk(j.r > 1.3 ? pick(['Что?! Это слишком дорого!', 'Вы шутите? Назовите нормальную цену.']) : pick(['Так долго? Нет, мне нужно гораздо раньше.', 'Через столько я не вернусь. Раньше!']), { emo: 'anger', next: () => this.openDeal() });
  }
  accept(p: number, due: number, ln: string) {
    const c = this.cur; c.price = p; c.accepted = true; c.done = true; const job = O.createJob(c.visit, p, due); c.job = job; A.sfx('paper');
    this.talk(ln + ' Заберу ' + fmtAbs(due) + '.', { emo: c.joyPrice ? 'joy' : 'neutral', next: () => { this.dlg = null; c.actor.setEmo('neutral'); c.actor.speaking = false; c.phoneOn = false; this.slideOut = { t: 0, job }; A.sfx('put'); const miss = job.keys.filter((k: string) => !job.res[k]); if (miss.length && S.tut) toast('Нет детали: откройте карточку заказа на стеллаже', 'info'); } });
    save();
  }
  refuse(byPrice = false) {
    const c = this.cur; if (!byPrice) addRep(-0.5); this.mode = 'idle';
    this.talk(byPrice ? pick(['Ну и ладно, поищу другого мастера.', 'Жаль. До свидания.']) : pick(['Жаль... Попробую в другом месте.', 'Понимаю. Спасибо за честность.']), { emo: byPrice ? 'anger' : 'sad', next: () => { c.phoneOn = false; c.actor.phone = null; this.leave(byPrice ? 'anger' : 'sad'); } });
  }
  // ---------- быстрый ремонт ----------
  runQuick(job: any, after?: any) {
    if (this.qr) return; if (!O.quickRepair(job)) { toast('Не хватает свободных деталей', 'bad'); A.sfx('error'); return; }
    this.qr = { job, t: 0, after, parts: O.jobKeys(job.visit).map((k: string) => O.keyInfo(k).short), st: 0 }; A.sfx('put'); save();
  }
  drawQuick(c: any) {
    const q = this.qr, t = q.t, m = phoneById(q.job.model); R(c, 'rgba(6,4,2,.72)', 0, 0, W, H);
    const mx0 = 190, my0 = 70; rr(c, mx0 - 2, my0 - 2, 264, 224, 6, '#0a0f0a'); rr(c, mx0, my0, 260, 220, 5, '#2f5a42'); for (let i = 0; i < 13; i++) R(c, 'rgba(255,255,255,.07)', mx0 + 10 + i * 20, my0 + 6, 1, 208); for (let i = 0; i < 10; i++) R(c, 'rgba(255,255,255,.07)', mx0 + 6, my0 + 10 + i * 20, 248, 1);
    const ease = (a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a))); const pw = 80, ph = 150, cx = mx0 + 130, cy = my0 + 112;
    const slide = ease(0, 0.16), open = ease(0.16, 0.34), out = ease(0.34, 0.56), inn = ease(0.56, 0.76), close = ease(0.76, 0.9), on = ease(0.9, 1);
    const px = cx + (1 - slide) * -170 - pw / 2, py = cy - ph / 2 + (1 - slide) * 20; R(c, 'rgba(0,0,0,.4)', px + 4, py + 6, pw, ph); rr(c, px - 1, py - 1, pw + 2, ph + 2, 11, '#000'); rr(c, px, py, pw, ph, 10, m.body);
    const opened = open * (1 - close);
    if (opened > 0.02 || (t > 0.16 && t < 0.9)) { rr(c, px + 4, py + 5, pw - 8, ph - 10, 6, '#1c1e24'); rr(c, px + 8, py + 9, pw - 16, 38, 3, m.pcb || '#2f7a4c'); for (let i = 0; i < 5; i++) R(c, '#c8c0a0', px + 12 + i * 12, py + 14, 6, 4); rr(c, px + 8, py + 54, pw - 16, 64, 3, '#8a8f98'); R(c, '#6a6f78', px + 12, py + 60, pw - 24, 3); text(c, q.parts[0] ? q.parts[0].slice(0, 8) : 'плата', px + pw / 2, py + 84, '#222', { align: 'center', shadow: 0 }); }
    // задняя крышка поднимается и возвращается
    const cover = (1 - close) * open * (t < 0.76 ? 1 : 1); if (t < 0.9) { const k = t < 0.76 ? open : 1 - close; const ox = k * 62, oy = -k * 30; c.globalAlpha = 1 - 0.4 * k; rr(c, px + ox, py + oy, pw, ph, 10, shade(m.body, 0.12)); R(c, shade(m.body, 0.3), px + ox + 8, py + oy + 3, pw - 16, 1); circle(c, px + ox + 20, py + oy + 18, 8, '#14161a'); circle(c, px + ox + 20, py + oy + 18, 4, '#2a3a7a'); c.globalAlpha = 1; }
    // старая деталь уходит влево, новая приходит справа
    if (t >= 0.34 && t < 0.56) { const ox = -out * 95, oy = -out * 12; c.globalAlpha = 1 - out * 0.7; rr(c, px + 8 + ox, py + 54 + oy, pw - 16, 64, 3, '#b05a4a'); text(c, 'СТАРАЯ', px + pw / 2 + ox, py + 80 + oy, '#fff', { align: 'center', shadow: 0 }); c.globalAlpha = 1; }
    if (t >= 0.56 && t < 0.78) { const ox = (1 - inn) * 110; rr(c, px + 8 + ox, py + 54, pw - 16, 64, 3, '#5aaa6a'); text(c, 'НОВАЯ', px + pw / 2 + ox, py + 80, '#fff', { align: 'center', shadow: 0 }); }
    if (t >= 0.78 && t < 0.9) { rr(c, px + 8, py + 54, pw - 16, 64, 3, '#5aaa6a'); }
    // инструмент
    if (t > 0.3 && t < 0.8) { const ang = Math.sin(t * 30) * 4; line(c, px + pw + 20, py + 30 + ang, px + pw - 6, py + 60 + ang, '#c8cdd4', 3); line(c, px + pw + 20, py + 30 + ang, px + pw + 40, py + 8 + ang, '#c8402a', 5); }
    // экран включается
    if (t >= 0.9) { rr(c, px + 4, py + 5, pw - 8, ph - 10, 6, '#0a0c12'); const g = ease(0.9, 1); c.globalAlpha = g; for (let i = 0; i < ph - 14; i += 4) R(c, mix(m.wall[0], m.wall[1], i / ph), px + 6, py + 7 + i, pw - 12, 4); text(c, fmtTime(S.min), px + pw / 2, py + 40, '#fff', { align: 'center' }); text(c, 'ГОТОВО', px + pw / 2, py + 100, '#9aff9a', { align: 'center' }); c.globalAlpha = 1; }
    const cap = t < 0.16 ? 'Кладём телефон на коврик…' : t < 0.34 ? 'Открываем корпус…' : t < 0.56 ? 'Извлекаем деталь…' : t < 0.76 ? 'Устанавливаем новую…' : t < 0.9 ? 'Собираем…' : 'Включаем экран!';
    text(c, 'БЫСТРЫЙ РЕМОНТ · заказ №' + q.job.no, 320, 50, '#ffd23c', { align: 'center' }); text(c, cap, 320, 302, '#f4ead5', { align: 'center' }); R(c, '#0a0806', 220, 320, 200, 6); R(c, '#6fe08a', 221, 321, 198 * t, 4);
  }
  // ---------- выдача ----------
  startHandover(job: any) { const c = this.cur; c.job = job; c.phase = 'handover'; this.dlg = null; const i = this.slotIdx(job); this.slideIn = { t: 0, job, from: slotXY(Math.max(0, i) % SLOTS) }; A.sfx('put'); }
  greetPickup() {
    const c = this.cur, v = c.visit, job = S.jobs.find((j: any) => j.no === v.job); if (!job || job.closed) { this.leave(); return; } c.job = job;
    if (!job.fixed) { this.greetLate(); return; }
    this.talk(pick(['Здравствуйте! Я за телефоном.', 'Добрый день, я забрать телефон. Готов?', 'Привет! Что там с моим телефоном?']) + ' Заказ №' + job.no + '.', { emo: 'joy', choices: [this.ch('Конечно! Вот ваш телефон.', () => { this.dlg = null; this.startHandover(job); })] });
  }
  afterSlideIn() {
    const c = this.cur, job = c.job; c.phoneOn = true; c.phase = 'inspect'; this.inspect = { t: 0 }; c.actor.setEmo('neutral'); A.sfx('beep', 520);
  }
  finishInspect() {
    const c = this.cur, job = c.job, v = job.visit; this.inspect = null;
    if (v.photos && job.wiped) { this.talk('Где мои фотографии?! Вы стёрли ВСЁ?!', { emo: 'anger', next: () => { addRep(-6); this.review(1, 'Стёрли все данные. Ужас!'); this.closeHand(true); } }); return; }
    if (job.flawed && !job.excused) {
      this.talk('Постойте... Он всё ещё не работает как надо!', { emo: 'anger', choices: [this.ch('Верну деньги, простите', () => { addRep(-2); this.review(2, 'Не смогли починить, но вернули деньги.'); this.closeHand(true); }), this.ch('Дайте ещё один шанс', () => { job.fixed = false; job.flawed = false; job.due = absNow() + 120; job.pickAt = O.pickAtFor(job.due); job.inLobby = false; job.notified = false; job.lateCount++; c.phoneOn = false; this.slideOut = { t: 0, job, quiet: true }; c.actor.setEmo('impatient'); }), this.ch('Так и должно быть (обмануть)', () => { if (Math.random() < 0.25) { this.talk('Ну... Ладно, поверю.', { emo: 'distrust', next: () => { job.excused = true; job.cheated = true; this.finishInspect(); } }); } else { addRep(-4); this.talk('Вы меня за дурака держите?!', { emo: 'anger', next: () => { this.review(1, 'Обманщики! Не советую.'); this.closeHand(true); } }); } })] }); return;
    }
    const p = O.payout(job); c.actor.setEmo('joy'); this.pay = { job, p };
  }
  closeHand(noPay = false) { const c = this.cur, job = c.job; O.closeJob(job); job.inLobby = false; c.phoneOn = false; c.actor.phone = null; this.finishCust(noPay); }
  settle() {
    const c = this.cur, job = this.pay.job, p = this.pay.p, v = job.visit; this.pay = null;
    addMoney(p.price); addMoney(-p.tax, 'tax'); S.log.repairs++; S.stats.repairs++; S.stats.earned += p.profit; A.sfx('cash'); this.flash = 0.6;
    for (let i = 0; i < 4; i++) this.bills.push({ t: -i * 0.12, sx: c.actor.x + 40, sy: 230, ex: 70 + i * 3, ey: 300 });
    c.phoneOn = false; if (job.snooped) { S.priv.snoop += 0.5; if (Math.random() < 0.3) { job.noticed = true; S.priv.snoop += 0.5; } } else { S.priv.respect++; }
    let st = O.rating(job); if (job.cheated) st = Math.min(st, 3);
    let tip = 0; if (st >= 4 && Math.random() < 0.55 + (S.regs[c.cust.id] ? 0.1 : 0) + (job.reminded ? 0.3 : 0)) tip = Math.round(p.price * rand(0.05, 0.2) / 10) * 10 * (c.cust.mood === 'rich' ? 2 : 1);
    if (job.reminded) { tip += 200; addRep(1); }
    const q = v.quest ? QUESTS.find(q => q.id === v.quest) : null; O.closeJob(job);
    const after = () => {
      if (tip) { addMoney(tip, 'tip'); A.sfx('coin'); toast('Чаевые: ' + money(tip), 'good'); }
      this.review(st, null); addRep((st - 3) * 1.2 + (v.ret ? 0.5 : 0) + (job.snooped ? 0 : 0.3) - (job.lateCount ? 0.5 : 0));
      if (st >= 4) { const r = S.regs[c.cust.id] = S.regs[c.cust.id] || { trust: 0 }; r.trust = Math.min(5, r.trust + 1); } else if (st <= 2 && S.regs[c.cust.id]) S.regs[c.cust.id].trust = 0;
      const upsell = () => { if (job.noticed) { this.talk('Постойте... а почему экран был разблокирован? Вы смотрели мой телефон?!', { emo: 'anger', next: () => { addRep(-3); toast('Вас заподозрили в слежке: репутация -3', 'bad'); this.upsell(1); } }); } else this.upsell(st); };
      if (q) { S.doneQ[q.id] = 'done'; addRep(q.rep); toast('Задание выполнено: ' + q.title, 'good'); this.talk(q.done, { emo: 'joy', next: upsell }); }
      else this.talk(st >= 4 ? pick(c.cust.thanks || ['Спасибо!']) : pick(c.cust.angry || ['Ну, ладно.']), { emo: st >= 4 ? 'joy' : (st === 3 ? 'neutral' : 'anger'), next: upsell });
    };
    this.talk('Вот деньги, ' + money(p.price) + '.', { emo: 'neutral', next: after }); save();
  }
  // ---------- просрочка ----------
  greetLate() {
    const c = this.cur, job = c.job || S.jobs.find((j: any) => j.no === c.visit.job); if (!job || job.closed) { this.leave(); return; } c.job = job; c.phase = 'late';
    if (job.fixed) { this.greetPickup(); return; } job.lateCount++; addRep(-1);
    const ch: any[] = [];
    if (O.canQuick(job)) ch.push(this.ch('Минуту, починю прямо сейчас!', () => { this.dlg = null; this.runQuick(job, () => { c.job = job; this.talk('Ну, хотя бы так.', { emo: 'distrust', next: () => this.startHandover(job) }); }); }));
    ch.push(this.ch('Попросить ещё час', () => this.lateResolve(job, 'time')), this.ch('Предложить скидку 15%', () => this.lateResolve(job, 'disc')), this.ch('Компенсация 500р', () => this.lateResolve(job, 'comp')), this.ch('Вернуть без ремонта', () => this.lateResolve(job, 'ret')), this.ch('Перенести на завтра', () => this.lateResolve(job, 'move')));
    this.talk(pick(c.cust.angry || ['Вы обещали!']) + ' Заказ №' + job.no + ' был обещан к ' + fmtAbs(job.due) + '.', { emo: 'anger', choices: ch });
  }
  lateResolve(job: any, kind: string) {
    const c = this.cur, v = job.visit, trust = (S.regs[job.cust] && S.regs[job.cust].trust) || 0; const pr = 0.55 - v.urg * 0.35 + trust * 0.05 + (S.rep > 70 ? 0.1 : 0);
    const ok = (due: number, ln: string, emo = 'neutral') => { job.due = due; job.pickAt = O.pickAtFor(due); job.inLobby = false; job.warned = false; job.overToast = false; this.talk(ln, { emo, next: () => { c.phoneOn = false; this.finishCust(); } }); save(); };
    if (kind === 'time') { if (Math.random() < pr + 0.2) ok(absNow() + 60, pick(['Ладно, час подожду. Но не больше!', 'Хорошо. Но это в последний раз.'])); else { addRep(-1); ok(absNow() + 30, 'Полчаса. Ни минутой больше!', 'anger'); } }
    if (kind === 'disc') { job.price = Math.max(100, Math.round(job.price * 0.85 / 50) * 50); ok(absNow() + 90, 'Скидка — другое дело. Жду через полтора часа. Новая цена: ' + money(job.price), 'joy'); }
    if (kind === 'comp') { addMoney(-500); S.log.fines += 500; job.compensated = true; A.sfx('coin'); ok(absNow() + 120, 'Спасибо за честность. Подожду пару часов.', 'joy'); }
    if (kind === 'ret') { addRep(-2); this.review(2, 'Не успели, вернули телефон без ремонта.'); O.closeJob(job); this.talk('Ладно. Заберу телефон так.', { emo: 'sad', next: () => { c.phoneOn = false; this.finishCust(true); } }); save(); }
    if (kind === 'move') { if (v.urg < 0.7 || Math.random() < 0.3) { const d = absAt(S.day + 1, OPEN + 180); ok(d, 'Хорошо, зайду завтра в ' + fmtAbs(d).replace('завтра ', '') + '.'); } else { this.talk('Нет! Мне нужен телефон СЕГОДНЯ!', { emo: 'anger', next: () => this.greetLate2(job) }); } }
  }
  greetLate2(job: any) { const c = this.cur; const ch: any[] = [this.ch('Попросить ещё час', () => this.lateResolve(job, 'time')), this.ch('Скидка 15%', () => this.lateResolve(job, 'disc')), this.ch('Компенсация 500р', () => this.lateResolve(job, 'comp')), this.ch('Вернуть без ремонта', () => this.lateResolve(job, 'ret'))]; this.talk('Так что вы предлагаете?', { emo: 'anger', choices: ch }); }
  greetCourier() {
    const c = this.cur, v = c.visit, n = Object.values(v.items).reduce((a: number, b: number) => a + b, 0);
    const weather = S.weather === 'rain' || S.weather === 'storm' ? 'Простите за задержку, на улице такое творится! ' : '';
    this.talk(weather + 'Курьер. Ваша коробка: ' + n + ' шт. Принимайте.', { emo: 'neutral', choices: [this.ch('Принять коробку', () => { O.receiveShip(v.items); A.sfx('put'); toast('Детали на складе: ' + n + ' шт.', 'good'); c.done = true; this.talk('Хорошего дня! Оценку поставьте, пожалуйста.', { emo: 'joy', next: () => this.finishCust() }); })] });
  }
  finishCust(noPay = false) { const c = this.cur; c.done = true; c.job && (c.job.inLobby = false); this.leave(c.actor.emo === 'anger' ? 'anger' : 'joy'); S.tut = S.day === 1 ? S.tut : false; save(); }
  // ---------- вспомогательное ----------
  slotIdx(job: any) { const a = S.jobs.filter((j: any) => !j.closed || j === job); return a.indexOf(job); }
  hb(c: any, x: number, y: number, w: number, h: number, label: string, f: any, o: any = {}) { const hv = inside(this.mx, this.my, x, y, w, h) && !o.disabled; button(c, x, y, w, h, label, hv, o); if (!o.disabled) this.hits.push({ x, y, w, h, f: () => { A.sfx('click'); f(); } }); }
  hot(x: number, y: number) {
    const c = this.cur; if (c && c.phoneOn && !this.slide && inside(x, y, PHSPOT.x - 16, PHSPOT.y - 24, 34, 54)) return 'phone';
    for (const [id, r] of HOT) if (inside(x, y, r.x, r.y, r.w, r.h)) return id; return null;
  }
  lookOf(v: any) { if (v.kind === 'courier') return EVENTS.find(e => e.id === 'lucky').look; if (v.kind === 'event') return EVENTS.find(e => e.id === v.ev).look; const cu = custById(v.cust); return cu ? cu.look : { skin: '#e0b090', shirt: 'tee', sc: '#777', hc: '#333' }; }
  onTime(r: string) {
    if (STOP_TEXT[r]) toast(STOP_TEXT[r], r === 'due' || r === 'storm' ? 'bad' : 'info');
    if (r === 'storm') { A.sfx('thunder'); this.world.lightning = 1; toast('Отключили свет! Работаем при свечах...', 'bad'); }
    if (r === 'customer' || r === 'return' || r === 'event') { A.sfx('bell'); } if (r === 'delivery') { A.sfx('bell'); this.world.doorTarget = 1; this.delivT = 2; }
  }
  // ---------- обновление ----------
  update(dt: number) {
    this.t += dt; this.mx = this.game.mx; this.my = this.game.my; const w = this.world; w.update(dt);
    if (this.titleT > 0) this.titleT -= dt;
    this.flash = Math.max(0, this.flash - dt); this.bills.forEach(b => b.t += dt * 1.5); this.bills = this.bills.filter(b => b.t < 1);
    if (this.delivT > 0) { this.delivT -= dt; if (this.delivT <= 0 && !this.cur) w.doorTarget = 0; }
    if (this.qr) { this.qr.t += dt / 1.7; if (this.qr.t >= 1) { const q = this.qr; this.qr = null; A.sfx('good'); toast('Заказ №' + q.job.no + ' отремонтирован', 'good'); q.after && q.after(); } else if (this.qr.t > 0.34 && this.qr.st < 1) { this.qr.st = 1; A.sfx('click'); } else if (this.qr.t > 0.7 && this.qr.st < 2) { this.qr.st = 2; A.sfx('put'); } }
    if (this.diag) { this.diag.t += dt / 1.5; if (this.diag.t >= 1) { this.diag = null; this.cur.visit.diagnosed = true; A.sfx('good'); this.openDeal(); } }
    if (this.slideOut) { this.slideOut.t += dt * 2; if (this.slideOut.t >= 1) { const s = this.slideOut; this.slideOut = null; A.sfx('put'); if (!s.quiet) this.finishCust(); else { this.finishCust(); } } }
    if (this.slideIn) { this.slideIn.t += dt * 2.2; if (this.slideIn.t >= 1) { this.slideIn = null; this.afterSlideIn(); } }
    if (this.inspect) { this.inspect.t += dt; if (this.inspect.t > 1.3 && !this.dlg) this.finishInspect(); }
    const c = this.cur;
    if (!c) {
      if (!this.delivT) w.doorTarget = 0; this.spawnCd -= dt;
      if (!S.open) { S.queue = []; S.lobby = S.lobby.filter((v: any) => v.kind === 'courier' || v.kind === 'pickup' || v.kind === 'late'); }
      const nx = S.lobby[0];
      if (nx && this.spawnCd <= 0 && !this.blocked() && !this.phoneUI && !this.qr && this.titleT < 2 && (S.min < CLOSE - 5 || nx.kind === 'courier')) { S.lobby.shift(); this.spawn(nx); }
      if ((S.min >= CLOSE || !S.open) && !c && this.titleT <= 0 && !this.qr) { S.lobby.filter((v: any) => v.kind === 'courier').forEach((v: any) => { O.receiveShip(v.items); toast('Курьер оставил коробку на складе', 'good'); }); S.lobby = []; S.jobs.forEach((j: any) => { j.inLobby = false; }); this.game.go('report'); }
      return;
    }
    const a = c.actor; a.update(dt);
    if (a.walking) { this.stepT -= dt; if (this.stepT < 0) { A.sfx('step'); this.stepT = 0.28; } }
    if (this.dlg) { const d = this.dlg; if (d.n < d.text.length) { d.acc += dt * 42; while (d.acc >= 1 && d.n < d.text.length) { d.n++; d.acc--; if (d.n % 2 === 0 && d.text[d.n - 1] !== ' ') A.sfx('blip', (c.actor.voice || 400) + Math.random() * 60); } a.speaking = d.n < d.text.length; } else a.speaking = false; }
    else if (c.phase !== 'enter') a.speaking = false;
    if (c.phase === 'enter') { if (a.x < 560 && w.doorTarget > 0.5) w.doorTarget = 0; if (!a.walking) { c.phase = 'greet'; const e = this.emoBase(); a.setEmo(e); const k = c.visit.kind; if (k === 'event') this.startEvent(c); else if (k === 'acc') this.startAcc(c); else if (k === 'courier') this.greetCourier(); else if (k === 'pickup') this.greetPickup(); else if (k === 'late') this.greetLate(); else this.greet(); } }
    if (c.phase === 'leaving') { if (a.x > 540) { w.doorTarget = 1; a.alphaT = 0; } if (a.alpha < 0.05 && a.x > 540) { this.cur = null; S.cur = null; w.doorTarget = 0; this.spawnCd = 0.8 + Math.random() * 1.2; save(); } }
    if (this.slide) { this.slide.t += dt * 1.8; if (this.slide.t >= 1) { this.slide = null; c.phoneOn = true; c.phase = 'placed'; A.sfx('put'); c.actor.phone = null; this.openDeal(); } }
  }
  // ---------- ввод ----------
  onDown(x: number, y: number, btn: number) {
    if (this.titleT > 1.5) return;
    for (let i = this.hits.length - 1; i >= 0; i--) { const h = this.hits[i]; if (inside(x, y, h.x, h.y, h.w, h.h)) { h.f(); return; } }
    if (this.phoneUI || this.qr || this.pay || this.diag || this.slideIn || this.slideOut) return;
    if (this.closeConfirm) return;
    if (this.panelId) { return; }
    const d = this.dlg; if (d) { if (d.n < d.text.length) { d.n = d.text.length; return; } if (d.choices) return; if (d.next) { const f = d.next; this.dlg = null; A.sfx('tick'); f(); } else { this.dlg = null; } return; }
    if (this.mode === 'deal') return;
    const h = this.hot(x, y); if (!h) return; A.sfx('click');
    if (h === 'mon') { this.game.go('computer'); return; }
    if (h === 'phone') { const c = this.cur; if (c && c.phase === 'placed') { if (!c.visit.diagnosed) this.startDiag(); else this.openDeal(); } return; }
    if (h === 'diag') { const c = this.cur; if (c && c.phase === 'placed') { if (!c.visit.diagnosed) this.startDiag(); else this.openDeal(); } else toast('Положите телефон клиента на прилавок', 'info'); return; }
    if (h === 'sign') { this.closeConfirm = true; return; }
    if (h === 'rack') { const rx = Math.floor((x - RACK.x - 3) / 31), ry = Math.floor((y - RACK.y - 6) / 30); const idx = ry * 2 + rx + this.rackPage * SLOTS; const list = S.jobs.filter((j: any) => !j.closed); if (rx >= 0 && rx < 2 && ry >= 0 && list[idx]) { this.card = list[idx]; this.panelId = 'orders'; } else { this.card = this.card && !this.card.closed ? this.card : list[0] || null; this.panelId = 'orders'; } return; }
    if (h === 'note') { this.card = this.card && !this.card.closed ? this.card : S.jobs.find((j: any) => !j.closed) || null; this.panelId = 'orders'; return; }
    this.panelId = h;
  }
  onKey(k: string) { if (k === 'escape') this.escClose(); }
  // ---------- рисование ----------
  draw(c: any) {
    this.hits = []; const w = this.world; w.drawBack(c); this.drawRack(c); this.drawLobby(c);
    const cu = this.cur; if (cu) cu.actor.draw(c);
    const pm = (cu && cu.visit.model) ? phoneById(cu.visit.model) : null;
    if (this.slide && cu) { const s = this.slide, t = Math.min(1, s.t), x = s.sx + (PHSPOT.x - s.sx) * t, y = s.sy + (PHSPOT.y - s.sy) * t - Math.sin(t * Math.PI) * 20; drawMini(c, x - 14, y - 26, 28, 54, pm.body, { off: true, crack: cu.visit.faults[0] === 'crack', seed: cu.visit.seed }); }
    w.drawCounterBase(c); this.drawItems(c); this.drawDiag(c);
    if (cu && cu.phoneOn && !this.slide && pm && !this.diag) { const job = cu.job; const bad = job ? !job.fixed : true; R(c, 'rgba(0,0,0,.35)', PHSPOT.x - 12, PHSPOT.y - 20, 32, 56); drawMini(c, PHSPOT.x - 14, PHSPOT.y - 26, 28, 54, pm.body, { off: !(job && job.fixed), crack: cu.visit.faults[0] === 'crack' && bad, seed: cu.visit.seed }); if (this.hot(this.mx, this.my) === 'phone') ring(c, PHSPOT.x, PHSPOT.y, 30, '#ffe2a0'); }
    if (this.diag && pm) { const d = this.diag, k = Math.min(1, d.t); drawMini(c, DIAG.x + DIAG.w / 2 - 12, DIAG.y - 20 - Math.sin(Math.min(1, k * 6) * Math.PI / 2) * 6, 24, 44, pm.body, { off: false, seed: 3 }); const sy = DIAG.y - 18 + (0.5 + 0.5 * Math.sin(d.t * 16)) * 42; R(c, 'rgba(120,255,180,.85)', DIAG.x + 8, sy, DIAG.w - 16, 2); R(c, 'rgba(120,255,180,.15)', DIAG.x + 12, DIAG.y - 20, DIAG.w - 24, 44); }
    if (this.slideOut) { const s = this.slideOut, t = Math.min(1, s.t), i = Math.max(0, this.slotIdx(s.job)) % SLOTS, p = slotXY(i); const x = PHSPOT.x + (p.x + 10 - PHSPOT.x) * t, y = PHSPOT.y + (p.y + 14 - PHSPOT.y) * t - Math.sin(t * Math.PI) * 24; const sc = 1 - 0.55 * t; drawMini(c, x - 14 * sc, y - 26 * sc, 28 * sc, 54 * sc, phoneById(s.job.model).body, { off: true, seed: 3 }); }
    if (this.slideIn) { const s = this.slideIn, t = Math.min(1, s.t), p = s.from; const x = (p.x + 10) + (PHSPOT.x - p.x - 10) * t, y = (p.y + 14) + (PHSPOT.y - p.y - 14) * t - Math.sin(t * Math.PI) * 24; const sc = 0.45 + 0.55 * t; drawMini(c, x - 14 * sc, y - 26 * sc, 28 * sc, 54 * sc, phoneById(s.job.model).body, { off: false, seed: 3 }); }
    this.bills.forEach(b => { if (b.t < 0) return; const t = b.t, x = b.sx + (b.ex - b.sx) * t, y = b.sy + (b.ey - b.sy) * t - Math.sin(t * Math.PI) * 30; R(c, '#2a4a2a', x - 7, y - 3, 15, 8); R(c, '#6a9a5a', x - 6, y - 2, 13, 6); R(c, '#3a6a3a', x - 1, y - 1, 3, 4); });
    w.light(c);
    this.drawHud(c); this.drawDlg(c);
    if (this.mode === 'deal' && cu) this.drawDeal(c);
    if (this.pay) this.drawPay(c);
    if (this.qr) this.drawQuick(c);
    if (this.titleT > 0) { const al = Math.min(1, this.titleT); R(c, 'rgba(8,6,4,' + 0.8 * Math.min(1, this.titleT / 1.5) + ')', 0, 0, W, H); c.globalAlpha = al; text(c, 'ДЕНЬ ' + S.day, 320, 130, '#ffd23c', { align: 'center', outline: '#000' }); text(c, WEEKDAYS[(S.day - 1) % 7] + ' · ' + WEATHER_NAMES[S.weather], 320, 150, '#f4ead5', { align: 'center' }); text(c, 'Мастерская открывается в 09:00', 320, 172, '#b8a888', { align: 'center', shadow: 0 }); c.globalAlpha = 1; }
    if (this.panelId) this.drawPanel(c);
    if (this.phoneUI) drawPhoneOS(c, this.phoneJob, this.phoneUI, this.hits, this.mx, this.my, { close: (resp: boolean) => { this.phoneUI = null; }, apply: (fx: any, job: any) => this.phoneFx(fx, job) });
    if (this.closeConfirm) { R(c, 'rgba(0,0,0,.6)', 0, 0, W, H); panel(c, 170, 130, 300, 90); text(c, 'Закрыть мастерскую на сегодня?', 320, 144, '#fff', { align: 'center' }); text(c, 'Незавершённые заказы останутся.', 320, 160, '#b8a888', { align: 'center', shadow: 0 }); this.hb(c, 200, 190, 110, 20, 'Закрыть', () => { this.closeConfirm = false; S.open = false; S.ff = false; S.queue = []; }, { col: '#6a3a3a' }); this.hb(c, 330, 190, 110, 20, 'Отмена', () => { this.closeConfirm = false; }); }
    if (S.blackout > 0) R(c, 'rgba(0,0,10,.25)', 0, 0, W, H);
    if (this.flash > 0) R(c, 'rgba(255,240,180,' + this.flash * 0.3 + ')', 0, 0, W, H);
  }
  phoneFx(fx: any, job: any) {
    if (fx.rep) { addRep(fx.rep); toast('Репутация ' + (fx.rep > 0 ? '+' : '') + fx.rep, fx.rep > 0 ? 'good' : 'bad'); }
    if (fx.money) { addMoney(fx.money); A.sfx('coin'); toast('+' + money(fx.money), 'good'); }
    if (fx.flag) { S.flags[fx.flag] = 1; job.reminded = true; }
    if (fx.priv === 'respect') S.priv.respect++; if (fx.priv === 'snoop') { S.priv.snoop++; job.snooped = true; }
    A.sfx('click'); save();
  }
  drawRack(c: any) {
    const R0 = RACK; R(c, 'rgba(0,0,0,.35)', R0.x + 4, R0.y + 4, R0.w, R0.h); rr(c, R0.x, R0.y, R0.w, R0.h, 3, '#1c140c'); rr(c, R0.x + 1, R0.y + 1, R0.w - 2, R0.h - 2, 2, '#4a3828');
    const list = S.jobs.filter((j: any) => !j.closed); const page = Math.min(this.rackPage, Math.max(0, Math.ceil(list.length / SLOTS) - 1)); this.rackPage = page;
    for (let i = 0; i < SLOTS; i++) {
      const p = slotXY(i), job = list[i + page * SLOTS]; R(c, '#2a1c10', p.x, p.y, 29, 28); R(c, '#14100a', p.x + 1, p.y + 1, 27, 26); R(c, '#6a5238', p.x, p.y + 27, 29, 2);
      if (job && !(this.slideOut && this.slideOut.job === job) && !(this.slideIn && this.slideIn.job === job)) {
        const m = phoneById(job.model); drawMini(c, p.x + 9, p.y + 3, 12, 22, m.body, { off: !job.fixed, crack: job.faults[0] === 'crack' && !job.fixed, seed: job.seed }); const col = O.jobColor(job); R(c, '#0a0806', p.x + 1, p.y + 17, 15, 10); R(c, col, p.x + 2, p.y + 18, 13, 8); text(c, String(job.no), p.x + 8, p.y + 19, '#0a0806', { align: 'center', shadow: 0 });
        if (col === '#ff4a3a' && ((this.t * 3) | 0) % 2) R(c, '#ff4a3a', p.x + 24, p.y + 1, 4, 4);
      }
    }
    if (list.length > SLOTS) text(c, (page + 1) + '/' + Math.ceil(list.length / SLOTS), R0.x + R0.w / 2, R0.y + R0.h + 3, '#e0d4b4', { align: 'center', shadow: 0 });
    text(c, 'ЗАКАЗЫ', R0.x + R0.w / 2, R0.y - 10, '#ffe2a0', { align: 'center', shadow: 0 });
    if (this.mx >= R0.x && this.mx < R0.x + R0.w && this.my >= R0.y && this.my < R0.y + R0.h && !this.panelId && !this.dlg) { const rx = Math.floor((this.mx - R0.x - 3) / 31), ry = Math.floor((this.my - R0.y - 6) / 30); const j = list[ry * 2 + rx + page * SLOTS]; if (j && rx >= 0 && rx < 2) { const t = '№' + j.no + ' ' + phoneById(j.model).name + ' · ' + O.jobState(j).label; R(c, 'rgba(10,8,6,.9)', Math.min(W - t.length * 8 - 10, this.mx + 8), this.my + 12, t.length * 8 + 8, 12); text(c, t, Math.min(W - t.length * 8 - 6, this.mx + 12), this.my + 14, '#ffe2a0', { shadow: 0 }); } }
  }
  drawLobby(c: any) {
    const lb = S.lobby.filter((v: any) => v.kind !== undefined); lb.slice(0, 6).forEach((v: any, i: number) => {
      const L = this.lookOf(v), x = 484 - i * 15, y = 248; R(c, 'rgba(0,0,0,.3)', x - 5, y - 1, 11, 3); R(c, '#2a2a3a', x - 3, y - 8, 3, 8); R(c, '#2a2a3a', x + 1, y - 8, 3, 8); R(c, L.sc || '#777', x - 4, y - 20, 9, 13); circle(c, x, y - 24, 3, L.skin || '#e0b090'); R(c, L.hc || '#333', x - 3, y - 28, 7, 3);
      if (v.kind === 'courier') { R(c, '#c8a060', x + 4, y - 16, 7, 6); R(c, '#8a6a3a', x + 4, y - 14, 7, 1); } if (v.kind === 'pickup') { R(c, '#6fe08a', x - 1, y - 33, 3, 3); } if (v.kind === 'late') { R(c, '#ff5a4a', x - 1, y - 33, 3, 3); }
    });
    if (lb.length > 6) text(c, '+' + (lb.length - 6), 392, 230, '#ffe2a0', { shadow: 0 });
  }
  drawDiag(c: any) {
    const D = DIAG; R(c, 'rgba(0,0,0,.35)', D.x + 3, D.y + 5, D.w, D.h); rr(c, D.x, D.y + 18, D.w, 28, 4, '#1a1c22'); rr(c, D.x + 1, D.y + 19, D.w - 2, 26, 3, '#4a505c'); R(c, '#6a7080', D.x + 3, D.y + 20, D.w - 6, 1);
    rr(c, D.x + 8, D.y + 3, D.w - 16, 17, 3, '#0e1a14'); R(c, this.diag ? '#2a6a4a' : '#143222', D.x + 10, D.y + 5, D.w - 20, 13); text(c, this.diag ? 'СКАН...' : 'ДИАГН.', D.x + D.w / 2, D.y + 8, '#7aff9a', { align: 'center', shadow: 0 });
    R(c, '#14161a', D.x + 10, D.y + 26, 32, 14); R(c, ((this.t * 2) | 0) % 2 || this.diag ? '#5aff7a' : '#1a3a24', D.x + 48, D.y + 30, 4, 4); R(c, '#e0453a', D.x + 56, D.y + 30, 4, 4); R(c, '#ffd23c', D.x + 64, D.y + 30, 4, 4);
    const cu = this.cur; if (cu && cu.phase === 'placed' && !cu.visit.diagnosed && !this.diag && ((this.t * 2) | 0) % 2) { ring(c, D.x + D.w / 2, D.y + 24, 40, '#7aff9a'); }
  }
  tutHint() {
    const c = this.cur; if (this.titleT > 0) return '';
    if (c && c.phase === 'placed' && !c.visit.diagnosed) return 'Нажмите на диагностический прибор на прилавке.';
    if (this.mode === 'deal') return 'Назначьте цену и срок и предложите клиенту.';
    const act = S.jobs.filter((j: any) => !j.closed);
    if (!act.length) return c ? '' : 'Ждём клиентов. Время идёт; можно ускорить его справа сверху.';
    if (act.some((j: any) => O.canQuick(j))) return 'Нажмите на стеллаж слева от центра → «Быстрый ремонт».';
    if (act.some((j: any) => j.keys.some((k: string) => !j.res[k] && O.incoming(k) === 0))) return 'Нужна деталь: в карточке заказа есть кнопка «В магазин».';
    if (act.some((j: any) => j.fixed)) return 'Телефон готов: «Уведомить клиента» или ждите срока.';
    return '';
  }
  drawHud(c: any) {
    R(c, 'rgba(12,8,6,.62)', 0, 0, W, 13); stars(c, 6, 3, Math.round(S.rep / 20)); text(c, Math.round(S.rep) + '', 60, 3, '#ffe2a0', { shadow: 0 }); text(c, fmtTime(S.min) + ' ДЕНЬ ' + S.day, 90, 3, '#f4ead5', { shadow: 0 });
    const act = S.jobs.filter((j: any) => !j.closed).length; text(c, 'Заказы:' + act, 232, 3, act ? '#9aff9a' : '#b8a888', { shadow: 0 }); text(c, 'Очередь:' + S.lobby.length, 304, 3, S.lobby.length ? '#ffd890' : '#b8a888', { shadow: 0 });
    drawClock(c, 378, 1, this.mx, this.my, this.hits); const gh = inside(this.mx, this.my, 616, 1, 20, 11); R(c, gh ? '#6a5a48' : '#3a3026', 616, 1, 20, 11); text(c, '||', 626, 3, '#fff', { align: 'center', shadow: 0 }); this.hits.push({ x: 616, y: 1, w: 20, h: 11, f: () => { this.game.paused = true; this.game.pauseSub = 'main'; } });
    if (S.hold) text(c, 'ПАУЗА ВРЕМЕНИ', 320, 120, '#ffd23c', { align: 'center', outline: '#000' }); if (S.ff) text(c, '>> ПЕРЕМОТКА ДО СОБЫТИЯ >>', 320, 120, '#9ad0ff', { align: 'center', outline: '#000' });
    const h = this.hot(this.mx, this.my); if (h && !this.dlg && !this.panelId && this.mode !== 'deal' && !this.phoneUI && !this.qr) { const t = HNAME[h]; const w2 = t.length * 8 + 8; R(c, 'rgba(10,8,6,.85)', Math.min(W - w2 - 2, this.mx + 12), this.my + 14, w2, 12); text(c, t, Math.min(W - w2 + 2, this.mx + 16), this.my + 16, '#ffe2a0', { shadow: 0 }); }
    if (S.tut && S.day === 1 && !this.panelId && !this.dlg) { const hint = this.tutHint(); if (hint) { const wd = hint.length * 8 + 16; R(c, 'rgba(10,8,6,.9)', 320 - wd / 2, 16, wd, 14); R(c, '#e0a93c', 320 - wd / 2, 16, wd, 1); text(c, hint, 320, 20, '#fff2c8', { align: 'center', shadow: 0 }); } }
  }
  drawDlg(c: any) {
    const d = this.dlg, cu = this.cur; if (!d || !d.text) return;
    const lines = wrap(d.text.slice(0, d.n), 30), full = wrap(d.text, 30), bh = full.length * 11 + 22, bx = 372, by = Math.max(18, 60 - bh / 2 + 10);
    R(c, 'rgba(0,0,0,.35)', bx + 3, by + 3, 258, bh); R(c, '#14100c', bx - 1, by - 1, 260, bh + 2); R(c, '#f4ead5', bx, by, 258, bh); R(c, '#e0d4b4', bx, by + bh - 3, 258, 3); trap(c, bx - 6, by + 18, 2, 12, 6, '#14100c');
    text(c, cu.cust.name, bx + 6, by + 4, '#8a3a2a', { shadow: 0 }); lines.forEach((l, i) => text(c, l, bx + 6, by + 16 + i * 11, '#201810', { shadow: 0 }));
    if (d.n >= d.text.length && !d.choices) text(c, '▼', bx + 246, by + bh - 12, '#8a3a2a', { shadow: 0 });
    if (d.choices && d.n >= d.text.length) { const n = d.choices.length, y0 = 352 - (n * 22 + 10); panel(c, 124, y0, 392, n * 22 + 10, { bg: '#1c1612' }); d.choices.forEach((ch: any, i: number) => { const y = y0 + 5 + i * 22; const hv = inside(this.mx, this.my, 130, y, 380, 19); R(c, hv ? '#5a4630' : '#2e2418', 130, y, 380, 19); R(c, hv ? '#ffd890' : '#6a5a48', 130, y, 2, 19); text(c, ch.t.slice(0, 44), 140, y + 5, hv ? '#fff2c8' : '#e0d4b4', { shadow: 0 }); this.hits.push({ x: 130, y, w: 380, h: 19, f: () => { A.sfx('click'); this.dlg = null; ch.f(); } }); }); }
  }
  // ---------- панель согласования ----------
  drawDeal(c: any) {
    const cu = this.cur, v = cu.visit, n = this.neg, m = phoneById(v.model); R(c, 'rgba(0,0,0,.45)', 0, 0, W, H); panel(c, 60, 14, 520, 332, { bg: '#1c1612' });
    text(c, 'ПРИЁМ: ' + cu.cust.name + ' · ' + m.name, 320, 20, '#ffd23c', { align: 'center', shadow: 0 }); text(c, '«' + v.complaint.slice(0, 58) + '»', 320, 33, '#9a8a78', { align: 'center', shadow: 0 });
    R(c, '#120e0a', 68, 46, 504, 106); const di = O.diagInfo(v);
    if (!v.diagnosed) { text(c, 'Телефон ещё не осмотрен.', 320, 70, '#e0d4b4', { align: 'center', shadow: 0 }); this.hb(c, 200, 90, 240, 26, 'Запустить диагностику', () => { this.mode = 'idle'; this.startDiag(); }, { col: '#2f6a4a' }); text(c, 'или нажмите на прибор на прилавке', 320, 124, '#7a6a58', { align: 'center', shadow: 0 }); }
    else {
      text(c, 'Модель: ' + m.name + '    Категория: ' + di.cat, 76, 51, '#e8f0f8', { shadow: 0 }); const fl = v.faults.map((f: string) => FAULTS[f].name).join('; '); wrap('Неисправность: ' + fl, 62).slice(0, 2).forEach((l, i) => text(c, l, 76, 63 + i * 10, '#ffb090', { shadow: 0 }));
      let y = 86; if (!di.rows.length) { text(c, 'Запчасти не нужны — только работа мастера.', 76, y + 4, '#9aff9a', { shadow: 0 }); y += 18; }
      di.rows.forEach((r: any) => { text(c, r.name.slice(0, 26), 76, y, '#e8f0f8', { shadow: 0 }); text(c, 'склад ' + r.total + ' (своб ' + r.free + ')  в пути ' + r.inc, 76, y + 10, r.free > 0 ? '#9aff9a' : r.inc > 0 ? '#6ad0ff' : '#ff9a8a', { shadow: 0 }); text(c, 'закупка ' + money(r.price), 360, y, '#ffd23c', { shadow: 0 }); this.hb(c, 480, y - 1, 86, 18, 'В магазин', () => this.toShop(r), { col: '#24384a' }); y += 22; });
      text(c, 'Себестоимость ≈ ' + money(di.est) + (di.deliv ? ' (с доставкой)' : ''), 76, 138, '#ffd23c', { shadow: 0 });
    }
    // цена
    const fair = di.fair; text(c, 'Стоимость ремонта:', 76, 160, '#e0d4b4', { shadow: 0 }); text(c, 'Рынок: ' + money(Math.round(fair * 0.8 / 50) * 50) + '–' + money(Math.round(fair * 1.3 / 50) * 50), 564, 138, '#9ad0ff', { align: 'right', shadow: 0 });
    this.hb(c, 236, 156, 28, 18, '−', () => { n.price = Math.max(50, n.price - 100); }); rr(c, 268, 155, 110, 20, 3, '#0a0806'); text(c, money(n.price), 323, 161, '#6fe08a', { align: 'center', shadow: 0 }); this.hb(c, 382, 156, 28, 18, '+', () => { n.price += 100; });
    [['Низкая', 0.85], ['Рынок', 1], ['Высокая', 1.15], ['x1.3', 1.3]].forEach(([l, k]: any, i: number) => this.hb(c, 76 + i * 126, 180, 120, 17, l + ' ' + money(Math.round(fair * k / 50) * 50), () => { n.price = Math.round(fair * k / 50) * 50; }, { col: '#3a3226' }));
    // срок
    const dl = n.due - absNow(); text(c, 'Обещанное время:', 76, 208, '#e0d4b4', { shadow: 0 }); this.hb(c, 236, 204, 28, 18, '−', () => this.stepDue(-1)); rr(c, 268, 203, 130, 20, 3, '#0a0806'); text(c, fmtAbs(n.due), 333, 209, '#9ad0ff', { align: 'center', shadow: 0 }); this.hb(c, 402, 204, 28, 18, '+', () => this.stepDue(1)); text(c, '+' + fmtDur(dl), 436, 209, '#8a7a68', { shadow: 0 });
    this.hb(c, 516, 204, 50, 18, 'шаг' + n.step, () => { n.step = n.step === 30 ? 15 : 30; }, { col: '#3a3226' });
    [['30 мин', 30], ['1 час', 60], ['2 часа', 120], ['3 часа', 180]].forEach(([l, mn]: any, i: number) => this.hb(c, 76 + i * 80, 228, 76, 17, l, () => this.setDelta(mn), { col: '#3a3226' }));
    this.hb(c, 396, 228, 90, 17, 'Конец дня', () => { n.due = absAt(S.day, CLOSE); if (n.due < absNow() + 15) n.due = absNow() + 15; }, { col: '#3a3226' }); this.hb(c, 490, 228, 76, 17, 'Завтра', () => { n.due = absAt(S.day + 1, OPEN + 180); }, { col: '#3a3226' });
    const pf = O.profitEst(v, n.price); text(c, 'Предполагаемая прибыль: ' + money(pf), 76, 256, pf >= 0 ? '#6fe08a' : '#ff6a5a', { shadow: 0 }); text(c, 'налог ' + Math.round(TAX * 100) + '% с выдачи', 564, 256, '#7a6a58', { align: 'right', shadow: 0 });
    if (n.note) text(c, n.note.slice(0, 62), 76, 272, '#ffb090', { shadow: 0 }); text(c, 'Попытка ' + (cu.tries + 1) + ' из 3', 76, 286, '#7a6a58', { shadow: 0 });
    this.hb(c, 76, 306, 150, 24, 'Отказаться', () => { this.mode = 'idle'; this.refuse(); }, { col: '#6a3a3a' }); this.hb(c, 240, 306, 200, 24, 'Предложить клиенту', () => this.submitDeal(), { col: '#3a6a3a', disabled: !v.diagnosed }); this.hb(c, 456, 306, 110, 24, 'Отложить', () => { this.mode = 'idle'; });
  }
  toShop(r: any) { this.game.go('computer', { focus: r.key, back: this.card }); }
  drawPay(c: any) {
    const { job, p } = this.pay; R(c, 'rgba(0,0,0,.4)', 0, 0, W, H); panel(c, 190, 80, 260, 170, { bg: '#1c1612' }); text(c, 'ВЫДАЧА: заказ №' + job.no, 320, 90, '#ffd23c', { align: 'center', shadow: 0 });
    const rows = [['Согласованная стоимость', money(p.price), '#e8f0f8'], ['Налог ' + Math.round(TAX * 100) + '%', '-' + money(p.tax), '#ff9a8a'], ['Себестоимость (детали)', '-' + money(p.cost), '#ff9a8a'], ['Чистая прибыль', money(p.profit), p.profit >= 0 ? '#6fe08a' : '#ff6a5a']];
    rows.forEach(([a, b, col]: any, i: number) => { const y = 112 + i * 20; text(c, a, 204, y, '#e0d4b4', { shadow: 0 }); text(c, b, 436, y, col, { align: 'right', shadow: 0 }); R(c, '#3a2e22', 202, y + 11, 244, 1); }); text(c, 'Клиент ' + (job.fixed && !job.flawed ? 'доволен осмотром' : 'осматривает...'), 320, 198, '#9a8a78', { align: 'center', shadow: 0 });
    this.hb(c, 225, 214, 190, 24, 'Получить оплату', () => this.settle(), { col: '#3a6a3a' });
  }
  // ---------- журнал заказов / карточка ----------
  drawPanel(c: any) {
    const id = this.panelId; if (id === 'orders') { this.drawOrders(c); return; }
    if (id === 'shelf') { this.drawStock(c); return; }
    this.hits.push({ x: 0, y: 0, w: W, h: H, f: () => { this.panelId = ''; A.sfx('click'); } }); super.drawPanel(c);
  }
  drawStock(c: any) {
    R(c, 'rgba(0,0,0,.55)', 0, 0, W, H); panel(c, 100, 30, 440, 300, { bg: '#1e1812' }); text(c, 'СКЛАД ЗАПЧАСТЕЙ', 320, 38, '#ffd23c', { align: 'center' });
    text(c, 'Деталь', 112, 56, '#7a9ab0', { shadow: 0 }); text(c, 'всего', 330, 56, '#7a9ab0', { shadow: 0 }); text(c, 'резерв', 380, 56, '#7a9ab0', { shadow: 0 }); text(c, 'своб.', 440, 56, '#7a9ab0', { shadow: 0 }); text(c, 'в пути', 488, 56, '#7a9ab0', { shadow: 0 });
    const keys = Array.from(new Set([...Object.keys(S.inv), ...S.ships.flatMap((s: any) => Object.keys(s.items).filter((k: string) => !k.startsWith('acc:')))])).sort(); if (!keys.length) text(c, 'Склад пуст. Закажите детали на компьютере.', 112, 74, '#ff9a8a', { shadow: 0 });
    keys.slice(0, 13).forEach((k: string, i: number) => { const y = 70 + i * 15, tot = S.inv[k] || 0, rs = O.reservedCount(k); text(c, O.keyInfo(k).name.slice(0, 26), 112, y, '#e8f0f8', { shadow: 0 }); text(c, String(tot), 340, y, '#fff', { shadow: 0 }); text(c, String(rs), 392, y, rs ? '#ffd23c' : '#7a6a58', { shadow: 0 }); text(c, String(tot - rs), 448, y, tot - rs > 0 ? '#9aff9a' : '#ff9a8a', { shadow: 0 }); text(c, String(O.incoming(k)), 500, y, O.incoming(k) ? '#6ad0ff' : '#7a6a58', { shadow: 0 }); });
    text(c, 'Доставки: ' + (S.ships.length ? '' : 'нет'), 112, 274, '#ffd23c', { shadow: 0 }); S.ships.slice(0, 3).forEach((s: any, i: number) => text(c, (O.SUPS.find((x: any) => x.id === s.sup) || { name: '?' }).name + ' · ' + fmtAbs(s.eta) + (s.express ? ' срочно' : ''), 112 + i * 140 - (i ? 0 : 0), 288 + 0, '#9ad0ff', { shadow: 0 }));
    this.hb(c, 250, 306, 140, 18, 'Закрыть', () => { this.panelId = ''; });
  }
  drawOrders(c: any) {
    R(c, 'rgba(0,0,0,.55)', 0, 0, W, H); panel(c, 56, 12, 528, 336, { bg: '#1e1812' });
    text(c, 'ЖУРНАЛ ЗАКАЗОВ', 150, 20, '#ffd23c', { align: 'center', shadow: 0 }); this.hb(c, 66, 32, 100, 16, 'По номеру', () => { this.sortBy = 'no'; }, { col: this.sortBy === 'no' ? '#6a4a2a' : '#3a3026' }); this.hb(c, 170, 32, 126, 16, 'По времени', () => { this.sortBy = 'time'; }, { col: this.sortBy === 'time' ? '#6a4a2a' : '#3a3026' });
    const list = O.sortedJobs(this.sortBy); const vis = 10; this.listOff = Math.max(0, Math.min(this.listOff, Math.max(0, list.length - vis)));
    if (!list.length) text(c, 'Принятых заказов нет.', 70, 64, '#8a7a68', { shadow: 0 });
    list.slice(this.listOff, this.listOff + vis).forEach((j: any, i: number) => {
      const y = 54 + i * 25, sel = this.card === j, st = O.jobState(j), rem = O.remaining(j); const hv = inside(this.mx, this.my, 66, y, 232, 23);
      R(c, sel ? '#5a4630' : hv ? '#3a2e22' : '#2a2018', 66, y, 232, 23); R(c, O.jobColor(j), 66, y, 4, 23); text(c, '№' + j.no + ' ' + phoneById(j.model).name.slice(0, 11), 76, y + 3, '#fff2d0', { shadow: 0 }); text(c, j.name.slice(0, 12), 76, y + 13, '#9a8a78', { shadow: 0 });
      const rt = j.fixed ? 'ГОТОВ' : rem < 0 ? 'ПРОСР.' : fmtDur(rem); text(c, rt, 292, y + 3, j.fixed ? '#6fe08a' : rem < 0 ? '#ff6a5a' : rem <= 30 ? '#ffd23c' : '#e0d4b4', { align: 'right', shadow: 0 }); text(c, st.label.slice(0, 15), 292, y + 13, st.col, { align: 'right', shadow: 0 });
      this.hits.push({ x: 66, y, w: 232, h: 23, f: () => { this.card = j; A.sfx('tick'); } });
    });
    if (list.length > vis) { this.hb(c, 66, 308, 60, 16, '▲', () => { this.listOff = Math.max(0, this.listOff - 1); }); this.hb(c, 130, 308, 60, 16, '▼', () => { this.listOff = Math.min(list.length - vis, this.listOff + 1); }); text(c, list.length + ' заказов', 292, 312, '#8a7a68', { align: 'right', shadow: 0 }); } else text(c, 'Всего: ' + list.length, 292, 312, '#8a7a68', { align: 'right', shadow: 0 });
    this.hb(c, 66, 328, 232, 16, 'Закрыть журнал', () => { this.panelId = ''; });
    const j = this.card && !this.card.closed ? this.card : null; R(c, '#14100c', 306, 32, 272, 312);
    if (!j) { text(c, 'Выберите заказ слева', 442, 180, '#7a6a58', { align: 'center', shadow: 0 }); return; }
    const m = phoneById(j.model), st = O.jobState(j), rem = O.remaining(j);
    text(c, 'ЗАКАЗ №' + j.no + ' · ' + j.name.slice(0, 14), 312, 36, '#ffd23c', { shadow: 0 }); drawMini(c, 316, 50, 28, 54, m.body, { off: !j.fixed, crack: j.faults[0] === 'crack' && !j.fixed, seed: j.seed }); R(c, O.jobColor(j), 350, 50, 6, 8);
    text(c, m.name + ' · ' + O.CATEGORY[j.model], 362, 50, '#e8f0f8', { shadow: 0 }); wrap(j.faults.map((f: string) => FAULTS[f].name).join(', '), 25).slice(0, 2).forEach((l, i) => text(c, l, 350, 62 + i * 10, '#ffb090', { shadow: 0 }));
    text(c, 'Цена ' + money(j.price) + ' · к ' + fmtAbs(j.due), 350, 86, '#e0d4b4', { shadow: 0 }); text(c, j.fixed ? 'Работа выполнена' : rem < 0 ? 'Просрочено на ' + fmtDur(rem) : 'Осталось ' + fmtDur(rem), 350, 96, rem < 0 && !j.fixed ? '#ff6a5a' : rem <= 30 && !j.fixed ? '#ffd23c' : '#9ad0ff', { shadow: 0 });
    text(c, 'Статус: ' + st.label, 312, 112, st.col, { shadow: 0 });
    let y = 126; if (!j.keys.length) { text(c, 'Запчасти не нужны.', 312, y, '#9aff9a', { shadow: 0 }); y += 14; }
    j.keys.forEach((k: string) => { const i = O.keyInfo(k), tot = S.inv[k] || 0, fr = O.freeCount(k), inc = O.incoming(k), res = !!j.res[k]; text(c, i.name.slice(0, 22), 312, y, '#e8f0f8', { shadow: 0 }); text(c, money(O.keyPrice(k)), 572, y, '#ffd23c', { align: 'right', shadow: 0 });
      if (j.fixed) text(c, 'установлена', 312, y + 10, '#6fe08a', { shadow: 0 }); else { text(c, 'склад ' + tot + ' своб ' + fr + ' в пути ' + inc, 312, y + 10, tot > 0 ? '#9aff9a' : inc ? '#6ad0ff' : '#ff9a8a', { shadow: 0 }); this.hb(c, 312, y + 21, 120, 16, res ? 'Резерв: ДА' : 'Резерв: нет', () => { O.toggleRes(j, k); }, { col: res ? '#2f6a4a' : '#5a3a3a' }); this.hb(c, 438, y + 21, 134, 16, 'В магазин', () => { this.toShop({ key: k }); }, { col: '#24384a' }); } y += j.fixed ? 24 : 42; });
    const by = 244; this.hb(c, 312, by, 128, 22, 'Быстрый ремонт', () => { this.panelId = ''; this.runQuick(j); }, { col: '#3a6a3a', disabled: j.fixed || !O.canQuick(j) }); this.hb(c, 444, by, 128, 22, 'Ручной ремонт', () => { this.panelId = ''; this.game.go('bench', j); }, { col: '#5a4630', disabled: j.fixed });
    this.hb(c, 312, by + 26, 128, 22, 'Уведомить', () => { if (O.notifyOwner(j)) toast('Клиент уведомлён и скоро придёт', 'good'); }, { col: '#2f5a8a', disabled: !j.fixed || j.notified }); this.hb(c, 444, by + 26, 128, 22, 'Включить телефон', () => { this.phoneJob = j; this.phoneUI = newPhoneUI(); }, { col: '#4a3a6a', disabled: !j.fixed });
    if (!j.fixed && !O.canQuick(j)) text(c, 'Нет свободных деталей', 312, by + 54, '#ff9a8a', { shadow: 0 }); else if (j.fixed) text(c, j.notified ? 'Клиент скоро придёт' : 'Придёт к ' + fmtAbs(j.pickAt), 312, by + 54, '#9a8a78', { shadow: 0 }); else text(c, 'Детали готовы к ремонту', 312, by + 54, '#9aff9a', { shadow: 0 });
    text(c, 'Ручной ремонт — по желанию', 312, by + 66, '#6a5a48', { shadow: 0 });
  }
}
