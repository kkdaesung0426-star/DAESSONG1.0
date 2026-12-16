// 最小验证：① 穿透(ignore+forward)时渲染层能否收到 mousemove ② getCursorScreenPoint 的坐标空间
const { app, BrowserWindow, screen, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

let moves = 0;
ipcMain.on('t:move', (e, x, y) => {
  moves++;
  fs.appendFileSync(path.join(app.getPath('temp'), 'fwd.log'), `move ${x},${y}\n`);
});

app.whenReady().then(async () => {
  fs.writeFileSync(path.join(app.getPath('temp'), 'fwd.log'), '');
  const win = new BrowserWindow({
    x: 2200, y: 300, width: 300, height: 300,
    frame: false, transparent: true, skipTaskbar: true, alwaysOnTop: true,
    webPreferences: { preload: path.join(__dirname, '_t_fwd_preload.js'), backgroundThrottling: false },
  });
  await win.loadURL('data:text/html,<body style="margin:0;background:rgba(255,255,255,0.06)">x</body>');
  win.setIgnoreMouseEvents(true, { forward: true });
  win.showInactive();
  await new Promise((r) => setTimeout(r, 800));

  const ren = await win.webContents.executeJavaScript(`({ w: innerWidth, h: innerHeight, dpr: devicePixelRatio })`);
  const b = win.getBounds();
  console.log('BOUNDS ' + JSON.stringify(b));
  console.log('RENDERER ' + JSON.stringify(ren));
  const disp = screen.getDisplayNearestPoint({ x: b.x + 10, y: b.y + 10 });
  console.log('DISPLAY ' + JSON.stringify({ bounds: disp.bounds, workArea: disp.workArea, sf: disp.scaleFactor }));
  console.log('CURSOR_AT_START ' + JSON.stringify(screen.getCursorScreenPoint()));

  const t0 = Date.now();
  const timer = setInterval(() => {
    console.log('CURSOR ' + JSON.stringify(screen.getCursorScreenPoint()) + ' moves=' + moves + ' t=' + (Date.now() - t0));
  }, 500);
  setTimeout(() => {
    clearInterval(timer);
    console.log('FINAL moves=' + moves);
    app.quit();
  }, 9000);
});
