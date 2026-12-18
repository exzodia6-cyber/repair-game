// @ts-nocheck
// Меню, настройки, пауза, итоги дня, конец игры
import { W, H, R, rr, line, circle, text, wrap, panel, button, stars, inside, money, fmtTime, mk, cx, shade, dither } from './gfx';
import { S, settings, saveSettings, newGame, load, hasSave, endDay, nextDay, save, wipeSave, nextRent, upg, toast } from './state';
import { World } from './world';
import { A } from './audio';
import { WEEKDAYS, WEATHER_NAMES } from './data';

let bigCv: any = null;
export function bigText(c: any, s: string, x: number, y: number, k: number, col: string, out = '#1a0f08', align = 'center') {
  if (!bigCv) bigCv = mk(300, 12); const b = bigCv.getContext('2d'); b.clearRect(0, 0, 300, 12); b.font = '8px "Press Start 2P"'; b.textBaseline = 'top'; b.fillStyle = '#fff'; b.fillText(s, 1, 1);
  const w = s.length * 8 + 2; const dx = align === 'center' ? x - (w * k) / 2 : x;
  c.save(); c.imageSmoothingEnabled = false;
  const tint = mk(w, 10); const t = tint.getContext('2d'); t.drawImage(bigCv, 0, 0, w, 10, 0, 0, w, 10); t.globalCompositeOperation = 'source-in';
  const o = mk(w, 10), oc = o.getContext('2d'); oc.drawImage(tint, 0, 0); oc.globalCompositeOperation = 'source-in'; oc.fillStyle = out; oc.fillRect(0, 0, w, 10);
  for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [2, 2], [1, 2], [2, 1]]) c.drawImage(o, 0, 0, w, 10, dx + ox * k, y + oy * k, w * k, 10 * k);
  const f = mk(w, 10), fc = f.getContext('2d'); fc.drawImage(tint, 0, 0); fc.globalCompositeOperation = 'source-in'; fc.fillStyle = col; fc.fillRect(0, 0, w, 10); fc.globalCompositeOperation = 'source-atop'; const g = fc.createLinearGradient(0, 0, 0, 10); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.25)'); fc.fillStyle = g; fc.fillRect(0, 0, w, 10);
  c.drawImage(f, 0, 0, w, 10, dx, y, w * k, 10 * k); c.restore();
}

export class Menu {
  game: any; world = new World(); t = 0; mx = 0; my = 0; sub = 'main'; msg = ''; msgT = 0;
  constructor(game: any) { this.game = game; }
  enter() { this.sub = 'main'; if (!S.weather) { S.weather = 'rain'; S.min = 17 * 60 + 20; S.upg = {}; S.day = 1; S.blackout = 0; S.open = true; } S.min = 17 * 60 + 10; S.weather = 'rain'; A.setAmb(0.5, 0.3); this.world.rebuild(); }
  update(dt: number) { this.t += dt; this.mx = this.game.mx; this.my = this.game.my; S.min = 17 * 60 + 10 + (this.t * 0.4) % 80; this.world.update(dt); if (this.msgT > 0) this.msgT -= dt; }
  draw(c: any) {
    const w = this.world; w.drawBack(c); w.drawCounterBase(c); w.light(c); R(c, 'rgba(10,6,4,.45)', 0, 0, W, H); dither(c, 'rgba(0,0,0,.4)', 0, 0, W, H);
    // табличка названия
    const bob = Math.round(Math.sin(this.t * 1.5) * 2); bigText(c, 'МАСТЕРСКАЯ', 320, 40 + bob, 5, '#ffd23c', '#2a1408'); text(c, 'симулятор ремонта смартфонов', 320, 104, '#f4ead5', { align: 'center', outline: '#2a1408' });
    if (this.sub === 'main') { const items = [['Новая игра', () => this.game.newGame()], ['Продолжить', () => this.game.cont(), !hasSave()], ['Настройки', () => { this.sub = 'set'; }], ['Выход', () => this.exit()]]; items.forEach((it: any, i) => { const y = 140 + i * 30, hv = inside(this.mx, this.my, 240, y, 160, 24); button(c, 240, y, 160, 24, it[0], hv, { disabled: it[2], col: '#6a4a2a' }); }); text(c, 'Esc — пауза   ЛКМ — взять/использовать   ПКМ — отложить', 320, 332, '#c8b898', { align: 'center', outline: '#1a0f08' }); }
    else this.game.settingsUI(c, () => { this.sub = 'main'; });
    if (this.msgT > 0) { panel(c, 160, 150, 320, 50); wrap(this.msg, 36).forEach((l, i) => text(c, l, 320, 160 + i * 12, '#fff', { align: 'center', shadow: 0 })); }
  }
  exit() { this.msg = 'Спасибо за игру! Закройте вкладку браузера.'; this.msgT = 4; try { window.close(); } catch (e) { } }
  onDown(x: number, y: number) {
    if (this.sub === 'set') { this.game.settingsClick(x, y); return; }
    const items = [() => this.game.newGame(), () => hasSave() && this.game.cont(), () => { this.sub = 'set'; }, () => this.exit()];
    items.forEach((f, i) => { if (inside(x, y, 240, 140 + i * 30, 160, 24)) { A.init(); A.startMusic(); A.sfx('click'); f(); } });
  }
}

// Итоги дня
export class Report {
  game: any; r: any = null; t = 0; mx = 0; my = 0;
  constructor(game: any) { this.game = game; }
  enter() { this.r = endDay(); this.t = 0; A.setAmb(0, 0.2); if (this.r.bankrupt) { A.sfx('bad'); } else A.sfx(this.r.profit >= 0 ? 'good' : 'bad'); if (!this.r.bankrupt) save(); }
  update(dt: number) { this.t += dt; this.mx = this.game.mx; this.my = this.game.my; }
  draw(c: any) {
    R(c, '#14100c', 0, 0, W, H); for (let i = 0; i < H; i += 4) R(c, i % 8 ? '#18130e' : '#1c1610', 0, i, W, 4); const r = this.r;
    panel(c, 70, 14, 500, 332, { bg: '#221a12' }); text(c, 'ИТОГИ ДНЯ ' + r.day, 320, 24, '#ffd23c', { align: 'center' }); text(c, WEEKDAYS[(r.day - 1) % 7] + ' · мастерская закрыта в 20:00', 320, 38, '#b8a888', { align: 'center', shadow: 0 });
    const rows: any[] = [['Выручка за ремонты и продажи', r.income - r.tips, '#9aff9a'], ['Чаевые', r.tips, '#9aff9a'], ['Закупка запчастей', -r.parts, '#ff9a8a'], ['Прочие расходы и штрафы', -(r.exp - r.parts), '#ff9a8a'], ['Аренда помещения', -r.rent, '#ff9a8a'], ['Коммунальные платежи', -r.util, '#ff9a8a']];
    rows.forEach((x, i) => { const y = 56 + i * 16; text(c, x[0], 90, y, '#e0d4b4', { shadow: 0 }); text(c, money(x[1]), 550, y, x[2], { align: 'right', shadow: 0 }); R(c, '#3a2e22', 88, y + 11, 464, 1); });
    text(c, 'ПРИБЫЛЬ ЗА ДЕНЬ', 90, 160, '#fff', { shadow: 0 }); text(c, money(r.profit), 550, 160, r.profit >= 0 ? '#6fe08a' : '#ff6a5a', { align: 'right' });
    text(c, 'Деньги: ' + money(r.money), 90, 178, '#ffd23c', { shadow: 0 }); text(c, 'Ремонтов: ' + r.repairs + '   Репутация: ' + Math.round(S.rep) + ' (' + (r.repDelta >= 0 ? '+' : '') + r.repDelta.toFixed(1) + ')', 90, 194, '#9ad0ff', { shadow: 0 });
    text(c, 'Налог с выдач: ' + money(r.tax || 0) + '   Открытых заказов: ' + (r.open || 0), 90, 204, '#b8a888', { shadow: 0 });
    text(c, 'Отзывы клиентов:', 90, 218, '#ffd23c', { shadow: 0 }); if (!r.reviews.length) text(c, 'сегодня без отзывов', 90, 232, '#8a7a68', { shadow: 0 });
    r.reviews.slice(0, 4).forEach((x: any, i: number) => { const y = 232 + i * 19; stars(c, 90, y, x.stars); text(c, x.name.slice(0, 14), 180, y, '#9ad0ff', { shadow: 0 }); text(c, x.text.slice(0, 40), 90, y + 10, '#e0d4b4', { shadow: 0 }); });
    if (r.bankrupt) { text(c, 'ВЫ НЕ СМОГЛИ ЗАПЛАТИТЬ ПО СЧЕТАМ!', 320, 318, '#ff6a5a', { align: 'center' }); button(c, 240, 328, 160, 16, 'Дальше', inside(this.mx, this.my, 240, 328, 160, 16), { col: '#6a3a3a' }); }
    else { text(c, 'Завтра аренда: ' + money(nextRent()) + '. Закажите запчасти заранее!', 320, 306, '#b8a888', { align: 'center', shadow: 0 }); button(c, 220, 322, 200, 20, 'Следующий день', inside(this.mx, this.my, 220, 322, 200, 20), { col: '#3a6a3a' }); }
  }
  onDown(x: number, y: number) {
    if (this.r.bankrupt) { if (inside(x, y, 240, 328, 160, 16)) this.game.go('ending', 'bankrupt'); return; }
    if (inside(x, y, 220, 322, 200, 20)) { A.sfx('click'); nextDay(); this.game.go('shop', { newDay: true }); }
  }
}
export class Ending {
  game: any; kind = ''; t = 0; mx = 0; my = 0;
  constructor(game: any) { this.game = game; }
  enter(k: string) { this.kind = k; this.t = 0; S.over = true; wipeSave(); A.sfx(k === 'sold' ? 'good' : 'bad'); }
  update(dt: number) { this.t += dt; this.mx = this.game.mx; this.my = this.game.my; }
  draw(c: any) {
    R(c, '#0c0a08', 0, 0, W, H); const sold = this.kind === 'sold'; bigText(c, sold ? 'КОНЕЦ ПУТИ' : 'БАНКРОТСТВО', 320, 60, 4, sold ? '#ffd23c' : '#ff6a5a'); const L = sold ? ['Вы продали мастерскую крупной сети.', 'Деньги получены, но запах паяльника', 'вы будете помнить ещё долго.'] : ['Счета не оплачены, мастерскую закрыли.', 'Но опыт мастера остался с вами.', 'Попробуйте снова — и не забывайте про аренду!'];
    L.forEach((l, i) => text(c, l, 320, 130 + i * 14, '#e0d4b4', { align: 'center', shadow: 0 })); text(c, 'Прожито дней: ' + S.day + '    Ремонтов: ' + S.stats.repairs, 320, 190, '#9ad0ff', { align: 'center', shadow: 0 }); text(c, 'Репутация: ' + Math.round(S.rep) + '   Деньги: ' + money(S.money), 320, 206, '#9aff9a', { align: 'center', shadow: 0 });
    button(c, 240, 260, 160, 24, 'В главное меню', inside(this.mx, this.my, 240, 260, 160, 24));
  }
  onDown(x: number, y: number) { if (inside(x, y, 240, 260, 160, 24)) { A.sfx('click'); this.game.go('menu'); } }
}
