// 诊断拖拽：真实布局下，角色身上的点到底命中哪个元素？pointerdown 是否触发？
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

for (const ch of [
  'pet:init', 'pet:hover', 'pet:menu', 'pet:drag-start', 'pet:drag-end',
  'pet:quit', 'pet:log',
]) ipcMain.on(ch, () => {});
ipcMain.handle('pet:init', () => ({ scale: 0.7, alwaysOnTop: true }));

const W = 274, H = 298; // 0.7 缩放下的真实窗口尺寸（petH 210 + 88, petW + 64）

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: W, height: H, show: true,
    transparent: true, frame: false, skipTaskbar: true, alwaysOnTop: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false },
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await new Promise((r) => setTimeout(r, 1200));

  const probe = await win.webContents.executeJavaScript(`
    (() => {
      const pet = document.getElementById('pet');
      const r = pet.getBoundingClientRect();
      const cx = Math.round(r.left + r.width / 2);
      const cy = Math.round(r.top + r.height * 0.55);
      const hit = document.elementFromPoint(cx, cy);
      window.__downs = [];
      for (const el of [document, pet, document.body]) {
        el.addEventListener('pointerdown', (e) => window.__downs.push((el.id || el.nodeName) + ':' + e.target.id), true);
        el.addEventListener('mousedown', (e) => window.__downs.push('md:' + (el.id || el.nodeName) + '>' + e.target.id), true);
      }
      return {
        petRect: { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) },
        probe: { cx, cy },
        hitId: hit && (hit.id || hit.className || hit.nodeName),
        hitTag: hit && hit.tagName,
        hitPointerEvents: hit && getComputedStyle(hit).pointerEvents,
        petPointerEvents: getComputedStyle(pet).pointerEvents,
        winsize: [innerWidth, innerHeight],
      };
    })()
  `);

  // 用注入输入事件模拟一次按下（绕过系统点击穿透，只验证渲染层与 DOM 命中）
  win.webContents.sendInputEvent({ type: 'mouseDown', x: probe.probe.cx, y: probe.probe.cy, button: 'left', clickCount: 1 });
  win.webContents.sendInputEvent({ type: 'mouseUp', x: probe.probe.cx, y: probe.probe.cy, button: 'left', clickCount: 1 });
  await new Promise((r) => setTimeout(r, 300));
  const downs = await win.webContents.executeJavaScript('JSON.stringify(window.__downs)');

  console.log('PROBE ' + JSON.stringify(probe));
  console.log('DOWNS ' + downs);
  app.quit();
});
