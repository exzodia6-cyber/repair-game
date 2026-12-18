// @ts-nocheck
// Панель времени: пауза, x1/x2/x3/x5, «До события». Рисуется поверх мастерской, компьютера и стола.
import { R, text, inside } from './gfx';
import { S } from './state';
import { A } from './audio';

export const FF_MUL = 14;
export const timeMul = () => (S.hold ? 0 : S.ff ? FF_MUL : (S.spd || 1));
export function setSpeed(n: number) { S.spd = n; S.hold = false; S.ff = false; }
export const STOP_TEXT: any = { customer: 'Пришёл покупатель', return: 'Клиент пришёл за телефоном', delivery: 'Курьер у двери', due: 'Срок заказа близко', event: 'Случилось событие', storm: 'Гроза: отключили свет', close: 'Рабочий день окончен' };

export function drawClock(c: any, x: number, y: number, mx: number, my: number, hits: any[], compact = false) {
  const items: any[] = [['ПАУЗА', 46, () => { S.hold = !S.hold; S.ff = false; }, S.hold], ['x1', 24, () => setSpeed(1), !S.hold && !S.ff && S.spd === 1], ['x2', 24, () => setSpeed(2), !S.hold && !S.ff && S.spd === 2], ['x3', 24, () => setSpeed(3), !S.hold && !S.ff && S.spd === 3], ['x5', 24, () => setSpeed(5), !S.hold && !S.ff && S.spd === 5], [compact ? '>>' : 'До события', compact ? 24 : 90, () => { S.hold = false; S.ff = true; }, S.ff]];
  let px = x;
  items.forEach(([label, w, f, on]) => { const hv = inside(mx, my, px, y, w, 11); R(c, '#0e0b09', px, y, w, 11); R(c, on ? '#c8902c' : hv ? '#6a5a48' : '#3a3026', px + 1, y + 1, w - 2, 9); text(c, label, px + w / 2, y + 2, on ? '#1a1008' : '#f4ead5', { align: 'center', shadow: 0 }); hits.push({ x: px, y, w, h: 11, f: () => { A.sfx('click'); f(); } }); px += w + 2; });
  return px - x;
}
