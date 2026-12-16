// 采样 16 秒：常态应为 closed，偶尔极短地翻成 open（睁一瞬）
const { app, BrowserWindow } = require('electron');
const path = require('path');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 300, height: 388, show: false, transparent: true, backgroundColor: '#00000000',
    webPreferences: { offscreen: true, preload: path.join(__dirname, '_shot_preload.js'), backgroundThrottling: false },
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await sleep(600);
  const samples = await win.webContents.executeJavaScript(`
    (async () => {
      const hd = document.querySelector('.rig-stand .p-head');
      const out = [];
      const t0 = Date.now();
      let last = null;
      while (Date.now() - t0 < 16000) {
        const v = hd.getAttribute('data-eyes');
        if (v !== last) { out.push({ t: Date.now() - t0, state: v }); last = v; }
        await new Promise(r => setTimeout(r, 25));
      }
      return out;
    })()
  `);
  console.log('BLINK_SAMPLES ' + JSON.stringify(samples));
  app.quit();
});
