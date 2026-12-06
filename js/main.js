// 進入點
import { fitStage, toast } from './ui/dom.js';
import { FX } from './ui/fx.js';
import { app } from './ui/app.js';
import { Audio } from './audio/audio.js';
import { iconURL } from './gfx/icons.js';
import { devStart } from './dev.js';

const params = new URLSearchParams(location.search);
const dev = params.get('dev');

async function boot() {
  if (dev) {
    // 測試模式：不寫入存檔
    try { Storage.prototype.setItem = () => {}; } catch { /* 忽略 */ }
  }
  fitStage();
  window.addEventListener('resize', fitStage);
  window.addEventListener('orientationchange', () => setTimeout(fitStage, 200));
  FX.attach(document.getElementById('fx'));
  const fav = document.querySelector('link[rel="icon"]');
  if (fav) fav.href = iconURL('lantern:yellow');
  const rot = document.getElementById('rotate');
  rot.addEventListener('click', () => rot.classList.remove('can'));
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('pointerdown', () => Audio.init());
  document.addEventListener('visibilitychange', () => {
    if (!Audio.ctx) return;
    if (document.hidden) Audio.ctx.suspend(); else Audio.ctx.resume();
  });
  window.addEventListener('error', (e) => { console.error(e.error || e.message); toast(`<span class="red-t">發生錯誤：</span>${String(e.message).slice(0, 60)}`); });
  window.addEventListener('unhandledrejection', (e) => { console.error(e.reason); toast(`<span class="red-t">發生錯誤：</span>${String(e.reason && e.reason.message || e.reason).slice(0, 60)}`); });
  app.init();
  try { await document.fonts.load('12px Cubic11'); } catch { /* 忽略 */ }
  if (dev) { await devStart(app, dev, params); return; }
  app.go('title');
}

boot();
window.__app = app;
