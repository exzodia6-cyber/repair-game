// @ts-nocheck
// Ядро игры: цикл, ввод, масштабирование, сцены, пауза, настройки
import { W, H, R, rr, line, text, panel, button, inside, mk, cx, wrap, money } from './gfx';
import { S, settings, saveSettings, newGame, load, hasSave, save, toasts, toast, upg } from './state';
import { advance } from './orders';
import { drawClock, timeMul, setSpeed } from './clock';
import { A } from './audio';
import { Shop } from './shop';
import { Bench } from './bench';
import { Computer } from './computer';
import { Menu, Report, Ending } from './ui';

export class Game {
  canvas: HTMLCanvasElement; c: CanvasRenderingContext2D; container: HTMLElement; scenes: any = {}; scene: any; name = ''; mx = 0; my = 0; down = false; last = 0; paused = false; pauseSub = 'main'; trans: any = null; prev: any; autoT = 0; drag: any = null; hud: any[] = []; setBack: any = null; cursorT = 0; t = 0;
  constructor(canvas: HTMLCanvasElement, container: HTMLElement) {
    this.canvas = canvas; this.container = container; canvas.width = W; canvas.height = H; this.c = canvas.getContext('2d')!; this.c.imageSmoothingEnabled = false; this.prev = mk(W, H);
    this.scenes = { menu: new Menu(this), shop: new Shop(this), bench: new Bench(this), computer: new Computer(this), report: new Report(this), ending: new Ending(this) };
    this.scene = this.scenes.menu; this.name = 'menu'; this.scene.enter();
    const pos = (e: MouseEvent) => { const r = canvas.getBoundingClientRect(); this.mx = Math.max(0, Math.min(W - 1, ((e.clientX - r.left) / r.width) * W)); this.my = Math.max(0, Math.min(H - 1, ((e.clientY - r.top) / r.height) * H)); };
    canvas.addEventListener('mousemove', e => { pos(e); if (this.paused) { if (this.drag) this.settingsClick(this.mx, this.my, true); return; } if (this.drag) this.settingsClick(this.mx, this.my, true); this.scene.onMove && this.scene.onMove(this.mx, this.my); });
    canvas.addEventListener('mousedown', e => { pos(e); this.down = true; A.init(); if (!A.musicOn) { A.startMusic(); } if (this.trans) return; if (this.paused) { this.pauseClick(this.mx, this.my); return; } if (this.hudClick()) return; this.scene.onDown && this.scene.onDown(this.mx, this.my, e.button); });
    window.addEventListener('mouseup', e => { this.down = false; this.drag = null; if (this.paused || this.trans) return; this.scene.onUp && this.scene.onUp(this.mx, this.my, e.button); });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (k === 'escape') { e.preventDefault(); this.esc(); return; } if (!this.paused && S.day && !S.over && ['shop', 'bench', 'computer'].includes(this.name)) { if (['1', '2', '3', '5'].includes(k)) { setSpeed(+k); return; } if (k === ' ') { e.preventDefault(); S.hold = !S.hold; S.ff = false; return; } } if (['q', 'p', 'h', 'enter'].includes(k) || 'йзр'.includes(k)) { if (!this.paused && this.scene.onKey) this.scene.onKey(k); } });
    window.addEventListener('resize', () => this.fit()); document.addEventListener('fullscreenchange', () => { settings.fullscreen = !!document.fullscreenElement; this.fit(); });
    this.fit(); A.vol.music = settings.music; A.vol.sfx = settings.sfx;
    window.addEventListener('beforeunload', () => { if (S.day && !S.over) save(); });
    requestAnimationFrame(t => { this.last = t; this.loop(t); });
  }
  hudClick() { if (this.name !== 'bench' && this.name !== 'computer') return false; for (const h of this.hud) if (inside(this.mx, this.my, h.x, h.y, h.w, h.h)) { h.f(); return true; } return false; }
  // игровое время: общий для мастерской, компьютера и рабочего стола
  tickTime(dt: number) {
    if (!S.day || S.over || !['shop', 'bench', 'computer'].includes(this.name) || this.trans) return;
    if (this.scene.blocked && this.scene.blocked()) return; let mul = timeMul(); if (!mul) return; if (this.name === 'bench' && upg('desk') && !S.ff) mul *= 0.85;
    const r = advance(dt, mul); if (r) { S.ff = false; this.scenes.shop.onTime(r); }
  }
  fit() { const s0 = Math.min(window.innerWidth / W, window.innerHeight / H); const s = s0 >= 2 ? Math.floor(s0) : s0; this.canvas.style.width = Math.floor(W * s) + 'px'; this.canvas.style.height = Math.floor(H * s) + 'px'; }
  fullscreen(on?: boolean) { const want = on === undefined ? !document.fullscreenElement : on; try { if (want && !document.fullscreenElement) this.container.requestFullscreen(); else if (!want && document.fullscreenElement) document.exitFullscreen(); } catch (e) { } }
  newGame() { newGame(); this.go('shop', { newDay: true }); A.sfx('good'); }
  cont() { if (load()) this.go('shop', { resume: true }); }
  go(name: string, arg?: any) {
    if (this.scene.exit) this.scene.exit(); const from = this.name;
    const pc = this.prev.getContext('2d'); pc.drawImage(this.canvas, 0, 0);
    this.name = name; this.scene = this.scenes[name]; this.scene.enter && this.scene.enter(arg);
    this.trans = { t: 0, dir: name === 'bench' ? -1 : from === 'bench' ? 1 : 0 }; if (name === 'bench' || from === 'bench') A.sfx('paper');
    if (name === 'menu') { A.setAmb(0.5, 0.3); }
  }
  esc() {
    if (this.paused) { if (this.pauseSub === 'set') { this.pauseSub = 'main'; saveSettings(); } else this.paused = false; return; }
    if (this.name === 'menu') { if (this.scene.sub === 'set') { this.scene.sub = 'main'; saveSettings(); } return; }
    if (this.name === 'computer') { this.go('shop', { from: 'computer', back: this.scene.back }); return; }
    if (this.name === 'shop' && this.scene.escClose && this.scene.escClose()) return;
    if (this.name === 'report' || this.name === 'ending') return;
    this.paused = true; this.pauseSub = 'main';
  }
  loop(t: number) {
    const dt = Math.min(0.05, (t - this.last) / 1000); this.last = t; this.t += dt;
    if (!this.paused) {
      this.scene.update(dt); this.tickTime(dt); if (this.trans) { this.trans.t += dt / 0.55; if (this.trans.t >= 1) this.trans = null; }
      if (S.day && !S.over && (this.name === 'shop' || this.name === 'bench')) { this.autoT += dt; if (this.autoT > 25) { this.autoT = 0; if (this.name === 'shop' && !this.scene.cur) save(); } }
    }
    toasts.forEach(q => q.t += dt); while (toasts.length && toasts[0].t > 4) toasts.shift();
    this.draw(); requestAnimationFrame(tt => this.loop(tt));
  }
  draw() {
    const c = this.c; c.imageSmoothingEnabled = false; c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, W, H);
    this.hud = []; this.scene.draw(c);
    if (this.name === 'bench' || this.name === 'computer') { drawClock(c, 452, 0, this.mx, this.my, this.hud, true); if (S.hold) text(c, 'ПАУЗА ВРЕМЕНИ', 320, 24, '#ffd23c', { align: 'center', outline: '#000' }); }
    if (this.trans) { const t = this.trans.t, e = t * t * (3 - 2 * t); if (this.trans.dir) { c.drawImage(this.prev, 0, Math.round(this.trans.dir * e * H)); } else { c.globalAlpha = 1 - e; c.drawImage(this.prev, 0, 0); c.globalAlpha = 1; } }
    // уведомления
    toasts.forEach((q, i) => { const a = Math.min(1, (4 - q.t) * 2, q.t * 6), y = 18 + i * 14, w = q.msg.length * 8 + 12; c.globalAlpha = a; R(c, q.kind === 'good' ? 'rgba(20,60,30,.92)' : q.kind === 'bad' ? 'rgba(70,24,20,.92)' : 'rgba(20,20,30,.92)', W - w - 6, y, w, 13); R(c, q.kind === 'good' ? '#6fe08a' : q.kind === 'bad' ? '#ff8a7a' : '#9ad0ff', W - w - 6, y, 2, 13); text(c, q.msg, W - w + 2, y + 3, '#fff', { shadow: 0 }); c.globalAlpha = 1; });
    if (this.paused) this.drawPause(c);
    this.drawCursor(c);
  }
  drawCursor(c: any) {
    const x = Math.round(this.mx), y = Math.round(this.my); const b = this.name === 'bench' ? this.scene : null; if (b && (b.tool || b.held || b.cableHeld) && !this.paused) { R(c, '#fff', x - 1, y, 3, 1); R(c, '#fff', x, y - 1, 1, 3); return; }
    const pts = ['1', '11', '121', '1221', '12221', '122221', '1222221', '12222211', '122221', '121121', '11 121', '1  121', '    121', '    11'];
    pts.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const ch = row[i]; if (ch === '1') R(c, '#14100c', x + i, y + j, 1, 1); else if (ch === '2') R(c, this.down ? '#ffd23c' : '#fff6e0', x + i, y + j, 1, 1); } });
  }
  // ----- пауза / настройки -----
  drawPause(c: any) {
    R(c, 'rgba(6,4,2,.7)', 0, 0, W, H);
    if (this.pauseSub === 'set') { this.settingsUI(c, () => { this.pauseSub = 'main'; saveSettings(); }); return; }
    panel(c, 220, 80, 200, 190, { bg: '#1e1812' }); text(c, 'ПАУЗА', 320, 94, '#ffd23c', { align: 'center' });
    ['Продолжить', 'Настройки', 'Сохранить и в меню'].forEach((l, i) => button(c, 236, 120 + i * 34, 168, 26, l, inside(this.mx, this.my, 236, 120 + i * 34, 168, 26)));
    text(c, 'День ' + (S.day || 1) + '   ' + money(S.money || 0), 320, 232, '#b8a888', { align: 'center', shadow: 0 }); text(c, 'Игра сохраняется автоматически', 320, 248, '#7a6a58', { align: 'center', shadow: 0 });
  }
  pauseClick(x: number, y: number) {
    if (this.pauseSub === 'set') { this.settingsClick(x, y); return; }
    [0, 1, 2].forEach(i => { if (inside(x, y, 236, 120 + i * 34, 168, 26)) { A.sfx('click'); if (i === 0) this.paused = false; if (i === 1) this.pauseSub = 'set'; if (i === 2) { if (this.name === 'bench') this.scene.release(); save(); this.paused = false; this.go('menu'); } } });
  }
  sliders() { return [{ k: 'music', y: 112, label: 'Музыка' }, { k: 'sfx', y: 142, label: 'Звуки и дождь' }]; }
  settingsUI(c: any, back: any) {
    this.setBack = back; panel(c, 150, 60, 340, 240, { bg: '#1e1812' }); text(c, 'НАСТРОЙКИ', 320, 72, '#ffd23c', { align: 'center' });
    this.sliders().forEach(s => { text(c, s.label, 170, s.y - 12, '#e0d4b4', { shadow: 0 }); R(c, '#0a0806', 170, s.y, 200, 8); R(c, '#6a8a4a', 171, s.y + 1, 198 * settings[s.k], 6); R(c, '#f4ead5', 170 + 198 * settings[s.k], s.y - 3, 4, 14); text(c, Math.round(settings[s.k] * 100) + '%', 390, s.y, '#fff', { shadow: 0 }); });
    button(c, 170, 170, 300, 22, 'Полный экран: ' + (document.fullscreenElement ? 'вкл' : 'выкл'), inside(this.mx, this.my, 170, 170, 300, 22));
    button(c, 170, 200, 300, 22, 'Подсказки обучения: ' + (settings.hints ? 'вкл' : 'выкл'), inside(this.mx, this.my, 170, 200, 300, 22));
    button(c, 220, 262, 200, 24, 'Назад', inside(this.mx, this.my, 220, 262, 200, 24), { col: '#6a4a2a' });
    text(c, 'Мышь: ЛКМ — действие, ПКМ — отложить', 320, 236, '#7a6a58', { align: 'center', shadow: 0 });
  }
  settingsClick(x: number, y: number, dragging = false) {
    const ss = this.sliders();
    if (!dragging) { for (const s of ss) if (inside(x, y, 164, s.y - 6, 212, 20)) this.drag = s.k; }
    if (this.drag) { settings[this.drag] = Math.max(0, Math.min(1, (x - 171) / 198)); A.setVol(settings.music, settings.sfx); if (!dragging) A.sfx('click'); return; }
    if (inside(x, y, 170, 170, 300, 22)) { this.fullscreen(); A.sfx('click'); }
    if (inside(x, y, 170, 200, 300, 22)) { settings.hints = !settings.hints; A.sfx('click'); if (!settings.hints && S.tut) S.tut = false; }
    if (inside(x, y, 220, 262, 200, 24)) { A.sfx('click'); saveSettings(); this.setBack && this.setBack(); }
  }
}
