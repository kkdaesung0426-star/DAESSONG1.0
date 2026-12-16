// 两形态 × 四相位：验证嘴「从鼻子下沿张开」的形态
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

const OUT = path.join(__dirname, '_frames');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const FORMS = ['stand', 'mic'];
const FRACS = [0, 0.28, 0.55, 0.78];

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
      return 'ok';
    })()
  `);

  for (const form of FORMS) {
    const cls = form === 'stand' ? 'stage form-stand singing acting' : 'stage form-mic singing acting';
    await win.webContents.executeJavaScript(`
      (() => {
        const st = document.getElementById('stage');
        st.className = ${JSON.stringify(cls)};
        return st.className;
      })()
    `);
    await sleep(420);

    for (const frac of FRACS) {
      const n = await win.webContents.executeJavaScript(`
        (() => {
          const m = document.querySelector('.${form === 'stand' ? 'rig-stand' : 'rig-mic'} .f-mouth');
          const list = m.getAnimations().filter(a => a.animationName === 'mouth-sing');
          list.forEach(a => { a.pause(); a.currentTime = a.effect.getTiming().duration * ${frac}; });
          return list.length;
        })()
      `);
      await sleep(160);
      const img = await win.webContents.capturePage();
      fs.writeFileSync(path.join(OUT, `ph_${form}_${Math.round(frac * 100)}.png`), img.toPNG());
      console.log('PH', form, frac, 'anims=' + n);
    }
  }
  console.log('PH_OK');
  app.quit();
});
