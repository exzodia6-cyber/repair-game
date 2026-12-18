// @ts-nocheck
// Компьютер: интернет-магазин запчастей (доставка, поставщики, резервы), аксессуары, улучшения, склад и отзывы
import { W, H, R, P, rr, line, circle, text, wrap, panel, button, stars, inside, money, fmtTime, shade } from './gfx';
import { S, upg, buyPrice, addMoney, addRep, toast, accCap, save, fmtAbs, fmtDur } from './state';
import { PHONES, PART_TYPES, PART_ORDER, ACCS, UPGRADES, WEATHER_NAMES } from './data';
import { A } from './audio';
import * as O from './orders';

const TABS = ['Запчасти', 'Аксессуары', 'Улучшения', 'Склад', 'Отзывы'];
export class Computer {
  game: any; tab = 0; model = 0; cart: any = {}; express = false; sup = 1; hits: any[] = []; mx = 0; my = 0; t = 0; scroll = 0; back: any = null; focus = '';
  constructor(game: any) { this.game = game; }
  enter(a: any = {}) {
    this.tab = 0; this.cart = this.cart || {}; this.back = a && a.back || null; this.focus = '';
    if (a && a.focus) { this.focus = a.focus; if (a.focus !== 'mic') { const i = PHONES.findIndex(p => p.id === a.focus.split(':')[0]); if (i >= 0) this.model = i; } }
    A.sfx('boot');
  }
  update(dt: number) { this.t += dt; this.mx = this.game.mx; this.my = this.game.my; }
  hb(c: any, x: number, y: number, w: number, h: number, label: string, f: any, o: any = {}) { const hv = inside(this.mx, this.my, x, y, w, h); button(c, x, y, w, h, label, hv, o); if (!o.disabled) this.hits.push({ x, y, w, h, f }); }
  quote() { return O.quote(this.cart, this.express, O.SUPS[this.sup].id); }
  add(key: string, n = 1) { this.cart[key] = Math.max(0, (this.cart[key] || 0) + n); if (!this.cart[key]) delete this.cart[key]; A.sfx('tick'); }
  draw(c: any) {
    this.hits = []; const pc = upg('pc');
    R(c, '#1a1612', 0, 0, W, H); R(c, '#2a2218', 0, 0, W, 6);
    rr(c, 8, 4, 624, 346, 10, pc ? '#262a32' : '#b8aa88'); rr(c, 14, 10, 612, 334, 4, '#0a0a0e'); R(c, '#0d1a26', 16, 12, 608, 330);
    R(c, '#14324c', 16, 12, 608, 16); text(c, 'МаркетЗапчастей.ру — магазин для мастеров', 22, 16, '#9ad0ff', { shadow: 0 });
    this.hb(c, 592, 14, 28, 12, 'X', () => this.game.go('shop', { from: 'computer', back: this.back }), { col: '#8a3a30' });
    text(c, 'Баланс: ' + money(S.money), 580, 32, '#6fe08a', { align: 'right', shadow: 0 }); text(c, WEATHER_NAMES[S.weather], 400, 32, S.weather === 'rain' || S.weather === 'storm' ? '#ff9a8a' : '#7a9ab0', { shadow: 0 });
    TABS.forEach((t, i) => this.hb(c, 20 + i * 100, 30, 96, 16, t, () => { this.tab = i; this.scroll = 0; A.sfx('click'); }, { col: this.tab === i ? '#2f6a9a' : '#1d3550' }));
    const y0 = 54;
    if (this.tab === 0) this.parts(c, y0); if (this.tab === 1) this.accs(c, y0); if (this.tab === 2) this.upgrades(c, y0); if (this.tab === 3) this.stock(c, y0); if (this.tab === 4) this.reviews(c, y0);
    if (this.tab <= 1) this.cartBar(c);
    if (((this.t * 2) | 0) % 2) R(c, '#9ad0ff', 20, 334, 4, 6);
    R(c, 'rgba(255,255,255,.04)', 16, 12, 608, 60);
  }
  parts(c: any, y0: number) {
    PHONES.forEach((m, i) => this.hb(c, 20 + i * 118, y0, 114, 16, m.name, () => { this.model = i; A.sfx('tick'); }, { col: this.model === i ? '#3a7a4a' : '#24384a' }));
    const m = PHONES[this.model]; ['Деталь', 'Цена', 'Склад', 'Своб.', 'В пути', 'В заказ'].forEach((h, i) => text(c, h, [24, 230, 300, 360, 420, 500][i], y0 + 22, '#7a9ab0', { shadow: 0 }));
    PART_ORDER.forEach((t, i) => {
      const y = y0 + 32 + i * 21, key = t === 'mic' ? 'mic' : m.id + ':' + t, free = O.freeCount(key), tot = S.inv[key] || 0, inc = O.incoming(key); R(c, this.focus === key ? '#2a4a2a' : i % 2 ? '#112436' : '#0f1f2e', 20, y, 600, 19);
      text(c, PART_TYPES[t][0] + (t === 'mic' ? ' (универс.)' : ''), 24, y + 6, '#e8f0f8', { shadow: 0 }); text(c, money(buyPrice(m.id, t)), 230, y + 6, '#ffd23c', { shadow: 0 }); text(c, 'x' + tot, 300, y + 6, tot ? '#9aff9a' : '#ff9a8a', { shadow: 0 }); text(c, String(free), 364, y + 6, free > 0 ? '#9aff9a' : '#ff9a8a', { shadow: 0 }); text(c, String(inc), 428, y + 6, inc ? '#6ad0ff' : '#5a6a78', { shadow: 0 });
      this.hb(c, 470, y + 1, 20, 17, '-', () => this.add(key, -1)); text(c, String(this.cart[key] || 0), 512, y + 6, '#fff', { align: 'center', shadow: 0 }); this.hb(c, 534, y + 1, 20, 17, '+', () => this.add(key, 1), { col: '#3a6a3a' });
    });
    // быстрые кнопки: что нужно для принятых заказов
    const need: any[] = []; S.jobs.forEach((j: any) => { if (j.closed || j.fixed) return; j.keys.forEach((k: string) => { if (!j.res[k] && O.incoming(k) + O.freeCount(k) <= (need.filter(x => x.k === k).length) && !need.some(x => x.j === j && x.k === k)) need.push({ j, k }); }); });
    text(c, need.length ? 'Нужно для заказов:' : 'Для принятых заказов всё есть или заказано.', 24, y0 + 204, need.length ? '#ffb060' : '#5a8a6a', { shadow: 0 });
    need.slice(0, 3).forEach((n, i) => this.hb(c, 24 + i * 196, y0 + 216, 192, 16, '№' + n.j.no + ' ' + O.keyInfo(n.k).short + ' ' + O.keyInfo(n.k).name.split(' ').slice(-2).join(' '), () => { this.cart[n.k] = Math.max(this.cart[n.k] || 0, 1); const i2 = PHONES.findIndex(p => p.id === n.k.split(':')[0]); if (i2 >= 0) this.model = i2; this.focus = n.k; A.sfx('tick'); }, { col: '#5a4630' }));
  }
  accs(c: any, y0: number) {
    text(c, 'Аксессуары для продажи клиентам. Вместимость каждого вида: ' + accCap() + ' шт.', 24, y0 + 4, '#7a9ab0', { shadow: 0 });
    ACCS.forEach((a, i) => { const y = y0 + 22 + i * 26, key = 'acc:' + a.id; R(c, i % 2 ? '#112436' : '#0f1f2e', 20, y, 600, 24); text(c, a.name, 24, y + 8, '#e8f0f8', { shadow: 0 }); text(c, 'закупка ' + money(a.cost), 190, y + 8, '#ffd23c', { shadow: 0 }); text(c, 'продажа ' + money(a.sell), 330, y + 8, '#9aff9a', { shadow: 0 }); text(c, 'на складе: ' + (S.acc[a.id] || 0), 480, y + 8, '#9ad0ff', { shadow: 0 }); this.hb(c, 560, y + 3, 18, 18, '-', () => this.add(key, -1)); text(c, String(this.cart[key] || 0), 588, y + 8, '#fff', { align: 'center', shadow: 0 }); this.hb(c, 598, y + 3, 18, 18, '+', () => this.add(key, 1), { col: '#3a6a3a' }); });
  }
  upgrades(c: any, y0: number) {
    UPGRADES.forEach((u, i) => {
      const y = y0 + 4 + i * 33, lv = upg(u.id), next = u.lv[lv]; R(c, i % 2 ? '#112436' : '#0f1f2e', 20, y, 600, 31);
      text(c, u.name, 26, y + 5, '#e8f0f8', { shadow: 0 }); text(c, 'ур. ' + lv + '/' + u.lv.length, 250, y + 5, '#9ad0ff', { shadow: 0 }); text(c, next ? next.d : u.lv[lv - 1].d + ' (макс.)', 26, y + 18, '#8aa0b0', { shadow: 0 });
      if (next) this.hb(c, 500, y + 4, 112, 22, money(next.p), () => { if (S.money < next.p) { toast('Не хватает денег!', 'bad'); A.sfx('error'); return; } addMoney(-next.p); S.upg[u.id] = lv + 1; if (u.id === 'reno') addRep(10); if (u.id === 'show') addRep(2); A.sfx('cash'); toast('Куплено: ' + u.name, 'good'); save(); }, { col: S.money >= next.p ? '#3a6a3a' : '#5a3a3a' }); else text(c, 'КУПЛЕНО', 556, y + 11, '#6fe08a', { align: 'center', shadow: 0 });
    });
  }
  stock(c: any, y0: number) {
    text(c, 'ЗАПЧАСТИ НА СКЛАДЕ', 24, y0 + 2, '#ffd23c', { shadow: 0 }); ['всего', 'резерв', 'своб.', 'в пути'].forEach((h, i) => text(c, h, [250, 300, 356, 404][i], y0 + 2, '#7a9ab0', { shadow: 0 }));
    const keys = Array.from(new Set([...Object.keys(S.inv), ...S.ships.flatMap((s: any) => Object.keys(s.items).filter((k: string) => !k.startsWith('acc:')))])).sort();
    if (!keys.length) text(c, 'пусто', 24, y0 + 16, '#8a7a68', { shadow: 0 });
    keys.slice(0, 11).forEach((k: string, i: number) => { const y = y0 + 15 + i * 11, tot = S.inv[k] || 0, rs = O.reservedCount(k); text(c, O.keyInfo(k).name.slice(0, 24), 24, y, '#e8f0f8', { shadow: 0 }); text(c, String(tot), 258, y, '#fff', { shadow: 0 }); text(c, String(rs), 308, y, rs ? '#ffd23c' : '#5a6a78', { shadow: 0 }); text(c, String(tot - rs), 364, y, tot - rs > 0 ? '#9aff9a' : '#ff9a8a', { shadow: 0 }); text(c, String(O.incoming(k)), 412, y, O.incoming(k) ? '#6ad0ff' : '#5a6a78', { shadow: 0 }); });
    text(c, 'АКСЕССУАРЫ', 470, y0 + 2, '#ffd23c', { shadow: 0 }); ACCS.forEach((a, j) => text(c, a.name + ' x' + (S.acc[a.id] || 0), 470, y0 + 16 + j * 11, '#e8f0f8', { shadow: 0 }));
    text(c, 'ДОСТАВКИ', 24, y0 + 148, '#ffd23c', { shadow: 0 }); if (!S.ships.length) text(c, 'нет активных заказов', 24, y0 + 162, '#8a7a68', { shadow: 0 });
    S.ships.slice(0, 6).forEach((o: any, j: number) => { const s = O.SUPS.find((x: any) => x.id === o.sup) || O.SUPS[1]; text(c, s.name + ' · ' + (o.express ? 'срочно' : 'обычно') + ' · ' + Object.keys(o.items).length + ' поз. · ' + money(o.cost) + ' · прибытие ≈ ' + fmtAbs(o.eta) + (o.extra > 8 && O.nextVisit ? '' : ''), 24, y0 + 162 + j * 11, '#9ad0ff', { shadow: 0 }); });
  }
  reviews(c: any, y0: number) {
    text(c, 'Репутация: ' + Math.round(S.rep) + '/100', 24, y0 + 2, '#ffd23c', { shadow: 0 }); stars(c, 240, y0 + 1, Math.round(S.rep / 20));
    if (!S.reviews.length) text(c, 'Отзывов пока нет.', 24, y0 + 22, '#8a7a68', { shadow: 0 });
    S.reviews.slice(0, 9).forEach((r: any, i: number) => { const y = y0 + 18 + i * 30; R(c, i % 2 ? '#112436' : '#0f1f2e', 20, y, 600, 28); stars(c, 24, y + 4, r.stars); text(c, r.name + ' (день ' + r.day + ')', 90, y + 4, '#9ad0ff', { shadow: 0 }); text(c, r.text.slice(0, 70), 24, y + 16, '#e8f0f8', { shadow: 0 }); });
  }
  cartBar(c: any) {
    R(c, '#0a1824', 16, 288, 608, 54); const q = this.quote(), n = q.kinds;
    text(c, 'Детали ' + money(q.parts) + ' + доставка ' + money(q.fee) + ' = ИТОГО ' + money(q.total), 24, 292, '#e8f0f8', { shadow: 0 });
    text(c, n ? q.sup.name + ': прибытие ≈ ' + fmtAbs(q.eta) + ' (через ' + fmtDur(q.mins) + ')' + (S.weather === 'rain' ? ' · дождь' : S.weather === 'storm' ? ' · ливень, возможна задержка' : '') : 'Корзина пуста — добавьте позиции. Можно объединять в одну доставку.', 24, 303, n ? '#9ad0ff' : '#6a7a88', { shadow: 0 });
    this.hb(c, 24, 318, 170, 20, 'Поставщик: ' + O.SUPS[this.sup].name.slice(0, 11), () => { this.sup = (this.sup + 1) % O.SUPS.length; A.sfx('click'); }, { col: '#24384a' });
    this.hb(c, 200, 318, 190, 20, this.express ? 'СРОЧНАЯ 15–45 мин' : 'Обычная 1–3 часа', () => { this.express = !this.express; A.sfx('click'); }, { col: this.express ? '#8a5a2a' : '#24384a' });
    this.hb(c, 396, 318, 130, 20, 'Оплатить', () => this.checkout(), { col: '#3a6a3a', disabled: !n }); this.hb(c, 532, 318, 84, 20, 'Очистить', () => { this.cart = {}; A.sfx('tick'); }, { disabled: !n });
  }
  checkout() {
    const q = this.quote(); const s = O.placeShip(this.cart, this.express, O.SUPS[this.sup].id);
    if (s === 'money') { toast('Не хватает денег на заказ!', 'bad'); A.sfx('error'); return; } if (!s) return;
    this.cart = {}; A.sfx('cash'); toast('Заказ оплачен: курьер ≈ ' + fmtAbs(s.eta), 'good'); save();
  }
  onDown(x: number, y: number, btn: number) { for (let i = this.hits.length - 1; i >= 0; i--) { const h = this.hits[i]; if (inside(x, y, h.x, h.y, h.w, h.h)) { h.f(); return; } } }
  onKey(k: string) { if (k === 'escape') this.game.go('shop', { from: 'computer', back: this.back }); }
}
