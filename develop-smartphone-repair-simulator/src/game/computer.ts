// @ts-nocheck
// Компьютер: интернет-магазин запчастей, аксессуаров, улучшений, склад и отзывы
import { W, H, R, P, rr, line, circle, text, wrap, panel, button, stars, inside, money, fmtTime, shade } from './gfx';
import { S, upg, buyPrice, invCount, placeOrder, addMoney, addRep, toast, accCap, save } from './state';
import { PHONES, PART_TYPES, PART_ORDER, ACCS, UPGRADES } from './data';
import { A } from './audio';

const TABS = ['Запчасти', 'Аксессуары', 'Улучшения', 'Склад', 'Отзывы'];
export class Computer {
  game: any; tab = 0; model = 0; cart: any = {}; express = false; hits: any[] = []; mx = 0; my = 0; t = 0; scroll = 0;
  constructor(game: any) { this.game = game; }
  enter() { this.tab = 0; this.cart = {}; this.express = false; A.sfx('boot'); }
  update(dt: number) { this.t += dt; this.mx = this.game.mx; this.my = this.game.my; }
  total() { let s = 0; Object.keys(this.cart).forEach(k => { const q = this.cart[k]; if (k.startsWith('acc:')) s += ACCS.find(a => a.id === k.slice(4)).cost * q; else { const [m, t] = k === 'mic' ? [null, 'mic'] : k.split(':'); s += buyPrice(m || 'brio', t) * q; } }); return s; }
  fee() { return this.express ? (upg('pc') >= 2 ? 0.1 : 0.25) : 0; }
  hb(c: any, x: number, y: number, w: number, h: number, label: string, f: any, o: any = {}) { const hv = inside(this.mx, this.my, x, y, w, h); button(c, x, y, w, h, label, hv, o); if (!o.disabled) this.hits.push({ x, y, w, h, f }); }
  draw(c: any) {
    this.hits = []; const pc = upg('pc');
    R(c, '#1a1612', 0, 0, W, H); R(c, '#2a2218', 0, 0, W, 6);
    rr(c, 8, 4, 624, 346, 10, pc ? '#262a32' : '#b8aa88'); rr(c, 14, 10, 612, 334, 4, '#0a0a0e'); R(c, '#0d1a26', 16, 12, 608, 330);
    R(c, '#14324c', 16, 12, 608, 16); text(c, 'МаркетЗапчастей.ру — магазин для мастеров', 22, 16, '#9ad0ff', { shadow: 0 });
    this.hb(c, 592, 14, 28, 12, 'X', () => this.game.go('shop', { from: 'computer' }), { col: '#8a3a30' });
    text(c, 'Баланс: ' + money(S.money), 580, 32, '#6fe08a', { align: 'right', shadow: 0 });
    TABS.forEach((t, i) => this.hb(c, 20 + i * 100, 30, 96, 16, t, () => { this.tab = i; this.scroll = 0; A.sfx('click'); }, { col: this.tab === i ? '#2f6a9a' : '#1d3550' }));
    const y0 = 54;
    if (this.tab === 0) this.parts(c, y0); if (this.tab === 1) this.accs(c, y0); if (this.tab === 2) this.upgrades(c, y0); if (this.tab === 3) this.stock(c, y0); if (this.tab === 4) this.reviews(c, y0);
    if (this.tab <= 1) this.cartBar(c);
    if (((this.t * 2) | 0) % 2) R(c, '#9ad0ff', 20, 334, 4, 6);
    // курсор, блики
    R(c, 'rgba(255,255,255,.04)', 16, 12, 608, 60);
  }
  parts(c: any, y0: number) {
    PHONES.forEach((m, i) => this.hb(c, 20 + i * 118, y0, 114, 16, m.name, () => { this.model = i; A.sfx('tick'); }, { col: this.model === i ? '#3a7a4a' : '#24384a' }));
    const m = PHONES[this.model]; text(c, 'Деталь', 24, y0 + 24, '#7a9ab0', { shadow: 0 }); text(c, 'Цена', 250, y0 + 24, '#7a9ab0', { shadow: 0 }); text(c, 'Склад', 330, y0 + 24, '#7a9ab0', { shadow: 0 }); text(c, 'В заказ', 430, y0 + 24, '#7a9ab0', { shadow: 0 });
    PART_ORDER.forEach((t, i) => {
      const y = y0 + 36 + i * 22, key = t === 'mic' ? 'mic' : m.id + ':' + t; R(c, i % 2 ? '#112436' : '#0f1f2e', 20, y, 600, 20);
      text(c, PART_TYPES[t][0] + (t === 'mic' ? ' (универс.)' : ''), 24, y + 6, '#e8f0f8', { shadow: 0 }); text(c, money(buyPrice(m.id, t)), 250, y + 6, '#ffd23c', { shadow: 0 }); text(c, 'x' + (S.inv[key] || 0), 330, y + 6, (S.inv[key] || 0) ? '#9aff9a' : '#ff9a8a', { shadow: 0 });
      this.hb(c, 410, y + 2, 20, 16, '-', () => { if (this.cart[key] > 0) { this.cart[key]--; if (!this.cart[key]) delete this.cart[key]; A.sfx('tick'); } }); text(c, String(this.cart[key] || 0), 450, y + 6, '#fff', { align: 'center', shadow: 0 }); this.hb(c, 470, y + 2, 20, 16, '+', () => { this.cart[key] = (this.cart[key] || 0) + 1; A.sfx('tick'); }, { col: '#3a6a3a' });
    });
  }
  accs(c: any, y0: number) {
    text(c, 'Аксессуары для продажи клиентам. Вместимость каждого вида: ' + accCap() + ' шт.', 24, y0 + 4, '#7a9ab0', { shadow: 0 });
    ACCS.forEach((a, i) => { const y = y0 + 22 + i * 26, key = 'acc:' + a.id; R(c, i % 2 ? '#112436' : '#0f1f2e', 20, y, 600, 24); text(c, a.name, 24, y + 8, '#e8f0f8', { shadow: 0 }); text(c, 'закупка ' + money(a.cost), 190, y + 8, '#ffd23c', { shadow: 0 }); text(c, 'продажа ' + money(a.sell), 330, y + 8, '#9aff9a', { shadow: 0 }); text(c, 'на складе: ' + (S.acc[a.id] || 0), 480, y + 8, '#9ad0ff', { shadow: 0 }); this.hb(c, 560, y + 3, 18, 18, '-', () => { if (this.cart[key] > 0) { this.cart[key]--; if (!this.cart[key]) delete this.cart[key]; A.sfx('tick'); } }); text(c, String(this.cart[key] || 0), 588, y + 8, '#fff', { align: 'center', shadow: 0 }); this.hb(c, 598, y + 3, 18, 18, '+', () => { this.cart[key] = (this.cart[key] || 0) + 1; A.sfx('tick'); }, { col: '#3a6a3a' }); });
  }
  upgrades(c: any, y0: number) {
    UPGRADES.forEach((u, i) => {
      const y = y0 + 4 + i * 33, lv = upg(u.id), next = u.lv[lv]; R(c, i % 2 ? '#112436' : '#0f1f2e', 20, y, 600, 31);
      text(c, u.name, 26, y + 5, '#e8f0f8', { shadow: 0 }); text(c, 'ур. ' + lv + '/' + u.lv.length, 250, y + 5, '#9ad0ff', { shadow: 0 }); text(c, next ? next.d : u.lv[lv - 1].d + ' (макс.)', 26, y + 18, '#8aa0b0', { shadow: 0 });
      if (next) this.hb(c, 500, y + 4, 112, 22, money(next.p), () => { if (S.money < next.p) { toast('Не хватает денег!', 'bad'); A.sfx('error'); return; } addMoney(-next.p); S.upg[u.id] = lv + 1; if (u.id === 'reno') addRep(10); if (u.id === 'show') addRep(2); A.sfx('cash'); toast('Куплено: ' + u.name, 'good'); save(); }, { col: S.money >= next.p ? '#3a6a3a' : '#5a3a3a' }); else text(c, 'КУПЛЕНО', 556, y + 11, '#6fe08a', { align: 'center', shadow: 0 });
    });
  }
  stock(c: any, y0: number) {
    text(c, 'ЗАПЧАСТИ НА СКЛАДЕ', 24, y0 + 2, '#ffd23c', { shadow: 0 }); const keys = Object.keys(S.inv).sort(); let i = 0;
    if (!keys.length) text(c, 'пусто', 24, y0 + 16, '#8a7a68', { shadow: 0 });
    keys.slice(0, 16).forEach(k => { const [m, t] = k.split(':'); const nm = k === 'mic' ? 'Микрофон' : (PHONES.find(p => p.id === m).name + ' ' + PART_TYPES[t][1]); text(c, nm + ' x' + S.inv[k], 24 + Math.floor(i / 8) * 190, y0 + 16 + (i % 8) * 11, '#e8f0f8', { shadow: 0 }); i++; });
    text(c, 'АКСЕССУАРЫ', 400, y0 + 2, '#ffd23c', { shadow: 0 }); ACCS.forEach((a, j) => text(c, a.name + ' x' + (S.acc[a.id] || 0), 400, y0 + 16 + j * 11, '#e8f0f8', { shadow: 0 }));
    text(c, 'ДОСТАВКИ', 24, y0 + 124, '#ffd23c', { shadow: 0 }); if (!S.orders.length) text(c, 'нет активных заказов', 24, y0 + 138, '#8a7a68', { shadow: 0 });
    S.orders.slice(0, 6).forEach((o: any, j: number) => text(c, (o.day > S.day ? 'Завтра ' : 'Сегодня ') + fmtTime(o.min) + (o.express ? ' экспресс' : '') + ' — ' + Object.keys(o.items).length + ' поз., ' + money(o.cost), 24, y0 + 138 + j * 11, '#9ad0ff', { shadow: 0 }));
  }
  reviews(c: any, y0: number) {
    text(c, 'Репутация: ' + Math.round(S.rep) + '/100', 24, y0 + 2, '#ffd23c', { shadow: 0 }); stars(c, 240, y0 + 1, Math.round(S.rep / 20));
    if (!S.reviews.length) text(c, 'Отзывов пока нет.', 24, y0 + 22, '#8a7a68', { shadow: 0 });
    S.reviews.slice(0, 9).forEach((r: any, i: number) => { const y = y0 + 18 + i * 30; R(c, i % 2 ? '#112436' : '#0f1f2e', 20, y, 600, 28); stars(c, 24, y + 4, r.stars); text(c, r.name + ' (день ' + r.day + ')', 90, y + 4, '#9ad0ff', { shadow: 0 }); text(c, r.text.slice(0, 70), 24, y + 16, '#e8f0f8', { shadow: 0 }); });
  }
  cartBar(c: any) {
    R(c, '#0a1824', 16, 296, 608, 46); const total = this.total(), fee = Math.round(total * this.fee()), n = Object.keys(this.cart).length;
    text(c, 'Корзина: ' + n + ' поз.  Сумма: ' + money(total) + (fee ? ' + ' + money(fee) + ' экспресс' : ''), 24, 300, '#e8f0f8', { shadow: 0 });
    this.hb(c, 24, 314, 200, 20, this.express ? 'Экспресс: через 2 часа' : 'Курьер: завтра утром', () => { this.express = !this.express; A.sfx('click'); }, { col: this.express ? '#8a5a2a' : '#24384a' });
    this.hb(c, 232, 314, 170, 20, 'Оформить заказ', () => this.checkout(), { col: '#3a6a3a', disabled: !n });
    this.hb(c, 410, 314, 100, 20, 'Очистить', () => { this.cart = {}; A.sfx('tick'); }, { disabled: !n });
    
  }
  checkout() {
    const total = this.total(), fee = Math.round(total * this.fee()), cost = total + fee; if (S.money < cost) { toast('Не хватает денег на заказ!', 'bad'); A.sfx('error'); return; }
    addMoney(-cost, 'parts'); placeOrder({ ...this.cart }, cost, this.express); this.cart = {}; A.sfx('cash'); toast('Заказ оформлен: ' + (this.express ? 'приедет через 2 часа' : 'приедет завтра утром'), 'good'); save();
  }
  onDown(x: number, y: number, btn: number) { for (let i = this.hits.length - 1; i >= 0; i--) { const h = this.hits[i]; if (inside(x, y, h.x, h.y, h.w, h.h)) { h.f(); return; } } }
  onKey(k: string) { if (k === 'escape') this.game.go('shop', { from: 'computer' }); }
}
