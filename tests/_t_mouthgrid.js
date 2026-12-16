// 扫张嘴幅度：固定 transform 看哪个最像「张嘴唱歌」
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

const OUT = path.join(__dirname, '_frames');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CANDS = [
  [1.0, 1.0],
  [1.24, 1.16],
  [1.36, 1.24],
  [1.48, 1.34],
  [1.6, 1.44],
  [1.95, 1.68],
];

app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const win = new BrowserWindow({
    width: 420, height: 560, show: false, transparent: true, backgroundColor: '#00000000',
    webPreferences: { offscreen: true, preload: path.join(__dirname, '_shot_preload.js'), backgroundThrottling: false },
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await sleep(800);
  await win.webContents.executeJavaScript(`
    (() => {
      document.documentElement.style.setProperty('--pet-h', '520px');
      ['notes','rings','zzz','spot','shadow','micw','bubble'].forEach(id => {
        const n = document.getElementById(id); if (n) n.style.display = 'none';
      });
      document.getElementById('stage').className = 'stage singing acting';
      return 'ok';
    })()
  `);
  await sleep(400);

  for (let i = 0; i < CANDS.length; i++) {
    const [sx, sy] = CANDS[i];
    const n = await win.webContents.executeJavaScript(`
      (() => {
        document.querySelectorAll('.f-mouth').forEach(m => {
          m.getAnimations().forEach(a => a.cancel());
          m.style.animation = 'none';
          m.style.transform = 'scale(${sx}, ${sy})';
        });
        return document.querySelectorAll('.f-mouth').length;
      })()
    `);
    await sleep(200);
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(OUT, 'mg_' + i + '.png'), img.toPNG());
    console.log('MGPOS', i, sx, sy, 'mouths=' + n);
  }
  console.log('MG_OK');
  app.quit();
});
