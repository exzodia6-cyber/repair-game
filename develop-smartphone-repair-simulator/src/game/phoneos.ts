// @ts-nocheck
// «МастерОС 2»: экран блокировки, рабочий стол, сообщения, контакты, фото, заметки, звонки, календарь, уведомления, приложения
import { R, rr, circle, ell, line, text, wrap, inside, shade, mix, fmtTime, P } from './gfx';
import { getStory } from './stories';
import { S } from './state';
import { phoneById } from './data';
import { bigText } from './ui';

export function newPhoneUI() { return { scr: 'lock', sel: 0, t: 0 }; }
const X = 208, Y = 6, W = 224, H = 348, SX = 214, SY = 14, SW = 212, SH = 332;

function trap_(c: any, x: number, y: number, w: number, col: string) { for (let i = 0; i < 6; i++) R(c, col, x - i, y - i, 1 + i * 2, 1); }
export function drawPhoto(c: any, k: string, x: number, y: number, w: number, h: number) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  if (k === 'sunset') { R(c, '#f2a24a', x, y, w, h); R(c, '#e8704a', x, y + h * 0.4, w, h * 0.3); circle(c, x + w / 2, y + h * 0.62, w * 0.18, '#ffe9a0'); R(c, '#2a3a5a', x, y + h * 0.66, w, h * 0.34); }
  if (k === 'cat') { R(c, '#cfe0e8', x, y, w, h); ell(c, x + w / 2, y + h * 0.66, w * 0.28, h * 0.25, '#d98a3a'); circle(c, x + w / 2, y + h * 0.42, w * 0.2, '#e89a4a'); R(c, '#e89a4a', x + w * 0.3, y + h * 0.18, 5, 8); R(c, '#e89a4a', x + w * 0.62, y + h * 0.18, 5, 8); P(c, '#222', x + w * 0.42, y + h * 0.4); P(c, '#222', x + w * 0.58, y + h * 0.4); }
  if (k === 'food') { R(c, '#7a5a3a', x, y, w, h); circle(c, x + w / 2, y + h / 2, w * 0.36, '#f0e8d0'); circle(c, x + w / 2, y + h / 2, w * 0.3, '#e8a040'); for (let i = 0; i < 5; i++) circle(c, x + w * (0.3 + (i * 0.17) % 0.4), y + h * (0.35 + (i * 0.13) % 0.3), 3, '#c0392b'); }
  if (k === 'city') { R(c, '#8ac0e8', x, y, w, h); for (let i = 0; i < 4; i++) R(c, ['#6a7a8a', '#4a5a6a', '#5a6a7a', '#3a4a5a'][i], x + i * w / 4, y + h * (0.3 + (i * 3 % 4) * 0.1), w / 4 - 1, h); R(c, '#3f8a4a', x, y + h * 0.88, w, h * 0.12); }
  if (k === 'night') { R(c, '#2a2f4a', x, y, w, h); for (let i = 0; i < 6; i++) { R(c, '#171a2c', x + i * w / 6, y + h * (0.3 + (i * 7 % 5) * 0.08), w / 6 - 1, h); for (let j = 0; j < 4; j++) R(c, '#ffd98a', x + i * w / 6 + 2, y + h * 0.5 + j * 6, 2, 2); } circle(c, x + w * 0.8, y + h * 0.18, 5, '#f4ead5'); }
  if (k === 'flower') { R(c, '#a8d890', x, y, w, h); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; circle(c, x + w / 2 + Math.cos(a) * w * 0.18, y + h / 2 + Math.sin(a) * h * 0.18, w * 0.12, '#f06a9a'); } circle(c, x + w / 2, y + h / 2, w * 0.08, '#ffd23c'); }
  if (k === 'stage') { R(c, '#1a1226', x, y, w, h); trap_(c, x + w * 0.3, y + h * 0.7, w * 0.4, 'rgba(255,230,120,.5)'); trap_(c, x + w * 0.7, y + h * 0.7, w * 0.4, 'rgba(255,120,200,.4)'); R(c, '#3a2a4a', x, y + h * 0.75, w, h * 0.25); circle(c, x + w / 2, y + h * 0.55, 5, '#e0b090'); R(c, '#2a2a5a', x + w / 2 - 4, y + h * 0.62, 9, 12); }
  if (k === 'cake') { R(c, '#f6e8d0', x, y, w, h); rr(c, x + w * 0.2, y + h * 0.45, w * 0.6, h * 0.35, 3, '#d98a8a'); R(c, '#fff', x + w * 0.2, y + h * 0.45, w * 0.6, 5); for (let i = 0; i < 3; i++) { R(c, '#4a9ad8', x + w * (0.35 + i * 0.15), y + h * 0.28, 2, 10); P(c, '#ffd23c', x + w * (0.35 + i * 0.15), y + h * 0.25); } }
  if (k === 'family') { R(c, '#e8d8b8', x, y, w, h); for (let i = 0; i < 3; i++) { circle(c, x + w * (0.25 + i * 0.25), y + h * 0.4, w * 0.08, '#e0b090'); R(c, ['#7b5a8a', '#3a5a8a', '#a0603a'][i], x + w * (0.25 + i * 0.25) - 7, y + h * 0.5, 14, h * 0.4); } R(c, '#8a6a4a', x, y, w, 3); R(c, '#8a6a4a', x, y + h - 3, w, 3); }
  if (k === 'car') { R(c, '#b8d8e8', x, y, w, h); R(c, '#6a7a6a', x, y + h * 0.7, w, h * 0.3); rr(c, x + w * 0.15, y + h * 0.45, w * 0.7, h * 0.3, 4, '#d9b73c'); R(c, '#9ad0ff', x + w * 0.3, y + h * 0.35, w * 0.3, h * 0.15); circle(c, x + w * 0.3, y + h * 0.76, 5, '#222'); circle(c, x + w * 0.7, y + h * 0.76, 5, '#222'); }
  if (k === 'kid') { R(c, '#cfe8c0', x, y, w, h); circle(c, x + w / 2, y + h * 0.4, w * 0.14, '#f0c9a6'); R(c, '#3a9a5a', x + w / 2 - 9, y + h * 0.54, 18, h * 0.3); R(c, '#3a9a5a', x + w / 2 + 6, y + h * 0.3, 8, 4); R(c, '#f06a5a', x + w / 2 - 10, y + h * 0.26, 20, 4); }
  if (k === 'doc') { R(c, '#e8e8e8', x, y, w, h); for (let i = 0; i < 6; i++) R(c, '#888', x + 8, y + 8 + i * 8, w - 16 - (i % 3) * 14, 2); }
  c.restore();
}

export function drawPhoneOS(c: any, job: any, ui: any, hits: any[], mx: number, my: number, cb: any) {
  const st = getStory(job); const m = phoneById(job.model); job.dec = job.dec || {};
  R(c, 'rgba(0,0,0,.7)', 0, 0, 640, 360);
  rr(c, X - 2, Y - 2, W + 4, H + 4, 16, '#000'); rr(c, X, Y, W, H, 14, m.body); rr(c, X + 3, Y + 3, W - 6, H - 6, 11, '#0a0a0e');
  R(c, '#0a0a0e', SX - 1, SY - 1, SW + 2, SH + 2); c.save(); c.beginPath(); c.rect(SX, SY, SW, SH); c.clip(); c.translate(SX, SY);
  const w = SW, h = SH; const lx = mx - SX, ly = my - SY; const local: any[] = [];
  const btn = (x: number, y: number, bw: number, bh: number, label: string, f: any, col = '#3a4a6a') => { const hv = inside(lx, ly, x, y, bw, bh); R(c, '#000', x, y, bw, bh); R(c, hv ? shade(col, 0.2) : col, x + 1, y + 1, bw - 2, bh - 2); text(c, label, x + bw / 2, y + (bh - 8) / 2, '#fff', { align: 'center', shadow: 0 }); local.push({ x, y, w: bw, h: bh, f }); };
  const area = (x: number, y: number, bw: number, bh: number, f: any) => local.push({ x, y, w: bw, h: bh, f });
  const wall = () => { const [a, b] = st.wall; for (let i = 0; i < h; i += 4) R(c, mix(a, b, Math.pow(i / h, 1.4)), 0, i, w, 4); circle(c, w * 0.7, h * 0.3, 22, 'rgba(255,255,255,.18)'); for (let i = 0; i < 3; i++) trap_(c, w * (0.2 + i * 0.3), h * 0.9, 50 + i * 8, shade(a, -0.35 - i * 0.05)); };
  const bar = (title: string, col = '#2a3a5a') => { R(c, col, 0, 12, w, 14); text(c, title, w / 2, 15, '#fff', { align: 'center', shadow: 0 }); };
  const status = (dark = false) => { R(c, dark ? 'rgba(0,0,0,.4)' : '#1a2234', 0, 0, w, 12); text(c, fmtTime(S.min), 4, 2, '#fff', { shadow: 0 }); R(c, '#fff', w - 24, 3, 16, 6); R(c, '#111', w - 23, 4, 14, 4); R(c, '#6adf7a', w - 23, 4, 11, 4); R(c, '#fff', w - 8, 5, 2, 2); };
  const nav = () => { R(c, 'rgba(0,0,0,.6)', 0, h - 18, w, 18); btn(2, h - 16, 66, 14, '‹ назад', () => { const P2: any = { th: 'msg', ph1: 'pho', n1: 'not' }; ui.scr = P2[ui.scr] || 'home'; }, '#2a3040'); btn(72, h - 16, 66, 14, 'домой', () => { ui.scr = 'home'; ui.back = null; }, '#2a3040'); btn(142, h - 16, 68, 14, 'закрыть', () => cb.close(), '#5a3030'); };
  const go = (scr: string, sel = 0) => { ui.back = ui.scr; ui.scr = scr; ui.sel = sel; };
  const scr = ui.scr;
  if (scr === 'lock') {
    wall(); status(true); bigText(c, fmtTime(S.min), w / 2, 22, 3, '#fff', 'rgba(0,0,0,.4)', 'center'); text(c, 'День ' + S.day, w / 2, 56, '#fff', { align: 'center' });
    R(c, 'rgba(0,0,0,.4)', 8, 80, w - 16, 50); text(c, 'Экран работает ✓', w / 2, 86, '#9aff9a', { align: 'center', shadow: 0 }); text(c, 'Ремонт проверен', w / 2, 98, '#fff', { align: 'center', shadow: 0 }); text(c, 'Владелец: ' + job.name.slice(0, 16), w / 2, 112, '#ffe2a0', { align: 'center', shadow: 0 });
    st.notifs.slice(0, 2).forEach((n: string, i: number) => { R(c, 'rgba(255,255,255,.88)', 8, 142 + i * 34, w - 16, 30); wrap(n, 24).slice(0, 2).forEach((l, j) => text(c, l, 14, 146 + i * 34 + j * 11, '#222', { shadow: 0 })); });
    text(c, 'Чужие сообщения — это', w / 2, 220, '#ffe2a0', { align: 'center', shadow: 0 }); text(c, 'личное. Решайте сами.', w / 2, 232, '#ffe2a0', { align: 'center', shadow: 0 });
    btn(8, 252, w - 16, 28, 'Вернуть без просмотра', () => cb.close(true), '#2f7a4a');
    btn(8, 288, w - 16, 28, 'Открыть и посмотреть', () => { if (!job.snooped) { job.snooped = true; } ui.scr = 'home'; }, '#6a4a2a');
  } else if (scr === 'home') {
    wall(); status(true);
    const apps: any[] = [['msg', 'Сообщ.', '#3aa66a'], ['con', 'Контакты', '#4a86c6'], ['pho', 'Фото', '#d9863a'], ['not', 'Заметки', '#d9b83a'], ['cal', 'Звонки', '#b04a4a'], ['clr', 'Календ.', '#6a5aaa'], ['ntf', 'Уведомл.', '#555a66']];
    st.apps.forEach((a: any) => apps.push(['app:' + a.id, a.name.slice(0, 8), a.col]));
    apps.forEach(([id, label, col]: any, i: number) => { const gx = 12 + (i % 3) * 66, gy = 22 + Math.floor(i / 3) * 64; rr(c, gx - 1, gy - 1, 52, 52, 12, '#000'); const hv = inside(lx, ly, gx, gy, 50, 50); rr(c, gx, gy, 50, 50, 11, hv ? shade(col, 0.2) : col); R(c, shade(col, 0.3), gx + 4, gy + 2, 42, 1); bigText(c, (id.startsWith('app:') ? label : label)[0], gx + 25, gy + 14, 3, '#fff', 'rgba(0,0,0,.3)', 'center'); text(c, label, gx + 25, gy + 54, '#fff', { align: 'center' }); area(gx, gy, 50, 54, () => { if (id === 'msg') go('msg'); else if (id === 'con') go('con'); else if (id === 'pho') go('pho'); else if (id === 'not') go('not'); else if (id === 'cal') go('call'); else if (id === 'clr') go('cal'); else if (id === 'ntf') go('ntf'); else go('app', st.apps.findIndex((a: any) => 'app:' + a.id === id)); }); });
    nav();
  } else {
    R(c, '#eef0f4', 0, 0, w, h); status();
    if (scr === 'msg') {
      bar('Сообщения', '#2f8a5a'); st.chats.forEach((ch: any, i: number) => { const y = 28 + i * 34; if (y > h - 52) return; const hv = inside(lx, ly, 0, y, w, 33); R(c, hv ? '#dde8e0' : '#fff', 0, y, w, 33); R(c, '#d0d4d8', 0, y + 33, w, 1); circle(c, 16, y + 16, 10, ['#d9863a', '#4a86c6', '#b04a8a', '#3aa66a', '#6a727e'][i % 5]); text(c, ch[0][0], 12, y + 12, '#fff', { shadow: 0 }); text(c, ch[0].slice(0, 20), 32, y + 6, '#222', { shadow: 0 }); text(c, ch[1][ch[1].length - 1].replace('>', '').slice(0, 22), 32, y + 19, '#778', { shadow: 0 }); if (ch[2] && job.dec[i] === undefined) circle(c, w - 12, y + 16, 4, '#e0453a'); area(0, y, w, 33, () => go('th', i)); });
      nav();
    } else if (scr === 'th') {
      const ci = ui.sel, ch = st.chats[ci]; bar(ch[0].slice(0, 22), '#2f8a5a'); const dec = ch[2] && job.dec[ci];
      const items: any[] = ch[1].map((t: string) => { const me = t[0] === '>'; return { me, t: me ? t.slice(1) : t }; });
      if (ch[2] && dec !== undefined) items.push({ me: true, sys: true, t: ch[2].o[dec][1] });
      const hasChoice = ch[2] && dec === undefined; const bot = hasChoice ? h - 18 - (ch[2].o.length * 26 + 28) : h - 20;
      let y = bot - 4; for (let i = items.length - 1; i >= 0; i--) { const it = items[i], ls = wrap(it.t, 21), bh = ls.length * 10 + 8; y -= bh + 4; if (y < 28) break; const bw = Math.max(...ls.map((l: string) => l.length)) * 8 + 12; const bx = it.me ? w - bw - 6 : 6; rr(c, bx, y, bw, bh, 4, it.sys ? '#f4e6a0' : it.me ? '#b8e0b0' : '#fff'); ls.forEach((l: string, j: number) => text(c, l, bx + 6, y + 5 + j * 10, '#222', { shadow: 0 })); }
      if (hasChoice) { const oy = h - 18 - (ch[2].o.length * 26 + 24); R(c, '#2a2a3a', 0, oy, w, h - 18 - oy); wrap(ch[2].q, 25).slice(0, 2).forEach((l: string, j: number) => text(c, l, 6, oy + 3 + j * 10, '#ffe2a0', { shadow: 0 })); ch[2].o.forEach((o: any, oi: number) => { const by = oy + 24 + oi * 26; btn(4, by, w - 8, 24, '', () => { job.dec[ci] = oi; cb.apply(o[2] || {}, job); }, oi === 0 ? '#2f6a4a' : '#4a4a6a'); wrap(o[0], 24).slice(0, 2).forEach((l: string, j: number, a: string[]) => text(c, l, w / 2, by + (a.length === 1 ? 8 : 3 + j * 10), '#fff', { align: 'center', shadow: 0 })); }); }
      nav();
    } else if (scr === 'con') { bar('Контакты', '#4a86c6'); st.contacts.slice(0, 11).forEach((k: any, i: number) => { const y = 28 + i * 24; R(c, i % 2 ? '#f6f7fa' : '#fff', 0, y, w, 24); circle(c, 14, y + 12, 8, '#8aa0c0'); text(c, k[0][0], 11, y + 8, '#fff', { shadow: 0 }); text(c, k[0].slice(0, 18), 28, y + 4, '#222', { shadow: 0 }); text(c, k[1], 28, y + 14, '#889', { shadow: 0 }); }); nav(); }
    else if (scr === 'pho') { bar('Фото', '#d9863a'); st.photos.slice(0, 8).forEach((p: any, i: number) => { const x = 6 + (i % 2) * 104, y = 32 + Math.floor(i / 2) * 76; drawPhoto(c, p[0], x, y, 98, 68); R(c, '#000', x, y + 58, 98, 10); text(c, p[1].slice(0, 11), x + 2, y + 59, '#fff', { shadow: 0 }); area(x, y, 98, 68, () => go('ph1', i)); }); nav(); }
    else if (scr === 'ph1') { const p = st.photos[ui.sel]; bar('Фото', '#d9863a'); drawPhoto(c, p[0], 6, 34, w - 12, 150); wrap(p[1], 24).forEach((l: string, i: number) => text(c, l, 8, 192 + i * 11, '#222', { shadow: 0 })); text(c, (ui.sel + 1) + ' / ' + st.photos.length, w / 2, 250, '#889', { align: 'center', shadow: 0 }); nav(); }
    else if (scr === 'not') { bar('Заметки', '#d9b83a'); st.notes.slice(0, 8).forEach((n: any, i: number) => { const y = 28 + i * 26; R(c, i % 2 ? '#fffbe8' : '#fff6d0', 0, y, w, 26); text(c, n[0].slice(0, 24), 6, y + 4, '#333', { shadow: 0 }); text(c, n[1].split('\n')[0].slice(0, 25), 6, y + 15, '#998', { shadow: 0 }); area(0, y, w, 26, () => go('n1', i)); }); nav(); }
    else if (scr === 'n1') { const n = st.notes[ui.sel]; bar(n[0].slice(0, 22), '#d9b83a'); R(c, '#fffbe8', 0, 26, w, h - 44); n[1].split('\n').forEach((ln: string, k: number) => wrap(ln, 25).forEach((l: string, j: number) => text(c, l, 6, 34 + (k * 2 + j) * 11, '#333', { shadow: 0 }))); nav(); }
    else if (scr === 'call') { bar('Журнал звонков', '#b04a4a'); st.calls.slice(0, 10).forEach((k: any, i: number) => { const y = 28 + i * 24; R(c, i % 2 ? '#f6f7fa' : '#fff', 0, y, w, 24); const col = k[1] === 'miss' ? '#e0453a' : k[1] === 'in' ? '#3aa66a' : '#4a86c6'; text(c, k[1] === 'miss' ? 'X' : k[1] === 'in' ? '<' : '>', 6, y + 8, col, { shadow: 0 }); text(c, k[0].slice(0, 16), 22, y + 4, '#222', { shadow: 0 }); text(c, (k[1] === 'miss' ? 'пропущен ' : k[1] === 'in' ? 'входящий ' : 'исходящий ') + k[2], 22, y + 14, '#889', { shadow: 0 }); }); nav(); }
    else if (scr === 'cal') { bar('Календарь', '#6a5aaa'); st.cal.slice(0, 8).forEach((k: any, i: number) => { const y = 30 + i * 28; R(c, '#fff', 4, y, w - 8, 26); R(c, '#6a5aaa', 4, y, 3, 26); text(c, k[0], 12, y + 4, '#6a5aaa', { shadow: 0 }); text(c, k[1].slice(0, 24), 12, y + 15, '#222', { shadow: 0 }); }); nav(); }
    else if (scr === 'ntf') { bar('Уведомления', '#555a66'); st.notifs.forEach((n: string, i: number) => { const y = 30 + i * 36; R(c, '#fff', 4, y, w - 8, 32); R(c, '#e0453a', 4, y, 3, 32); wrap(n, 24).slice(0, 3).forEach((l: string, j: number) => text(c, l, 12, y + 4 + j * 10, '#222', { shadow: 0 })); }); text(c, 'Больше уведомлений нет', w / 2, 30 + st.notifs.length * 36 + 8, '#889', { align: 'center', shadow: 0 }); nav(); }
    else if (scr === 'app') { const a = st.apps[ui.sel] || st.apps[0]; bar(a.name.slice(0, 22), a.col); R(c, shade(a.col, 0.7), 0, 26, w, 60); bigText(c, a.name[0], w / 2, 34, 4, a.col, 'rgba(255,255,255,.4)', 'center'); a.lines.forEach((l: string, i: number) => { R(c, '#fff', 6, 94 + i * 30, w - 12, 26); wrap(l, 24).slice(0, 2).forEach((q: string, j: number) => text(c, q, 12, 99 + i * 30 + j * 10, '#333', { shadow: 0 })); }); text(c, '(вымышленное приложение)', w / 2, 94 + a.lines.length * 30 + 10, '#889', { align: 'center', shadow: 0 }); nav(); }
  }
  c.restore();
  local.forEach(l => hits.push({ x: l.x + SX, y: l.y + SY, w: l.w, h: l.h, f: l.f }));
}
