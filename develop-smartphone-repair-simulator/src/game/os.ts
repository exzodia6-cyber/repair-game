// @ts-nocheck
// Вымышленная операционная система «МастерОС» внутри телефонов
import { R, P, ell, rr, line, circle, ring, dither, shade, mix, rng, text, wrap, button, inside, fmtTime } from './gfx';
import { A } from './audio';
import { powerOK, chargeOK, compBad } from './parts';
import { S } from './state';

const APPS = [
  ['chat', 'Чаты', '#3aa66a'], ['gallery', 'Фото', '#d9863a'], ['contacts', 'Люди', '#4a86c6'], ['camera', 'Кам.', '#555a66'],
  ['music', 'Муз.', '#b04a8a'], ['rec', 'Дикт', '#c9453a'], ['notes', 'Зам.', '#d9b83a'], ['clock', 'Часы', '#3a4a7a'], ['settings', 'Наст', '#6a727e'],
];
const NAMES = ['Мама', 'Работа', 'Доставка', 'Лёша', 'Банк', 'Таня', 'Дядя Коля', 'Сосед'];
const MSGS: any = {
  'Мама': ['Ты поел?', 'Позвони вечером', 'Купи хлеб!'], 'Работа': ['Совещание в 15:00', 'Отчёт готов?', 'Спасибо!'], 'Доставка': ['Курьер уже рядом', 'Ваш заказ в пути', 'Оцените доставку'],
  'Лёша': ['Го в субботу?', 'Фото скинь', 'Ахах, огонь'], 'Банк': ['Платёж принят', 'Кэшбэк 120р', 'Код: 4471'], 'Таня': ['Привет!', 'Скучаю :)', 'Увидимся?'], 'Дядя Коля': ['С праздником!', 'Заходи в гости'], 'Сосед': ['Вода опять течёт', 'Ключи у меня'],
};
export function initOS(ph: any) { ph.os = { screen: 'home', sub: 0, t: 0, chat: 0, replies: 0, view: -1, call: -1, play: false, rec: false, rect: 0, flash: 0, test: -1, testT: 0, noteSel: 0, shot: 0 }; }
export function startBoot(ph: any) { if (!ph.os) initOS(ph); ph.power = 'booting'; ph.pt = 0; ph.os.screen = 'home'; A.sfx('boot'); }
export function shutdown(ph: any, quiet = false) { if (ph.power !== 'off' && !quiet) A.sfx('off'); ph.power = 'off'; ph.pt = 0; }
export function pressPower(ph: any) {
  if (powerOK(ph) !== 'ok') { A.sfx(ph.c.button.bad ? 'tick' : 'tick'); return powerOK(ph); }
  if (ph.power === 'off') startBoot(ph); else if (ph.power === 'on') shutdown(ph); else if (ph.power === 'lowbatt' || ph.power === 'glitch') shutdown(ph);
  return 'ok';
}
export function holdPower(ph: any) { if (ph.power === 'bootloop' || ph.power === 'booting') { ph.power = 'recovery'; ph.pt = 0; ph.rec = 0; A.sfx('beep', 660); } else if (ph.power === 'on') { shutdown(ph); } }
export function osUpdate(ph: any, dt: number) {
  if (!ph.os) initOS(ph);
  ph.os.t += dt;
  if (ph.power !== 'off' && powerOK(ph) !== 'ok') { shutdown(ph, true); return; }
  if (ph.power === 'off') return; ph.pt += dt;
  if (ph.power === 'booting' && ph.pt > 2) {
    ph.pt = 0;
    if (ph.soft) ph.power = 'bootloop'; else if (ph.c.battery.bad) ph.power = 'lowbatt'; else if ((ph.c.board.crust || 0) > 0.25) ph.power = 'glitch'; else { ph.power = 'on'; ph.os.screen = 'home'; A.sfx('notify'); ph.booted = true; }
  }
  if (ph.power === 'lowbatt' && ph.pt > 2.6) { shutdown(ph); }
  if (ph.power === 'glitch' && ph.pt > 3.2) { shutdown(ph); }
  if (ph.power === 'flashing' && ph.pt > 3.2) { ph.soft = false; ph.flashed = true; startBoot(ph); }
  if (ph.power === 'on' && ph.os.test === 1) { ph.os.testT += dt; if (ph.os.testT > 3) { ph.os.test = 2; ph.os.tested = true; A.sfx(ph.c.speaker.bad ? 'tick' : 'beep', 880); } }
  if (ph.power === 'on' && ph.os.flash > 0) ph.os.flash -= dt * 3;
  if (ph.power === 'on' && ph.os.play && !ph.c.speaker.bad && ph.c.speaker.in) { ph.os.pn = (ph.os.pn || 0) - dt; if (ph.os.pn <= 0) { A.sfx('beep', [523, 659, 784, 659, 587][(Math.random() * 5) | 0]); ph.os.pn = 0.35; } }
  if (ph.power === 'on' && ph.os.call >= 0) { ph.os.cn = (ph.os.cn || 0) - dt; if (ph.os.cn <= 0) { if (!ph.c.speaker.bad && ph.c.speaker.in) A.sfx('ring'); ph.os.cn = 1.4; } }
}
export function batteryPct(ph: any) { if (!ph.c.battery.in) return 0; return ph.c.battery.bad ? 7 : 82; }

function status(c: any, w: number, ph: any, dark = false) {
  R(c, 'rgba(0,0,0,.35)', 0, 0, w, 11); text(c, fmtTime(S.min), 3, 2, '#fff', { shadow: 0 });
  const pct = batteryPct(ph); R(c, '#fff', w - 22, 3, 16, 6); R(c, '#111', w - 21, 4, 14, 4); R(c, pct < 15 ? '#e0453a' : '#6adf7a', w - 21, 4, Math.max(1, Math.round(14 * pct / 100)), 4); R(c, '#fff', w - 6, 5, 2, 2);
  if (ph.plug && chargeOK(ph)) { R(c, '#ffe14a', w - 15, 3, 3, 6); R(c, '#ffe14a', w - 17, 6, 3, 1); }
  for (let i = 0; i < 4; i++) R(c, i < 3 ? '#fff' : '#777', w - 44 + i * 3, 9 - i * 2, 2, 1 + i * 2);
}
function icon(c: any, id: string, x: number, y: number, col: string) {
  rr(c, x - 1, y - 1, 30, 30, 8, '#000'); rr(c, x, y, 28, 28, 7, col); R(c, shade(col, 0.3), x + 3, y + 1, 22, 1);
  const k = '#fff';
  if (id === 'chat') { rr(c, x + 5, y + 6, 18, 12, 4, k); R(c, k, x + 8, y + 17, 4, 5); R(c, col, x + 8, y + 10, 12, 1); R(c, col, x + 8, y + 13, 8, 1); }
  if (id === 'gallery') { R(c, '#fff', x + 5, y + 6, 18, 16); R(c, '#4aa0e0', x + 6, y + 7, 16, 9); circle(c, x + 17, y + 11, 2, '#ffe14a'); trap_(c, x + 11, y + 21, 10, '#3f8a4a'); R(c, '#3f8a4a', x + 6, y + 16, 16, 5); }
  if (id === 'contacts') { circle(c, x + 14, y + 10, 4, k); rr(c, x + 7, y + 15, 14, 8, 4, k); }
  if (id === 'camera') { rr(c, x + 4, y + 8, 20, 14, 3, '#222'); circle(c, x + 14, y + 15, 5, k); circle(c, x + 14, y + 15, 3, '#2a3a7a'); R(c, '#222', x + 8, y + 6, 6, 3); }
  if (id === 'music') { R(c, k, x + 15, y + 5, 3, 15); circle(c, x + 12, y + 20, 4, k); R(c, k, x + 15, y + 5, 7, 3); }
  if (id === 'rec') { rr(c, x + 11, y + 4, 7, 12, 3, k); R(c, k, x + 14, y + 17, 1, 5); R(c, k, x + 9, y + 22, 11, 2); ring(c, x + 14, y + 12, 8, k); }
  if (id === 'notes') { R(c, '#fff', x + 6, y + 5, 16, 19); for (let i = 0; i < 4; i++) R(c, '#999', x + 8, y + 9 + i * 4, 12, 1); R(c, '#e0453a', x + 6, y + 5, 16, 2); }
  if (id === 'clock') { circle(c, x + 14, y + 14, 10, k); line(c, x + 14, y + 14, x + 14, y + 8, '#222'); line(c, x + 14, y + 14, x + 19, y + 16, '#222'); }
  if (id === 'settings') { circle(c, x + 14, y + 14, 9, k); circle(c, x + 14, y + 14, 4, col); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; R(c, k, x + 14 + Math.cos(a) * 10 - 1, y + 14 + Math.sin(a) * 10 - 1, 3, 3); } }
}
function trap_(c: any, x: number, y: number, w: number, col: string) { for (let i = 0; i < 6; i++) R(c, col, x - i, y - i, 1 + i * 2, 1); }
function photo(c: any, k: number, x: number, y: number, w: number, h: number) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  if (k === 0) { R(c, '#f2a24a', x, y, w, h); R(c, '#e8704a', x, y + h * 0.4, w, h * 0.3); circle(c, x + w / 2, y + h * 0.62, w * 0.18, '#ffe9a0'); R(c, '#2a3a5a', x, y + h * 0.66, w, h * 0.34); }
  if (k === 1) { R(c, '#cfe0e8', x, y, w, h); ell(c, x + w / 2, y + h * 0.62, w * 0.28, h * 0.25, '#d98a3a'); circle(c, x + w / 2, y + h * 0.4, w * 0.2, '#e89a4a'); R(c, '#e89a4a', x + w * 0.3, y + h * 0.18, 4, 7); R(c, '#e89a4a', x + w * 0.62, y + h * 0.18, 4, 7); P(c, '#222', x + w * 0.42, y + h * 0.38); P(c, '#222', x + w * 0.58, y + h * 0.38); }
  if (k === 2) { R(c, '#7a5a3a', x, y, w, h); circle(c, x + w / 2, y + h / 2, w * 0.36, '#f0c060'); circle(c, x + w / 2, y + h / 2, w * 0.3, '#e8a040'); for (let i = 0; i < 5; i++) circle(c, x + w * (0.3 + (i * 0.17) % 0.4), y + h * (0.35 + (i * 0.13) % 0.3), 3, '#c0392b'); }
  if (k === 3) { R(c, '#8ac0e8', x, y, w, h); for (let i = 0; i < 3; i++) trap_(c, x + w * (0.25 + i * 0.28), y + h, w * 0.3, i === 1 ? '#6a7a8a' : '#4a5a6a'); R(c, '#e8f0f8', x + w * 0.4, y + h * 0.3, 5, 3); R(c, '#3f8a4a', x, y + h * 0.85, w, h * 0.15); }
  if (k === 4) { R(c, '#2a2f4a', x, y, w, h); for (let i = 0; i < 6; i++) { R(c, '#171a2c', x + i * w / 6, y + h * (0.3 + (i * 7 % 5) * 0.08), w / 6 - 1, h); for (let j = 0; j < 4; j++) R(c, '#ffd98a', x + i * w / 6 + 2, y + h * 0.5 + j * 5, 2, 2); } }
  if (k === 5) { R(c, '#a8d890', x, y, w, h); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; circle(c, x + w / 2 + Math.cos(a) * w * 0.18, y + h / 2 + Math.sin(a) * h * 0.18, w * 0.12, '#f06a9a'); } circle(c, x + w / 2, y + h / 2, w * 0.08, '#ffd23c'); }
  c.restore();
}
function backBtn(c: any, w: number, h: number, hov: boolean) { R(c, 'rgba(0,0,0,.45)', 0, h - 12, w, 12); text(c, '‹ назад', w / 2, h - 10, '#fff', { align: 'center', shadow: 0 }); }
function header(c: any, w: number, t: string, col = '#2a3040') { R(c, col, 0, 11, w, 13); text(c, t, w / 2, 14, '#fff', { align: 'center', shadow: 0 }); }

export function osDraw(c: any, ph: any, w: number, h: number, mx: number, my: number) {
  if (!ph.os) initOS(ph); const os = ph.os; const pw = ph.power;
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
  if (pw === 'off') { R(c, '#07080b', 0, 0, w, h); c.restore(); return false; }
  const lines = ph.c.display.bad === 'lines';
  if (pw === 'booting') { R(c, '#0a0c12', 0, 0, w, h); const m = ph.m; text(c, m.brand, w / 2, h / 2 - 10, '#fff', { align: 'center' }); R(c, '#333', w / 2 - 30, h / 2 + 8, 60, 3); R(c, '#6adf7a', w / 2 - 30, h / 2 + 8, 60 * Math.min(1, ph.pt / 2), 3); }
  else if (pw === 'bootloop') { R(c, '#0a0c12', 0, 0, w, h); const ph2 = (ph.pt % 3); if (ph2 < 2) { text(c, ph.m.brand, w / 2, h / 2 - 10, '#fff', { align: 'center' }); text(c, '...', w / 2, h / 2 + 4, '#aaa', { align: 'center' }); } else { text(c, 'ОШИБКА ОС', w / 2, h / 2 - 20, '#ff6a5a', { align: 'center' }); text(c, 'код 0x3F', w / 2, h / 2 - 8, '#ff6a5a', { align: 'center' }); text(c, 'перезапуск...', w / 2, h / 2 + 8, '#aaa', { align: 'center' }); } text(c, 'Удерживайте', w / 2, h - 30, '#7a8090', { align: 'center', shadow: 0 }); text(c, 'кнопку питания', w / 2, h - 20, '#7a8090', { align: 'center', shadow: 0 }); }
  else if (pw === 'lowbatt') { R(c, '#0a0c12', 0, 0, w, h); rr(c, w / 2 - 14, h / 2 - 10, 28, 16, 3, '#e0453a'); R(c, '#0a0c12', w / 2 - 12, h / 2 - 8, 24, 12); R(c, '#e0453a', w / 2 - 12, h / 2 - 8, 3, 12); text(c, 'Батарея', w / 2, h / 2 + 12, '#fff', { align: 'center' }); text(c, 'не держит заряд', w / 2, h / 2 + 24, '#ff9a8a', { align: 'center', shadow: 0 }); }
  else if (pw === 'glitch') { const g = rng((ph.pt * 8) | 0); R(c, '#0a0c12', 0, 0, w, h); for (let i = 0; i < 30; i++) R(c, ['#ff3aa0', '#3affc8', '#3a7aff', '#fff'][(g() * 4) | 0], g() * w, g() * h, g() * 60, 1 + g() * 4); text(c, 'ОБНАРУЖЕНА ВЛАГА', w / 2, h / 2, '#ffd23c', { align: 'center' }); }
  else if (pw === 'recovery') {
    R(c, '#10131a', 0, 0, w, h); text(c, 'РЕЖИМ', w / 2, 20, '#6adf7a', { align: 'center' }); text(c, 'ВОССТАНОВЛЕНИЯ', w / 2, 32, '#6adf7a', { align: 'center' });
    const items = ['Перезагрузка', 'Стереть данные', 'Прошить ОС']; items.forEach((it, i) => { const y = 70 + i * 34, hov = inside(mx, my, 8, y, w - 16, 26); rr(c, 8, y, w - 16, 26, 4, hov ? '#2f5a3a' : '#1f2a24'); ring(c, 0, 0, 0, '#000'); text(c, it.length > 15 ? it.slice(0, 15) : it, w / 2, y + 9, '#fff', { align: 'center', shadow: 0 }); });
    text(c, 'Прошивка рекомендуется', w / 2, h - 40, '#8a9a8e', { align: 'center', shadow: 0 });
  }
  else if (pw === 'flashing') { R(c, '#10131a', 0, 0, w, h); text(c, ph.wiping ? 'Очистка...' : 'Прошивка ОС', w / 2, h / 2 - 20, '#6adf7a', { align: 'center' }); R(c, '#333', 12, h / 2, w - 24, 8); R(c, '#6adf7a', 12, h / 2, (w - 24) * Math.min(1, ph.pt / 3.2), 8); for (let i = 0; i < 5; i++) text(c, ((ph.pt * 13 + i * 7) | 0) % 90 + '%', 12, h / 2 + 18 + i * 9, '#3a6a4a', { shadow: 0 }); text(c, 'Не отключайте!', w / 2, h - 30, '#ff9a8a', { align: 'center', shadow: 0 }); }
  else if (pw === 'on') drawApp(c, ph, w, h, mx, my);
  if (lines && pw !== 'off') { const g = rng(((ph.os.t * 6) | 0) + 3); for (let i = 0; i < 9; i++) R(c, ['rgba(255,50,200,.6)', 'rgba(50,255,200,.55)', 'rgba(60,110,255,.6)', 'rgba(0,0,0,.9)'][i % 4], g() * w, 0, 1 + g() * 3, h); R(c, '#000', 0, g() * h, w, 3 + g() * 8); }
  if (pw !== 'off' && ph.c.display.bad === 'crack') { const g = rng(ph.seed || 4); const ix = w * (0.25 + g() * 0.5) + 6, iy = h * (0.25 + g() * 0.4); R(c, '#000', ix - 3, iy - 2, 6, 5); }
  c.restore(); return true;
}
function drawApp(c: any, ph: any, w: number, h: number, mx: number, my: number) {
  const os = ph.os, m = ph.m, scr = os.screen;
  if (scr === 'home') {
    const [a, b] = m.wall; for (let i = 0; i < h; i += 4) R(c, mix(a, b, Math.pow(i / h, 1.5)), 0, i, w, 4); circle(c, w * 0.7, h * 0.28, 14, 'rgba(255,255,255,.2)'); for (let i = 0; i < 4; i++) trap_(c, w * (0.15 + i * 0.25), h * 0.78, 30 + i * 6, shade(a, -0.3 - i * 0.05));
    status(c, w, ph); text(c, fmtTime(S.min), w / 2, 28, '#fff', { align: 'center', outline: 'rgba(0,0,0,.4)' });
    APPS.forEach(([id, label, col], i) => { const gx = 4 + (i % 3) * ((w - 8) / 3), gy = 52 + Math.floor(i / 3) * 52; const ix = gx + ((w - 8) / 3 - 28) / 2; icon(c, id, ix, gy, col); text(c, label, ix + 14, gy + 31, '#fff', { align: 'center' }); });
    rr(c, 8, h - 30, w - 16, 22, 8, 'rgba(0,0,0,.35)'); text(c, ph.visit.name.length > 14 ? 'Телефон' : ph.visit.name, w / 2, h - 23, '#fff', { align: 'center', shadow: 0 });
    return;
  }
  R(c, '#eef0f4', 0, 0, w, h); status(c, w, ph);
  const hov = (x: number, y: number, ww: number, hh: number) => inside(mx, my, x, y, ww, hh);
  const back = () => backBtn(c, w, h, false);
  if (scr === 'chat') {
    if (os.chat < 0 || os.chat === undefined) os.chat = 0;
    if (os.sub === 0) { header(c, w, 'Чаты', '#2f8a5a'); NAMES.slice(0, 5).forEach((n, i) => { const y = 26 + i * 30; R(c, hov(0, y, w, 29) ? '#dde8e0' : '#fff', 0, y, w, 29); R(c, '#d0d4d8', 0, y + 29, w, 1); circle(c, 14, y + 14, 8, ['#d9863a', '#4a86c6', '#b04a8a', '#3aa66a', '#6a727e'][i]); text(c, n[0], 11, y + 10, '#fff', { shadow: 0 }); text(c, n.slice(0, 11), 28, y + 5, '#222', { shadow: 0 }); text(c, MSGS[n][0].slice(0, 13), 28, y + 17, '#778', { shadow: 0 }); }); back(); }
    else { const n = NAMES[os.chat]; header(c, w, n.slice(0, 14), '#2f8a5a'); const ms = MSGS[n].concat(Array(os.replies).fill('Хорошо, спасибо!')); ms.slice(-6).forEach((t2: string, i: number) => { const me = i >= MSGS[n].length || (i === 1 && n !== 'Банк'); const lines2 = wrap(t2, 12); const bh = lines2.length * 10 + 6, y = 28 + i * 34; rr(c, me ? w - 104 : 4, y, 100, bh, 4, me ? '#bfe8c8' : '#fff'); lines2.forEach((l, j) => text(c, l, (me ? w - 100 : 8), y + 4 + j * 10, '#222', { shadow: 0 })); }); const hb = hov(w / 2 - 40, h - 36, 80, 18); rr(c, w / 2 - 40, h - 36, 80, 18, 6, hb ? '#3aa66a' : '#2f8a5a'); text(c, 'Ответить', w / 2, h - 31, '#fff', { align: 'center', shadow: 0 }); back(); }
  }
  else if (scr === 'gallery') {
    if (os.view < 0) { header(c, w, 'Галерея', '#c9783a'); for (let i = 0; i < 9; i++) { const x = 3 + (i % 3) * 44, y = 28 + Math.floor(i / 3) * 44; photo(c, i % 6, x, y, 42, 42); if (hov(x, y, 42, 42)) ring(c, x + 21, y + 21, 22, '#fff'); } if (ph.photos) text(c, ph.wiped ? 'Фото удалены!' : 'Свадьба: 128 фото', w / 2, h - 28, ph.wiped ? '#c0392b' : '#555', { align: 'center', shadow: 0 }); back(); }
    else { photo(c, os.view % 6, 0, 24, w, h - 48); text(c, 'IMG_' + (4000 + os.view * 37), 4, 26, '#fff', { outline: '#000' }); back(); }
  }
  else if (scr === 'contacts') {
    if (os.call < 0) { header(c, w, 'Контакты', '#3a6aa6'); NAMES.forEach((n, i) => { const y = 26 + i * 24; R(c, hov(0, y, w, 23) ? '#dde8f4' : '#fff', 0, y, w, 23); R(c, '#d0d4d8', 0, y + 23, w, 1); circle(c, 12, y + 11, 7, '#6a86b6'); text(c, n[0], 9, y + 7, '#fff', { shadow: 0 }); text(c, n.slice(0, 12), 24, y + 8, '#222', { shadow: 0 }); }); back(); }
    else { R(c, '#1a2a3a', 0, 0, w, h); status(c, w, ph); circle(c, w / 2, 70, 22, '#6a86b6'); text(c, NAMES[os.call][0], w / 2 - 4, 66, '#fff'); text(c, NAMES[os.call].slice(0, 14), w / 2, 108, '#fff', { align: 'center' }); text(c, 'Вызов' + '.'.repeat(1 + ((os.t * 2) | 0) % 3), w / 2, 126, '#8ac', { align: 'center', shadow: 0 }); rr(c, w / 2 - 14, h - 50, 28, 28, 14, '#c0392b'); text(c, 'X', w / 2 - 3, h - 40, '#fff'); }
  }
  else if (scr === 'camera') {
    R(c, '#000', 0, 0, w, h); status(c, w, ph);
    if (ph.c.camera.bad || !ph.c.camera.in || !ph.conn.camConn) { text(c, 'Ошибка камеры', w / 2, h / 2 - 10, '#ff6a5a', { align: 'center' }); text(c, 'Нет сигнала', w / 2, h / 2 + 4, '#888', { align: 'center', shadow: 0 }); for (let i = 0; i < 20; i++) R(c, 'rgba(255,255,255,.1)', ((i * 37 + os.t * 50) % w), (i * 53) % h, 6, 1); }
    else { const k = ((os.t * 0.2) | 0) % 6; photo(c, k, 4, 22, w - 8, h - 70); ring(c, w / 2, h / 2 - 10, 14, 'rgba(255,255,255,.7)'); R(c, '#fff', w / 2 - 20, h / 2 - 10, 40, 1); }
    circle(c, w / 2, h - 22, 12, '#fff'); circle(c, w / 2, h - 22, 9, '#ddd'); if (os.flash > 0) R(c, 'rgba(255,255,255,' + os.flash + ')', 0, 0, w, h); back();
  }
  else if (scr === 'music') {
    header(c, w, 'Музыка', '#8a3a6a'); rr(c, w / 2 - 30, 40, 60, 60, 6, '#b04a8a'); circle(c, w / 2, 70, 18, '#fff'); circle(c, w / 2, 70, 4, '#b04a8a'); text(c, 'Тихий дождь', w / 2, 112, '#222', { align: 'center', shadow: 0 });
    for (let i = 0; i < 12; i++) { const hh = os.play ? 4 + Math.abs(Math.sin(os.t * 6 + i)) * 20 : 3; R(c, '#b04a8a', 12 + i * 10, 150 - hh, 6, hh); }
    circle(c, w / 2, 176, 14, hov(w / 2 - 14, 162, 28, 28) ? '#c25a9a' : '#b04a8a'); if (os.play) { R(c, '#fff', w / 2 - 5, 171, 3, 10); R(c, '#fff', w / 2 + 2, 171, 3, 10); } else trap_(c, w / 2, 181, 10, '#fff'); back();
  }
  else if (scr === 'rec') {
    header(c, w, 'Диктофон', '#a03a30'); const bad = ph.c.mic.bad || !ph.c.mic.in; for (let i = 0; i < 30; i++) { const hh = os.rec ? (bad ? 1 : 2 + Math.abs(Math.sin(os.t * 9 + i * 1.3) * Math.sin(i * 0.4 + os.t)) * 28) : 1; R(c, os.rec && !bad ? '#c0392b' : '#999', 4 + i * 4, 90 - hh / 2, 3, Math.max(1, hh)); }
    text(c, os.rec ? (bad ? 'Нет сигнала' : 'Запись...') : 'Нажмите REC', w / 2, 130, os.rec && bad ? '#c0392b' : '#333', { align: 'center', shadow: 0 }); circle(c, w / 2, 176, 14, '#c0392b'); circle(c, w / 2, 176, os.rec ? 5 : 8, '#fff'); back();
  }
  else if (scr === 'notes') { header(c, w, 'Заметки', '#b8982a'); const L2 = ['Купить хлеб', 'Позвонить маме', 'Wi-Fi: lotos2024', 'Идеи: 1. сад 2. ремонт', 'Не забыть зонт!']; L2.forEach((t2, i) => { R(c, '#fff8d8', 4, 28 + i * 28, w - 8, 24); text(c, t2.slice(0, 15), 8, 36 + i * 28, '#333', { shadow: 0 }); }); back(); }
  else if (scr === 'clock') { header(c, w, 'Часы', '#3a4a7a'); circle(c, w / 2, 90, 40, '#222'); circle(c, w / 2, 90, 38, '#fff'); const hh = (S.min / 60) % 12, mm = S.min % 60; line(c, w / 2, 90, w / 2 + Math.sin(hh / 12 * 6.28) * 20, 90 - Math.cos(hh / 12 * 6.28) * 20, '#222', 3); line(c, w / 2, 90, w / 2 + Math.sin(mm / 60 * 6.28) * 32, 90 - Math.cos(mm / 60 * 6.28) * 32, '#222', 1); text(c, fmtTime(S.min), w / 2, 150, '#222', { align: 'center', shadow: 0 }); back(); }
  else if (scr === 'settings') {
    if (os.sub === 0) { header(c, w, 'Настройки', '#5a626e'); const items = ['Батарея', 'Тест устройства', 'О телефоне', 'Сброс настроек']; items.forEach((it, i) => { const y = 28 + i * 28; R(c, hov(0, y, w, 27) ? '#dde4ec' : '#fff', 0, y, w, 27); R(c, '#d0d4d8', 0, y + 27, w, 1); text(c, it.slice(0, 15), 8, y + 10, '#222', { shadow: 0 }); text(c, '›', w - 12, y + 10, '#888', { shadow: 0 }); }); back(); }
    else if (os.sub === 1) { header(c, w, 'Батарея', '#5a626e'); const pct = batteryPct(ph); rr(c, 20, 50, w - 40, 30, 5, '#222'); R(c, pct < 15 ? '#e0453a' : '#6adf7a', 23, 53, (w - 46) * pct / 100, 24); text(c, pct + '%', w / 2, 60, '#fff', { align: 'center' }); text(c, 'Здоровье:', 10, 100, '#222', { shadow: 0 }); text(c, ph.c.battery.bad ? 'износ 61%' : (ph.c.battery.isNew ? 'новая 100%' : 'износ 8%'), 10, 112, ph.c.battery.bad ? '#c0392b' : '#2a8a3a', { shadow: 0 }); text(c, ph.plug && chargeOK(ph) ? 'Идёт зарядка' : (ph.plug ? 'Зарядка не идёт!' : 'Кабель не подключён'), 10, 130, ph.plug && !chargeOK(ph) ? '#c0392b' : '#555', { shadow: 0 }); back(); }
    else if (os.sub === 2) { header(c, w, 'Тест устройства', '#5a626e'); const rows = testRows(ph); rows.forEach((r2: any, i: number) => { const y = 28 + i * 22; text(c, r2[0], 6, y, '#222', { shadow: 0 }); const res = os.test === 2 ? r2[1] : (os.test === 1 ? (((os.testT * 4 - i) | 0) > 0 ? r2[1] : '...') : '—'); const col = res === 'ОК' ? '#2a8a3a' : res === '—' || res === '...' ? '#888' : '#c0392b'; text(c, res, w - 6, y + 10, col, { align: 'right', shadow: 0 }); R(c, '#d0d4d8', 4, y + 19, w - 8, 1); }); const hb = hov(w / 2 - 36, h - 36, 72, 18); rr(c, w / 2 - 36, h - 36, 72, 18, 5, hb ? '#4a86c6' : '#3a6aa6'); text(c, os.test === 1 ? 'Тест...' : 'Запуск', w / 2, h - 31, '#fff', { align: 'center', shadow: 0 }); back(); }
    else if (os.sub === 3) { header(c, w, 'О телефоне', '#5a626e'); ['Модель:', m.name, 'ОС: МастерОС 3.2', 'Память: 128 ГБ', 'Владелец:', ph.visit.name.slice(0, 15), 'Батарея ' + m.mah + 'мАч'].forEach((l, i) => text(c, l, 8, 32 + i * 14, i % 2 ? '#222' : '#778', { shadow: 0 })); back(); }
    else if (os.sub === 4) { header(c, w, 'Сброс', '#8a3a30'); wrap('Все данные будут удалены. Фото и сообщения нельзя будет вернуть.', 15).forEach((l, i) => text(c, l, 6, 36 + i * 12, '#222', { shadow: 0 })); rr(c, w / 2 - 36, h - 56, 72, 18, 5, '#c0392b'); text(c, 'Стереть', w / 2, h - 51, '#fff', { align: 'center', shadow: 0 }); back(); }
  }
}
function testRows(ph: any) {
  const c = ph.c; const ok = (b: boolean) => b ? 'ОК' : 'ДЕФЕКТ';
  return [['Дисплей', ok(!c.display.bad)], ['Камера', ok(c.camera.in && !c.camera.bad && ph.conn.camConn)], ['Динамик', ok(c.speaker.in && !c.speaker.bad)], ['Микрофон', ok(c.mic.in && !c.mic.bad && !compBad(c.mic, 'mic'))], ['Батарея', ok(!c.battery.bad)], ['Зарядка', ph.plug ? ok(chargeOK(ph)) : 'нет кабеля'], ['Датчик влаги', (c.board.crust || 0) > 0.1 ? 'ВЛАГА' : 'ОК'], ['Кнопка', ok(!c.button.bad)]];
}
export function osClick(ph: any, x: number, y: number, w: number, h: number) {
  const os = ph.os; if (!os) return; const pw = ph.power;
  if (pw === 'recovery') {
    [0, 1, 2].forEach(i => { if (inside(x, y, 8, 70 + i * 34, w - 16, 26)) { A.sfx('click'); if (i === 0) startBoot(ph); else { ph.power = 'flashing'; ph.pt = 0; ph.wiping = i === 1; if (i === 1) { ph.wiped = true; } A.sfx('beep', 440); } } }); return;
  }
  if (pw !== 'on') return; A.sfx('tick');
  const scr = os.screen;
  if (scr === 'home') { APPS.forEach(([id], i) => { const gx = 4 + (i % 3) * ((w - 8) / 3), gy = 52 + Math.floor(i / 3) * 52; if (inside(x, y, gx, gy - 4, (w - 8) / 3, 48)) { os.screen = id; os.sub = 0; os.view = -1; os.call = -1; A.sfx('click'); if (id === 'camera') os.shot = 0; } }); return; }
  if (y > h - 12 && !(scr === 'camera') ) { if (os.sub > 0 && scr === 'settings') { os.sub = 0; return; } if (scr === 'chat' && os.sub === 1) { os.sub = 0; return; } if (scr === 'gallery' && os.view >= 0) { os.view = -1; return; } if (scr === 'contacts' && os.call >= 0) { os.call = -1; return; } os.screen = 'home'; os.play = false; os.rec = false; return; }
  if (scr === 'camera') { if (y > h - 12) { os.screen = 'home'; return; } if (inside(x, y, w / 2 - 12, h - 34, 24, 24)) { os.flash = 1; if (ph.c.speaker.in && !ph.c.speaker.bad) A.sfx('shutter'); } }
  if (scr === 'chat') { if (os.sub === 0) { NAMES.slice(0, 5).forEach((n, i) => { if (inside(x, y, 0, 26 + i * 30, w, 29)) { os.chat = i; os.sub = 1; os.replies = 0; } }); } else if (inside(x, y, w / 2 - 40, h - 36, 80, 18)) { os.replies++; A.sfx('notify'); } }
  if (scr === 'gallery' && os.view < 0) for (let i = 0; i < 9; i++) if (inside(x, y, 3 + (i % 3) * 44, 28 + Math.floor(i / 3) * 44, 42, 42)) os.view = i;
  if (scr === 'contacts') { if (os.call < 0) { NAMES.forEach((n, i) => { if (inside(x, y, 0, 26 + i * 24, w, 23)) { os.call = i; os.cn = 0; } }); } else if (inside(x, y, w / 2 - 14, h - 50, 28, 28)) os.call = -1; }
  if (scr === 'music' && inside(x, y, w / 2 - 14, 162, 28, 28)) { os.play = !os.play; os.pn = 0; }
  if (scr === 'rec' && inside(x, y, w / 2 - 14, 162, 28, 28)) { os.rec = !os.rec; if (os.rec && !ph.c.mic.bad) A.sfx('beep', 1000); }
  if (scr === 'settings') {
    if (os.sub === 0) { [1, 2, 3, 4].forEach((s2, i) => { if (inside(x, y, 0, 28 + i * 28, w, 27)) { os.sub = s2; if (s2 === 2) { os.test = 0; os.testT = 0; } } }); }
    else if (os.sub === 2 && inside(x, y, w / 2 - 36, h - 36, 72, 18) && os.test !== 1) { os.test = 1; os.testT = 0; }
    else if (os.sub === 4 && inside(x, y, w / 2 - 36, h - 56, 72, 18)) { ph.wiped = true; ph.soft = false; A.sfx('off'); os.sub = 0; ph.power = 'off'; }
  }
}
