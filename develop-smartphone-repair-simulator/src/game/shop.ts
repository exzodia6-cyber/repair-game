// @ts-nocheck
// Сцена прилавка: покупатели, диалоги, торг, оплата
import { trap, W, H, R, P, ell, rr, rro, line, circle, ring, dither, shade, mix, rng, text, wrap, panel, button, stars, inside, money, fmtTime } from './gfx';
import { S, upg, TS, CLOSE, OPEN, pick, rand, addMoney, addRep, fairPrice, partsCost, toast, save, tickDelivery, invAdd, reviewFor, accCap } from './state';
import { World, REG, NOTE, MON, PHSPOT, CAL, SHOW, SHELF, SIGN, CLOCK, ambient } from './world';
import { Actor, drawMini } from './customer';
import { A } from './audio';
import { CUSTOMERS, custById, EVENTS, QUESTS, phoneById, FAULTS, ACCS, PHONES, PART_TYPES, WEATHER_NAMES, WEEKDAYS } from './data';

const EMO_FAULT: any = { crack: 'sad', screen: 'impatient', camera: 'sad', battery: 'impatient', port_bent: 'sad', port_cold: 'distrust', speaker: 'distrust', mic: 'impatient', water: 'surprise', dirt: 'distrust', flex: 'distrust', button: 'impatient', soft: 'sad' };
const MOOD_EMO: any = { impatient: 'impatient', gruff: 'distrust', rich: 'impatient', picky: 'distrust', loud: 'surprise', sad: 'sad', polite: 'neutral', stingy: 'neutral', excited: 'joy', nerd: 'neutral', tired: 'sad', kind: 'neutral' };
const HOT = [['reg', REG], ['note', NOTE], ['mon', MON], ['shelf', SHELF], ['show', SHOW], ['cal', CAL], ['sign', SIGN]];
const HNAME: any = { reg: 'Касса', note: 'Блокнот с заказами', mon: 'Компьютер: магазин запчастей', shelf: 'Склад запчастей', show: 'Витрина аксессуаров', cal: 'Календарь', sign: 'Вывеска: закрыть мастерскую', phone: 'Телефон клиента' };

export class Shop {
  game: any; world = new World(); cur: any = null; dlg: any = null; mode = 'idle'; panelId = ''; titleT = 0; spawnCd = 1; stepT = 0; bills: any[] = []; slide: any = null; price = 0; mx = 0; my = 0; t = 0; closeConfirm = false; orderNo = 0; flash = 0; delivT = 0; greetDone = false;
  constructor(game: any) { this.game = game; }
  enter(a: any = {}) {
    this.world.rebuild(); this.mode = this.cur && this.cur.phase === 'waiting' ? 'idle' : this.mode; this.panelId = ''; this.closeConfirm = false;
    if (a.newDay) { this.titleT = 3.5; this.cur = null; this.dlg = null; this.mode = 'idle'; this.spawnCd = 1.5; }
    if (a.resume) { this.cur = null; this.dlg = null; this.mode = 'idle'; this.titleT = 3; this.spawnCd = 1.5; }
    const rainy = S.weather === 'rain' || S.weather === 'storm'; A.setAmb(rainy ? (S.weather === 'storm' ? 0.9 : 0.6) : 0, 0.35);
    if (a.from === 'bench' && this.cur) {
      this.world.doorTarget = 0; const c = this.cur;
      if (a.done) { this.afterRepair(); } else if (c.accepted) { c.phase = 'waiting'; this.dlg = null; this.mode = 'idle'; c.actor.setEmo(c.waitEmo()); } else { this.decide(); }
    }
  }
  // ---------- реплики ----------
  talk(text: string, o: any = {}) {
    const c = this.cur; this.dlg = { text, n: 0, choices: o.choices || null, next: o.next || null, who: o.who || 'c', acc: 0 }; if (c && o.emo) c.actor.setEmo(o.emo); if (c) c.actor.speaking = true;
  }
  ch(t: string, f: any) { return { t, f }; }
  emoBase() { const c = this.cur; return MOOD_EMO[c.cust.mood] || 'neutral'; }
  spawn(v: any) {
    this.orderNo++; let cust: any, look: any, voice = 400;
    if (v.kind === 'event') { const e = EVENTS.find(e => e.id === v.ev); cust = { id: 'ev', name: e.name, mood: 'neutral', pat: 100, greet: [''], voice: e.voice }; look = { ...e.look, id: 'ev' }; voice = e.voice; }
    else { cust = custById(v.cust); look = { ...cust.look, id: cust.id, eye: pick(['#4a3322', '#3a5a7a', '#4a6a3a', '#5a4a2a']) }; voice = cust.voice; }
    const actor = new Actor(look, v.seed || 1); actor.x = 590; actor.tx = 320; actor.walking = true; actor.alpha = 0; actor.alphaT = 1; actor.voice = voice;
    const self = this;
    this.cur = { visit: v, cust, actor, phase: 'enter', id: this.orderNo, price: 0, tries: 0, accepted: false, ph: null, loose: [], tray: [], result: null, repaired: false, done: false, t0: S.min, phoneOn: false, waitEmo() { const w = S.min - this.t0; return w > this.cust.pat * 0.7 ? 'impatient' : (w > this.cust.pat * 0.4 ? 'distrust' : 'neutral'); } };
    S.cur = this.cur; this.world.doorTarget = 1; A.sfx('door'); setTimeout(() => A.sfx('bell'), 120); this.dlg = null; this.mode = 'idle';
  }
  decide() {
    const c = this.cur; c.phase = 'decide';
    const ch = [this.ch('Осмотрю телефон (диагностика)', () => { this.dlg = null; this.mode = 'idle'; c.phase = 'inspect'; this.toBench(); }), this.ch('Назвать цену ремонта', () => this.openPrice()), this.ch('Не возьмусь за этот ремонт', () => this.refuse())];
    this.talk(c.visit.kind === 'repair' && c.visit.quest ? 'Так что скажете, мастер? Это очень важно.' : pick(['Ну что, мастер, посмотрите?', 'Сколько это будет стоить?', 'Можно ли это починить?']), { choices: ch, emo: this.emoBase() });
  }
  toBench() { this.cur.actor.speaking = false; this.game.go('bench', this.cur); }
  openPrice() {
    const c = this.cur, v = c.visit, fair = fairPrice(v); this.dlg = null; this.mode = 'price'; if (!c.price || c.price < 100) this.price = Math.round((v.diagnosed ? fair : 3000) / 50) * 50; else this.price = c.price; c.actor.setEmo(this.emoBase()); c.actor.speaking = false;
  }
  submitPrice() {
    const c = this.cur, v = c.visit, fair = fairPrice(v); const trust = (S.regs[c.cust.id] && S.regs[c.cust.id].trust) || 0; const limit = Math.min(v.budget, fair * v.tol) * (1 + Math.min(3, trust) * 0.05) * (S.rep > 70 ? 1.08 : 1);
    const p = this.price, r = p / limit; this.mode = 'idle'; c.tries++; const cust = c.cust;
    if (r <= 0.85) { c.joyPrice = true; this.accept(p, pick(['Недорого! Договорились.', 'Отлично, согласен!', 'Да, это приемлемо. Делайте!'])); }
    else if (r <= 1.0) this.accept(p, pick(['Хорошо, ладно. Согласен.', 'Ну что же, делайте.', 'Вроде честно. По рукам.']));
    else if (r <= 1.3) { const offer = Math.max(50, Math.round(limit * 0.97 / 50) * 50); this.talk(pick(cust.haggle || ['Дорого!']) + ' Давайте ' + money(offer) + '.', { emo: 'distrust', choices: [this.ch('Согласен на ' + money(offer), () => this.accept(offer, pick(['Вот и славно!', 'Спасибо, что пошли навстречу.']))), this.ch('Назвать другую цену', () => this.openPrice()), this.ch('Отказать: цена не изменится', () => this.refuse(true))] }); }
    else if (r > 1.9 || c.tries >= 3) { addRep(-1); this.talk(pick(['Вы с ума сошли?! Я ухожу!', 'За такие деньги? Никогда!', 'Это грабёж! До свидания.']), { emo: 'anger', next: () => this.leave('anger', 'Клиент ушёл из-за цены') }); }
    else this.talk(pick(['Что?! Это слишком дорого!', 'Вы шутите? Назовите нормальную цену.', 'Нет, это перебор.']), { emo: 'anger', next: () => this.openPrice() });
  }
  accept(p: number, line: string) {
    const c = this.cur; c.price = p; c.accepted = true; c.phase = 'waiting'; c.t0 = S.min; A.sfx('paper');
    this.talk(line, { emo: c.joyPrice ? 'joy' : 'neutral', next: () => { this.dlg = null; this.mode = 'idle'; c.actor.setEmo('neutral'); c.actor.speaking = false; if (S.tut) toast('Нажмите на телефон на прилавке, чтобы начать ремонт', 'info'); } });
  }
  refuse(byPrice = false) {
    const c = this.cur; if (!byPrice) addRep(-0.5);
    this.talk(byPrice ? pick(['Ну и ладно, поищу другого мастера.', 'Жаль. До свидания.']) : pick(['Жаль... Попробую в другом месте.', 'Понимаю. Спасибо за честность.']), { emo: byPrice ? 'anger' : 'sad', next: () => this.leave(byPrice ? 'anger' : 'sad') });
  }
  leave(emo = 'neutral', note = '') {
    const c = this.cur; this.dlg = null; this.mode = 'idle'; c.phase = 'leaving'; c.actor.tx = 600; c.actor.walking = true; c.actor.speaking = false; c.actor.setEmo(emo === 'anger' ? 'anger' : emo); c.actor.phone = null; c.phoneOn = false; this.world.doorTarget = 0.01;
    if (note) toast(note, 'bad');
  }
  // ---------- после ремонта ----------
  afterRepair() {
    const c = this.cur, r = c.result; c.phase = 'deliver'; if (!c.price) { c.price = Math.max(300, Math.round(fairPrice(c.visit) * 0.95 / 50) * 50); c.accepted = true; toast('Цена по прайсу: ' + money(c.price), 'info'); } c.phoneOn = true; this.dlg = null; this.mode = 'idle';
    const v = c.visit; const q = v.quest ? QUESTS.find(q => q.id === v.quest) : null;
    if (v.photos && r.wiped) { this.talk('Где мои фотографии?! Вы стёрли ВСЁ?!', { emo: 'anger', next: () => { addRep(-6); this.review(1, 'Стёрли все данные. Ужас!'); this.finishCust(true); } }); return; }
    if (r.fixed) {
      this.talk(pick(['Уже готово? Давайте проверим.', 'Посмотрим, что получилось...']), { emo: 'joy', choices: [this.ch('Всё работает. С вас ' + money(c.price), () => this.pay()), this.ch('Подержите, ещё протру экран', () => { this.dlg = null; this.mode = 'idle'; c.phase = 'waiting'; })] });
    } else {
      this.talk('Постойте... Он всё ещё не работает как надо!', { emo: 'anger', choices: [this.ch('Верну деньги, простите', () => { addRep(-2); this.review(2, 'Не смогли починить, но вернули деньги.'); this.finishCust(true); }), this.ch('Дайте ещё один шанс', () => { this.dlg = null; c.phase = 'waiting'; c.repaired = false; this.mode = 'idle'; c.actor.setEmo('impatient'); }), this.ch('Так и должно быть (обмануть)', () => { if (Math.random() < 0.25) { this.talk('Ну... Ладно, поверю.', { emo: 'distrust', next: () => this.pay(true) }); } else { addRep(-4); this.talk('Вы меня за дурака держите?!', { emo: 'anger', next: () => { this.review(1, 'Обманщики! Не советую.'); this.finishCust(true); } }); } })] });
    }
  }
  pay(bad = false) {
    const c = this.cur, v = c.visit; addMoney(c.price); S.log.repairs++; S.stats.repairs++; A.sfx('cash'); this.flash = 0.6;
    for (let i = 0; i < 4; i++) this.bills.push({ t: -i * 0.12, sx: c.actor.x + 40, sy: 230, ex: 70 + i * 3, ey: 300 });
    c.phoneOn = false; const fair = fairPrice(v); const wait = S.min - c.t0, pat = v.pat;
    let st = 3 + (c.result.fixed ? 1 : -2) + (wait < pat * 0.5 ? 1 : wait > pat * 1.6 ? -2 : wait > pat ? -1 : 0) + (c.price <= fair * 1.05 ? 0.5 : c.price > fair * 1.3 ? -1 : 0) - (c.result.mishaps > 4 ? 0.5 : 0) + (S.rep > 80 ? 0.3 : 0); if (bad) st -= 2; if (c.joyPrice) st += 0.3;
    st = Math.max(1, Math.min(5, Math.round(st)));
    let tip = 0; if (st >= 4 && Math.random() < 0.55 + (S.regs[c.cust.id] ? 0.1 : 0)) tip = Math.round(c.price * rand(0.05, 0.2) / 10) * 10 * (c.cust.mood === 'rich' ? 2 : 1);
    const q = v.quest ? QUESTS.find(q => q.id === v.quest) : null;
    const after = () => {
      if (tip) { addMoney(tip, 'tip'); A.sfx('coin'); toast('Чаевые: ' + money(tip), 'good'); }
      this.review(st, null); addRep((st - 3) * 1.2 + (c.visit.ret ? 0.5 : 0));
      if (st >= 4) { const r = S.regs[c.cust.id] = S.regs[c.cust.id] || { trust: 0 }; r.trust = Math.min(5, r.trust + 1); } else if (st <= 2 && S.regs[c.cust.id]) S.regs[c.cust.id].trust = 0;
      const upsell = () => this.upsell(st);
      if (q) { S.doneQ[q.id] = 'done'; addRep(q.rep); toast('Задание выполнено: ' + q.title, 'good'); this.talk(q.done, { emo: 'joy', next: upsell }); }
      else this.talk(st >= 4 ? pick(c.cust.thanks || ['Спасибо!']) : pick(c.cust.angry || ['Ну, ладно.']), { emo: st >= 4 ? 'joy' : (st === 3 ? 'neutral' : 'anger'), next: upsell });
    };
    this.talk('Вот деньги, ' + money(c.price) + '.', { emo: 'neutral', next: after });
  }
  upsell(st: number) {
    const c = this.cur; const have = ACCS.filter(a => (S.acc[a.id] || 0) > 0);
    if (st < 3 || !have.length || Math.random() < 0.3) { this.finishCust(); return; }
    const a = pick(have), chance = 0.45 + upg('show') * 0.2 + (st >= 5 ? 0.15 : 0);
    this.talk('', { who: 'me' }); this.dlg = null;
    this.talk('Что-нибудь ещё?', { emo: 'neutral', choices: [this.ch('Предложить: ' + a.name + ' ' + money(a.sell), () => { if (Math.random() < chance) { S.acc[a.id]--; addMoney(a.sell); S.log.sold++; A.sfx('cash'); this.talk('А давайте! Беру.', { emo: 'joy', next: () => this.finishCust() }); } else this.talk('Нет, спасибо, не нужно.', { emo: 'neutral', next: () => this.finishCust() }); }), this.ch('Нет, всего доброго!', () => this.finishCust())] });
  }
  review(st: number, txt: string | null) { const r = { name: this.cur.cust.name, stars: st, text: txt || reviewFor(st), day: S.day }; S.reviews.unshift(r); if (S.reviews.length > 30) S.reviews.pop(); S.log.rev.push(r); }
  finishCust(noPay = false) {
    const c = this.cur; c.done = true; this.leave(c.actor.emo === 'anger' ? 'anger' : 'joy'); S.tut = S.day === 1 && S.stats.repairs < 1 ? true : (S.day === 1 ? S.tut : false); if (S.day > 1) S.tut = false; save();
  }
  // ---------- события / дерево диалога ----------
  startEvent(c: any) {
    const e = EVENTS.find(e => e.id === c.visit.ev); c.ev = e; this.node(e.nodes.s);
  }
  node(n: any) {
    const c = this.cur, e = c.ev;
    if (n.end) { this.talk(n.t, { emo: n.emo || 'neutral', next: () => this.leave(n.emo === 'anger' ? 'anger' : 'neutral') }); return; }
    this.talk(n.t, { emo: n.emo || 'neutral', choices: n.ch.map((o: any) => this.ch(o.t, () => { this.applyFx(o.fx || {}); if (S.over) return; this.node(e.nodes[o.n]); })) });
  }
  applyFx(fx: any) {
    if (fx.check !== undefined) { const ok = S.rep >= fx.check; this.applyFx(ok ? fx.win : fx.lose); toast(ok ? 'Получилось!' : 'Не вышло...', ok ? 'good' : 'bad'); return; }
    if (fx.money) { addMoney(fx.money); if (fx.money < 0) S.log.fines -= fx.money; A.sfx(fx.money > 0 ? 'coin' : 'error'); toast((fx.money > 0 ? '+' : '') + money(fx.money), fx.money > 0 ? 'good' : 'bad'); }
    if (fx.rep) { addRep(fx.rep); toast('Репутация ' + (fx.rep > 0 ? '+' : '') + fx.rep, fx.rep > 0 ? 'good' : 'bad'); }
    if (fx.flag) S.flags[fx.flag] = 1; if (fx.part) { const m = pick(PHONES), t = pick(['display', 'battery', 'camera', 'port']); invAdd(m.id + ':' + t, 1); toast('+ ' + PART_TYPES[t][0] + ' ' + m.name, 'good'); }
    if (fx.sell) { S.over = true; S.ending = 'sold'; this.game.go('ending', 'sold'); }
  }
  startAcc(c: any) {
    const a = ACCS.find(a => a.id === c.visit.want) || ACCS[0], have = S.acc[a.id] || 0;
    this.talk('Здравствуйте! Мне нужен товар: ' + a.name.toLowerCase() + '. Есть?', { emo: 'neutral', choices: have ? [this.ch('Есть! ' + money(a.sell), () => { S.acc[a.id]--; addMoney(a.sell); S.log.sold++; A.sfx('cash'); addRep(0.3); this.talk('Отлично, беру!', { emo: 'joy', next: () => this.finishCust() }); }), this.ch('Дороговато? Скидка 10%', () => { S.acc[a.id]--; addMoney(Math.round(a.sell * 0.9)); S.log.sold++; A.sfx('cash'); addRep(0.5); this.talk('Спасибо, это приятно!', { emo: 'joy', next: () => this.finishCust() }); })] : [this.ch('Извините, закончилось', () => { addRep(-0.3); this.talk('Жаль. Загляну позже.', { emo: 'sad', next: () => this.finishCust() }); })] });
  }
  // ---------- обновление ----------
  update(dt: number) {
    this.t += dt; this.mx = this.game.mx; this.my = this.game.my; const w = this.world; w.update(dt);
    if (this.titleT > 0) this.titleT -= dt;
    const busy = this.dlg || this.mode === 'price' || this.panelId;
    if (!busy && this.titleT < 2.5) { S.min = Math.min(CLOSE, S.min + dt * TS); }
    if (S.blackout > 0) S.blackout = Math.max(0, S.blackout - dt * TS);
    if (S.stormAt && S.min >= S.stormAt && !S.stormDone) { S.stormDone = true; S.blackout = 25; A.sfx('thunder'); toast('Отключили свет! Работаем при свечах...', 'bad'); w.lightning = 1; }
    const dl = tickDelivery(); if (dl.length) { w.doorTarget = 1; setTimeout(() => { A.sfx('bell'); }, 100); toast('Курьер доставил заказ на склад!', 'good'); this.delivT = 2; }
    if (this.delivT > 0) { this.delivT -= dt; if (this.delivT <= 0 && !this.cur) w.doorTarget = 0; }
    const c = this.cur;
    if (!c) {
      if (!this.delivT) w.doorTarget = 0;
      this.spawnCd -= dt; const nx = S.queue[0];
      if (!S.open) { S.queue = []; }
      if (nx && S.min >= nx.at && S.open && this.spawnCd <= 0 && S.min < CLOSE - 20 && !busy && this.titleT < 2) { S.queue.shift(); this.spawn(nx); }
      if (S.min >= CLOSE && !S.queue.length || (S.min >= CLOSE && !c)) { if (this.titleT <= 0) this.game.go('report'); }
      if (!S.open && !c) this.game.go('report');
      return;
    }
    const a = c.actor; a.update(dt);
    if (a.walking) { this.stepT -= dt; if (this.stepT < 0) { A.sfx('step'); this.stepT = 0.28; } }
    if (this.dlg) { const d = this.dlg; if (d.n < d.text.length) { d.acc += dt * 42; while (d.acc >= 1 && d.n < d.text.length) { d.n++; d.acc--; if (d.n % 2 === 0 && d.text[d.n - 1] !== ' ') A.sfx('blip', (c.actor.voice || 400) + Math.random() * 60); } a.speaking = d.n < d.text.length; } else a.speaking = false; }
    else if (c.phase !== 'enter') a.speaking = false;
    if (c.phase === 'enter') { if (a.x < 560 && w.doorTarget > 0.5) w.doorTarget = 0; if (!a.walking) { c.phase = 'greet'; const e = this.emoBase(); a.setEmo(e); if (c.visit.kind === 'event') this.startEvent(c); else if (c.visit.kind === 'acc') this.startAcc(c); else this.greet(); } }
    if (c.phase === 'leaving') { if (a.x > 540) { w.doorTarget = 1; a.alphaT = 0; } if (a.alpha < 0.05 && a.x > 540) { this.cur = null; S.cur = null; w.doorTarget = 0; this.spawnCd = 2.5 + Math.random() * 2; save(); } }
    if (c.phase === 'waiting' && !this.dlg) { a.setEmo(c.waitEmo()); }
    if (this.slide) { this.slide.t += dt * 1.8; if (this.slide.t >= 1) { this.slide = null; c.phoneOn = true; A.sfx('put'); c.actor.phone = null; this.decide(); } }
    this.bills.forEach(b => b.t += dt * 1.5); this.bills = this.bills.filter(b => b.t < 1);
    this.flash = Math.max(0, this.flash - dt);
  }
  greet() {
    const c = this.cur, v = c.visit, cust = c.cust;
    const line = (v.ret ? pick(['Это снова я! ', 'Здравствуйте, я к вам опять. ', 'Помните меня? ']) : '') + (v.quest ? '' : pick(cust.greet));
    this.talk(line || cust.greet[0], { emo: v.ret ? 'joy' : this.emoBase(), choices: [this.ch('Здравствуйте! Что случилось?', () => this.problem()), this.ch('Слушаю вас.', () => this.problem()), this.ch('(молча кивнуть)', () => { c.silent = true; this.problem(); })] });
  }
  problem() {
    const c = this.cur, v = c.visit, m = phoneById(v.model); const fe = EMO_FAULT[v.faults[0]] || 'neutral';
    c.actor.phone = { hand: 'r', body: m.body, off: true, crack: v.faults[0] === 'crack' }; const txt = c.silent ? v.complaint + ' (вздох)' : v.complaint + ' Это ' + m.name + '.';
    this.talk(txt, { emo: v.quest ? 'sad' : fe, choices: [this.ch('Давайте телефон, посмотрим.', () => { this.dlg = null; c.actor.setEmo('neutral'); c.actor.speaking = false; this.slide = { t: 0, sx: c.actor.x + 40, sy: 200 }; A.sfx('put'); })] });
  }
  // ---------- ввод ----------
  hot(x: number, y: number) {
    const c = this.cur; if (c && c.phoneOn && inside(x, y, PHSPOT.x - 16, PHSPOT.y - 24, 34, 54)) return 'phone';
    for (const [id, r] of HOT) if (inside(x, y, r.x, r.y, r.w, r.h)) return id; return null;
  }
  onDown(x: number, y: number, btn: number) {
    if (this.titleT > 1.5) return;
    if (this.closeConfirm) { if (inside(x, y, 200, 190, 110, 20)) { this.closeConfirm = false; S.open = false; if (!this.cur) this.game.go('report'); else { S.queue = []; } } else if (inside(x, y, 330, 190, 110, 20)) this.closeConfirm = false; return; }
    if (this.panelId) { this.panelId = ''; A.sfx('click'); return; }
    const d = this.dlg;
    if (d) { if (d.n < d.text.length) { d.n = d.text.length; return; } if (d.choices) { d.choices.forEach((ch: any, i: number) => { if (inside(x, y, 130, 266 + i * 22, 380, 19)) { A.sfx('click'); this.dlg = null; ch.f(); } }); return; } if (d.next) { const f = d.next; this.dlg = null; A.sfx('tick'); f(); } else { this.dlg = null; } return; }
    if (this.mode === 'price') {
      const bx = 150, by = 276; const fns = [[-500, 150], [-100, 195], [100, 345], [500, 390]];
      for (const [dv, px] of fns) if (inside(x, y, px, 270, 44, 20)) { this.price = Math.max(0, this.price + dv); A.sfx('tick'); return; }
      if (inside(x, y, 245, 300, 150, 22)) { A.sfx('click'); this.submitPrice(); return; } if (inside(x, y, 400, 300, 100, 22)) { A.sfx('click'); this.mode = 'idle'; this.decide(); return; } return;
    }
    const h = this.hot(x, y); if (!h) return; A.sfx('click');
    if (h === 'mon') { this.game.go('computer'); return; }
    if (h === 'phone') { const c = this.cur; if (c.phase === 'waiting' || c.phase === 'inspect' || c.accepted) { c.phase = 'repair'; this.toBench(); } else if (c.phase === 'decide') { this.decide(); } return; }
    if (h === 'sign') { this.closeConfirm = true; return; }
    this.panelId = h;
  }
  onKey(k: string) { if (this.panelId && (k === 'escape')) this.panelId = ''; }
  // ---------- рисование ----------
  draw(c: any) {
    const w = this.world; w.drawBack(c);
    const cu = this.cur; if (cu) cu.actor.draw(c);
    // анимация передачи телефона
    if (this.slide && cu) { const s = this.slide, t = Math.min(1, s.t), x = s.sx + (PHSPOT.x - s.sx) * t, y = s.sy + (PHSPOT.y - s.sy) * t - Math.sin(t * Math.PI) * 20; drawMini(c, x - 14, y - 26, 28, 54, phoneById(cu.visit.model).body, { off: true, crack: cu.visit.faults[0] === 'crack', seed: cu.visit.seed }); }
    w.drawCounterBase(c); this.drawItems(c);
    if (cu && cu.phoneOn && !this.slide) { const m = phoneById(cu.visit.model); R(c, 'rgba(0,0,0,.35)', PHSPOT.x - 12, PHSPOT.y - 20, 32, 56); drawMini(c, PHSPOT.x - 14, PHSPOT.y - 26, 28, 54, m.body, { off: true, crack: cu.visit.faults[0] === 'crack' && !cu.repaired, seed: cu.visit.seed }); if (this.hot(this.mx, this.my) === 'phone') { ring(c, PHSPOT.x, PHSPOT.y, 30, '#ffe2a0'); } }
    this.bills.forEach(b => { if (b.t < 0) return; const t = b.t, x = b.sx + (b.ex - b.sx) * t, y = b.sy + (b.ey - b.sy) * t - Math.sin(t * Math.PI) * 30; R(c, '#2a4a2a', x - 7, y - 3, 15, 8); R(c, '#6a9a5a', x - 6, y - 2, 13, 6); R(c, '#3a6a3a', x - 1, y - 1, 3, 4); });
    w.light(c);
    this.drawHud(c); this.drawDlg(c);
    if (this.titleT > 0) { const a = Math.min(1, this.titleT * 1.2, (3.5 - this.titleT) * 3); R(c, 'rgba(8,6,4,' + 0.8 * Math.min(1, this.titleT / 1.5) + ')', 0, 0, W, H); const al = Math.min(1, this.titleT); c.globalAlpha = al; text(c, 'ДЕНЬ ' + S.day, 320, 130, '#ffd23c', { align: 'center', outline: '#000' }); text(c, WEEKDAYS[(S.day - 1) % 7] + ' · ' + WEATHER_NAMES[S.weather], 320, 150, '#f4ead5', { align: 'center' }); text(c, 'Мастерская открывается в 09:00', 320, 172, '#b8a888', { align: 'center', shadow: 0 }); c.globalAlpha = 1; }
    if (this.panelId) this.drawPanel(c);
    if (this.closeConfirm) { R(c, 'rgba(0,0,0,.6)', 0, 0, W, H); panel(c, 170, 130, 300, 90); text(c, 'Закрыть мастерскую на сегодня?', 320, 144, '#fff', { align: 'center' }); text(c, 'День закончится досрочно.', 320, 160, '#b8a888', { align: 'center', shadow: 0 }); button(c, 200, 190, 110, 20, 'Закрыть', inside(this.mx, this.my, 200, 190, 110, 20), { col: '#6a3a3a' }); button(c, 330, 190, 110, 20, 'Отмена', inside(this.mx, this.my, 330, 190, 110, 20)); }
    if (S.blackout > 0) { R(c, 'rgba(0,0,10,.25)', 0, 0, W, H); }
    if (this.flash > 0) R(c, 'rgba(255,240,180,' + this.flash * 0.3 + ')', 0, 0, W, H);
  }
  drawItems(c: any) {
    const t = this.t, w = this.world;
    // касса
    R(c, 'rgba(0,0,0,.35)', REG.x + 4, REG.y + 10, REG.w, REG.h - 4); rr(c, REG.x, REG.y + 28, REG.w, 44, 4, '#2a2218'); rr(c, REG.x + 1, REG.y + 29, REG.w - 2, 42, 3, '#9a8a6a'); R(c, '#c4b48e', REG.x + 3, REG.y + 30, REG.w - 6, 1);
    rr(c, REG.x + 30, REG.y + 52, 46, 14, 3, '#6a5a3e'); R(c, '#2a2218', REG.x + 46, REG.y + 57, 14, 3); // ящик
    for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) R(c, j ? '#4a6a4a' : '#d8d0b8', REG.x + 8 + i * 11, REG.y + 34 + j * 7, 9, 5);
    rr(c, REG.x + 14, REG.y, 78, 30, 4, '#2a2218'); rr(c, REG.x + 15, REG.y + 1, 76, 28, 3, '#7a6a4e'); rr(c, REG.x + 20, REG.y + 5, 66, 17, 2, '#0e1a12'); R(c, '#14281c', REG.x + 21, REG.y + 6, 64, 15);
    text(c, money(S.money), REG.x + 83, REG.y + 10, '#6fe08a', { align: 'right', shadow: 0 }); R(c, 'rgba(100,255,140,.08)', REG.x + 21, REG.y + 6, 64, 6);
    R(c, '#f4f0e0', REG.x + 96, REG.y - 8, 8, 16); for (let i = 0; i < 3; i++) R(c, '#9a9a9a', REG.x + 97, REG.y - 6 + i * 4, 6, 1);
    circle(c, REG.x + 100, REG.y + 40, 5, '#d9a93c'); R(c, '#fff0a0', REG.x + 98, REG.y + 37, 2, 2);
    // блокнот
    R(c, 'rgba(0,0,0,.3)', NOTE.x + 3, NOTE.y + 4, NOTE.w, NOTE.h); R(c, '#e8e0c4', NOTE.x, NOTE.y, NOTE.w, NOTE.h); R(c, '#d6cca8', NOTE.x + NOTE.w / 2, NOTE.y, 1, NOTE.h); R(c, '#bfb48e', NOTE.x, NOTE.y + NOTE.h - 2, NOTE.w, 2);
    for (let i = 0; i < 6; i++) { R(c, 'rgba(100,130,190,.35)', NOTE.x + 4, NOTE.y + 8 + i * 7, NOTE.w - 8, 1); } for (let i = 0; i < 7; i++) circle(c, NOTE.x + 2, NOTE.y + 6 + i * 7, 1, '#444');
    const cu = this.cur; if (cu && cu.visit.kind === 'repair') { text(c, '№' + cu.id + ' ' + phoneById(cu.visit.model).name, NOTE.x + 6, NOTE.y + 3, '#2a2a5a', { shadow: 0 }); if (cu.price) text(c, money(cu.price), NOTE.x + 6, NOTE.y + 12, '#2a6a2a', { shadow: 0 }); for (let i = 0; i < 3; i++) R(c, '#4a4a7a', NOTE.x + 6, NOTE.y + 25 + i * 7, 30 + (i * 17) % 30, 1); } else for (let i = 0; i < 5; i++) R(c, '#6a6a9a', NOTE.x + 6, NOTE.y + 10 + i * 7, 30 + (i * 23) % 40, 1);
    R(c, '#b8452f', NOTE.x + NOTE.w - 4, NOTE.y + 10, 3, 38); R(c, '#2a2a2a', NOTE.x + NOTE.w - 4, NOTE.y + 8, 3, 3); R(c, '#f2d24a', NOTE.x + NOTE.w - 24, NOTE.y - 6, 18, 16); R(c, '#d8b82a', NOTE.x + NOTE.w - 24, NOTE.y + 8, 18, 2);
    // монитор
    const pc = upg('pc'); R(c, 'rgba(0,0,0,.35)', MON.x + 6, MON.y + 10, MON.w, MON.h - 6);
    R(c, pc ? '#9aa2ac' : '#7a7a6a', MON.x + 50, MON.y + 78, 32, 14); R(c, pc ? '#c4ccd6' : '#a09a88', MON.x + 36, MON.y + 88, 60, 5); R(c, '#1a1c22', MON.x + 62, MON.y + 70, 8, 12);
    rr(c, MON.x, MON.y, MON.w, 76, 4, '#0c0d10'); rr(c, MON.x + 1, MON.y + 1, MON.w - 2, 74, 3, pc ? '#2a2e36' : '#c4b898'); const sx = MON.x + (pc ? 4 : 6), sy = MON.y + (pc ? 4 : 6), sw = MON.w - (pc ? 8 : 12), sh = pc ? 62 : 58;
    R(c, '#0a1620', sx, sy, sw, sh); R(c, '#15324a', sx, sy, sw, 10); for (let i = 0; i < 4; i++) { R(c, i === 0 ? '#e0a93c' : '#2a5a7a', sx + 4 + i * 22, sy + 14, 18, 18); R(c, '#9ad0ff', sx + 6 + i * 22, sy + 17, 14, 3); } R(c, '#1a4a6a', sx + 4, sy + 36, sw - 8, 4); R(c, '#1a4a6a', sx + 4, sy + 43, sw - 24, 4); text(c, 'ЗАПЧАСТИ', sx + 3, sy + 1, '#9ad0ff', { shadow: 0 });
    if (S.orders.length && ((t * 2) | 0) % 2) { circle(c, sx + sw - 7, sy + 14, 4, '#e0453a'); text(c, String(S.orders.length), sx + sw - 9, sy + 11, '#fff', { shadow: 0 }); } if (((t * 1.5) | 0) % 2) R(c, '#9aff9a', sx + 56, sy + 49, 4, 6);
    R(c, 'rgba(120,200,255,.07)', sx, sy, sw, 20); R(c, 'rgba(255,255,255,.1)', sx + 4, sy + 2, 3, sh - 4); R(c, ((t * 0.7) | 0) % 2 ? '#5aff7a' : '#1a3a24', MON.x + MON.w - 12, MON.y + 69, 3, 2);
    if (pc >= 2) { rr(c, MON.x - 52, MON.y + 22, 46, 38, 3, '#0c0d10'); R(c, '#0a2030', MON.x - 49, MON.y + 25, 40, 28); R(c, '#e0a93c', MON.x - 46, MON.y + 29, 14, 3); for (let i = 0; i < 3; i++) R(c, '#3a8ac0', MON.x - 46, MON.y + 35 + i * 5, 30 - i * 6, 2); R(c, '#4a4e58', MON.x - 33, MON.y + 60, 12, 8); }
    // клавиатура
    rr(c, 456, 342, 110, 16, 2, '#14151a'); for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) R(c, '#cfd0c8', 459 + i * 7.5, 344 + j * 6, 6, 5); rr(c, 574, 345, 12, 16, 5, '#2a2c32');
    // кружка
    rr(c, 590, 296, 22, 22, 4, '#0c0a08'); rr(c, 591, 297, 20, 20, 3, '#c8c0b0'); R(c, '#2a1a10', 593, 298, 16, 3); R(c, '#6a3a1a', 594, 299, 14, 1); ring(c, 614, 307, 5, '#c8c0b0'); R(c, '#b8452f', 591, 309, 20, 3);
    w.steam.forEach(s => { R(c, 'rgba(255,255,255,' + s.a * 0.35 + ')', s.x, s.y + 10, 2, 3); });
    // лампа на прилавке
    const nl = upg('lamp'); R(c, 'rgba(0,0,0,.3)', 262, 324, 40, 8); rr(c, 258, 322, 34, 8, 3, '#1a1c22'); R(c, '#4a4e58', 260, 322, 30, 1); line(c, 275, 322, 262, 292, '#26262c', 4); line(c, 275, 322, 262, 292, '#6a6e78', 1); line(c, 262, 292, 286, 270, '#26262c', 4); line(c, 262, 292, 286, 270, '#6a6e78', 1); trap(c, 290, 266, 12, 30, 14, nl ? '#e8e8ee' : '#8a9a6a'); R(c, nl ? '#fff6d0' : '#ffe6a0', 278, 278, 26, 3);
    // микроскоп
    if (upg('micro')) { R(c, 'rgba(0,0,0,.35)', 212, 335, 34, 8); rr(c, 208, 328, 32, 10, 3, '#2a2c34'); R(c, '#e8e8ee', 222, 292, 6, 38); line(c, 224, 296, 236, 308, '#3a3c44', 6); trap(c, 235, 296, 10, 6, 22, '#d6d8de'); R(c, '#2a2c34', 230, 286, 10, 8); R(c, '#9ad0ff', 233, 304, 4, 3); }
    // набор инструментов
    R(c, 'rgba(0,0,0,.35)', 24, 346, 100, 12); rr(c, 20, 338, 100, 18, 3, '#2a2a30'); rr(c, 22, 340, 96, 14, 2, '#3a3a44'); for (let i = 0; i < 6; i++) { R(c, ['#c8402a', '#2f6fb0', '#c0c6ce', '#e0b030', '#555a64', '#c8402a'][i], 26 + i * 15, 342, 5, 10); R(c, '#b0b8c0', 27 + i * 15, 342, 2, 3); }
    // калькулятор и ручка
    rr(c, 250, 342, 22, 16, 2, '#2a2c34'); R(c, '#9ac8a0', 252, 344, 18, 4); for (let i = 0; i < 6; i++) R(c, '#cfd0c8', 253 + (i % 3) * 6, 350 + Math.floor(i / 3) * 4, 4, 3);
    // подсветка горячих точек
    const h = this.hot(this.mx, this.my); if (h && !this.dlg && !this.panelId && h !== 'phone') { const r = HOT.find(x => x[0] === h)[1]; c.fillStyle = 'rgba(255,226,160,.9)'; for (let i = 0; i < r.w; i += 4) { c.fillRect(r.x + i, r.y - 1, 2, 1); c.fillRect(r.x + i, r.y + r.h, 2, 1); } for (let i = 0; i < r.h; i += 4) { c.fillRect(r.x - 1, r.y + i, 1, 2); c.fillRect(r.x + r.w, r.y + i, 1, 2); } }
  }
  drawHud(c: any) {
    // потолочная панель: репутация, время
    R(c, 'rgba(12,8,6,.55)', 0, 0, W, 13); stars(c, 6, 3, Math.round(S.rep / 20)); text(c, Math.round(S.rep) + '', 60, 3, '#ffe2a0', { shadow: 0 }); text(c, fmtTime(S.min) + '  ДЕНЬ ' + S.day, 130, 3, '#f4ead5', { shadow: 0 });
    const cu = this.cur; if (cu && cu.accepted) text(c, 'Заказ №' + cu.id + ' ' + money(cu.price), 300, 3, '#9aff9a', { shadow: 0 }); else text(c, S.open ? 'Ждём клиентов...' : '', 300, 3, '#b8a888', { shadow: 0 });
    if (!cu) text(c, 'Очередь: ' + S.queue.length, 470, 3, '#b8a888', { shadow: 0 });
    const gh = inside(this.mx, this.my, 616, 1, 20, 11); R(c, gh ? '#6a5a48' : '#3a3026', 616, 1, 20, 11); text(c, '||', 626, 3, '#fff', { align: 'center', shadow: 0 });
    // подсказка наведения
    const h = this.hot(this.mx, this.my); if (h && !this.dlg && !this.panelId && this.mode !== 'price') { const t = HNAME[h] + (h === 'phone' ? (this.cur.accepted ? ' — к работе' : '') : ''); const w2 = t.length * 8 + 8; R(c, 'rgba(10,8,6,.85)', Math.min(W - w2 - 2, this.mx + 12), this.my + 14, w2, 12); text(c, t, Math.min(W - w2 + 2, this.mx + 16), this.my + 16, '#ffe2a0', { shadow: 0 }); }
    // обучение
    if (S.tut && S.day === 1 && this.titleT <= 0 && !this.panelId) { const hint = this.tutHint(); if (hint) { const ls = wrap(hint, 50); const hh = ls.length * 10 + 10; R(c, 'rgba(10,8,6,.9)', 120, 18, 400, hh); R(c, '#e0a93c', 120, 18, 400, 1); R(c, '#e0a93c', 120, 18 + hh - 1, 400, 1); ls.forEach((l, i) => text(c, l, 320, 23 + i * 10, '#fff2c8', { align: 'center', shadow: 0 })); } }
  }
  tutHint() {
    const c = this.cur; if (!c) return 'Добро пожаловать в «Мастерскую»! Скоро придёт первый клиент. Деньги — на кассе, время — на часах, магазин запчастей — на компьютере справа.';
    if (this.dlg) return 'Клиент говорит. Кликните, чтобы ускорить текст, затем выберите ответ.';
    if (this.mode === 'price') return 'Цена = стоимость деталей + работа. Ориентир уже показан. Клиент может торговаться: не завышайте цену слишком сильно.';
    if (c.phase === 'waiting') return 'Цена согласована. Кликните по телефону на прилавке, чтобы перейти к ремонту на рабочем столе.';
    if (c.phase === 'deliver') return 'Телефон починен! Верните его клиенту и получите оплату.';
    return '';
  }
  drawDlg(c: any) {
    const d = this.dlg, cu = this.cur;
    if (d && d.text) {
      const lines = wrap(d.text.slice(0, d.n), 30), full = wrap(d.text, 30), bh = full.length * 11 + 22, bx = 372, by = Math.max(18, 60 - bh / 2 + 10);
      R(c, 'rgba(0,0,0,.35)', bx + 3, by + 3, 258, bh); R(c, '#14100c', bx - 1, by - 1, 260, bh + 2); R(c, '#f4ead5', bx, by, 258, bh); R(c, '#e0d4b4', bx, by + bh - 3, 258, 3); for (let i = 0; i < 6; i++) R(c, '#14100c', bx - 1 - i, by + 14 + i, 1, 1); trap(c, bx - 6, by + 18, 2, 12, 6, '#14100c');
      text(c, cu.cust.name, bx + 6, by + 4, '#8a3a2a', { shadow: 0 }); lines.forEach((l, i) => text(c, l, bx + 6, by + 16 + i * 11, '#201810', { shadow: 0 }));
      if (d.n >= d.text.length && !d.choices) text(c, '▼', bx + 246, by + bh - 12, '#8a3a2a', { shadow: 0 });
    }
    if (d && d.choices && d.n >= d.text.length) { panel(c, 124, 260, 392, 12 + d.choices.length * 22 - 6 + 6, { bg: '#1c1612' }); d.choices.forEach((ch: any, i: number) => { const hv = inside(this.mx, this.my, 130, 266 + i * 22, 380, 19); R(c, hv ? '#5a4630' : '#2e2418', 130, 266 + i * 22, 380, 19); R(c, hv ? '#ffd890' : '#6a5a48', 130, 266 + i * 22, 2, 19); text(c, ch.t, 140, 271 + i * 22, hv ? '#fff2c8' : '#e0d4b4', { shadow: 0 }); }); }
    if (this.mode === 'price') this.drawPrice(c);
  }
  drawPrice(c: any) {
    const cu = this.cur, v = cu.visit, fair = fairPrice(v); panel(c, 126, 236, 388, 100, { bg: '#1c1612' });
    text(c, 'Цена ремонта: ' + phoneById(v.model).name, 320, 242, '#ffd23c', { align: 'center', shadow: 0 });
    text(c, v.diagnosed ? 'Ориентир: ' + money(fair * 0.8) + ' - ' + money(fair * 1.3) + '. Детали: ' + money(partsCost(v)) : 'Ориентир неизвестен — сначала осмотрите телефон!', 320, 254, v.diagnosed ? '#9ad0ff' : '#ff9a8a', { align: 'center', shadow: 0 });
    [[-500, 150], [-100, 195], [100, 345], [500, 390]].forEach(([dv, px]) => button(c, px, 270, 44, 20, (dv > 0 ? '+' : '') + dv, inside(this.mx, this.my, px, 270, 44, 20)));
    rr(c, 242, 268, 154, 24, 3, '#0a0806'); text(c, money(this.price), 320, 275, '#6fe08a', { align: 'center', shadow: 0 });
    button(c, 245, 300, 150, 22, 'Назвать цену', inside(this.mx, this.my, 245, 300, 150, 22), { col: '#3a6a3a' }); button(c, 400, 300, 100, 22, 'Назад', inside(this.mx, this.my, 400, 300, 100, 22));
    text(c, 'Попытка ' + (cu.tries + 1) + ' из 3', 140, 306, '#8a7a68', { shadow: 0 });
  }
  drawPanel(c: any) {
    R(c, 'rgba(0,0,0,.55)', 0, 0, W, H); const id = this.panelId; panel(c, 120, 50, 400, 240, { bg: '#1e1812' }); const L = (s: string, i: number, col = '#e0d4b4') => text(c, s, 136, 82 + i * 12, col, { shadow: 0 });
    text(c, 'кликните, чтобы закрыть', 320, 276, '#7a6a58', { align: 'center', shadow: 0 });
    if (id === 'note') { text(c, 'БЛОКНОТ: ЗАКАЗЫ', 320, 60, '#ffd23c', { align: 'center' }); const cu = this.cur; let i = 0; if (cu && cu.visit.kind === 'repair') { L('Заказ №' + cu.id + ': ' + cu.cust.name, i++); L('Модель: ' + phoneById(cu.visit.model).name, i++); L('Жалоба: ' + cu.visit.complaint.slice(0, 44), i++, '#9ad0ff'); L('Цена: ' + (cu.price ? money(cu.price) : 'не назначена'), i++, '#9aff9a'); L('Статус: ' + (cu.repaired ? 'готов' : cu.accepted ? 'в работе' : 'ожидает'), i++); } else L('Сейчас нет активного заказа.', i++); i++; L('Сегодня в очереди: ' + S.queue.length, i++); L('Выполнено сегодня: ' + S.log.repairs, i++); i++; L('Доставки:', i++, '#ffd23c'); if (!S.orders.length) L('нет заказов', i++, '#8a7a68'); S.orders.slice(0, 4).forEach((o: any) => L((o.day > S.day ? 'завтра' : 'сегодня') + ' ' + fmtTime(o.min) + (o.express ? ' (экспресс)' : ''), i++)); }
    if (id === 'reg') { text(c, 'КАССА', 320, 60, '#ffd23c', { align: 'center' }); let i = 0; L('В кассе: ' + money(S.money), i++, '#9aff9a'); L('Доход за день: ' + money(S.log.income), i++); L('Расходы за день: ' + money(S.log.exp), i++, '#ff9a8a'); L('Чаевые: ' + money(S.log.tips), i++); i++; L('Аренда в конце дня: ' + money(require_rent()), i++, '#ffd23c'); L('Репутация: ' + Math.round(S.rep) + '/100', i++); i++; L('Последние отзывы:', i++); S.reviews.slice(0, 3).forEach((r: any) => { stars(c, 136, 82 + i * 12, r.stars); L('  ' + '        ' + r.name.slice(0, 12), i++); }); }
    if (id === 'shelf') { text(c, 'СКЛАД ЗАПЧАСТЕЙ', 320, 60, '#ffd23c', { align: 'center' }); let i = 0; const keys = Object.keys(S.inv).sort(); if (!keys.length) L('Склад пуст. Закажите запчасти на компьютере.', i++, '#ff9a8a'); keys.slice(0, 14).forEach(k => { const [m, t] = k.split(':'); const nm = k === 'mic' ? 'Микрофон (универсальный)' : (PHONES.find(p => p.id === m).name + ': ' + PART_TYPES[t][0]); L(nm + '  x' + S.inv[k], i++); }); }
    if (id === 'show') { text(c, 'ВИТРИНА: АКСЕССУАРЫ', 320, 60, '#ffd23c', { align: 'center' }); let i = 0; ACCS.forEach(a => L(a.name + ': ' + (S.acc[a.id] || 0) + ' шт. (цена ' + money(a.sell) + ')', i++)); i++; L('Вместимость: ' + accCap() + ' на вид', i++, '#8a7a68'); L('Закупка — на компьютере.', i++, '#8a7a68'); }
    if (id === 'cal') { text(c, 'КАЛЕНДАРЬ', 320, 60, '#ffd23c', { align: 'center' }); let i = 0; L('День ' + S.day + ', ' + WEEKDAYS[(S.day - 1) % 7], i++); L('Погода: ' + WEATHER_NAMES[S.weather], i++); L('Часы работы: 09:00 - 20:00', i++); i++; L('Аренда сегодня: ' + money(require_rent()), i++, '#ffd23c'); L('Коммуналка и свет: ~' + money(250 + upg('pc') * 40 + upg('lamp') * 30), i++); i++; if (S.hist.length) { L('Прибыль по дням:', i++); S.hist.slice(-6).forEach((h: any) => L('День ' + h.day + ': ' + money(h.profit), i++, h.profit >= 0 ? '#9aff9a' : '#ff9a8a')); } }
  }
}
import { nextRent } from './state';
function require_rent() { return nextRent(); }
