// 放大细看：张嘴的四个相位（站立版 / 拿话筒版各一组），用来看嘴形是否自然
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

const OUT = path.join(__dirname, '_frames');
const W = 420, H = 560;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

app.commandLine.appendSwitch('force-device-scale-factor', '2');

app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const win = new BrowserWindow({
    width: W, height: H, show: false, backgroundColor: '#00000000', transparent: true,
    webPreferences: { offscreen: true, preload: path.join(__dirname, '_shot_preload.js'), backgroundThrottling: false },
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await sleep(800);
  await win.webContents.executeJavaScript(`
    document.documentElement.style.setProperty('--pet-h', '520px');
    ['notes','rings','zzz','spot','shadow','micw','bubble'].forEach(id => document.getElementById(id).style.display = 'none');
    'ok'
  `);

  const phases = [0, 0.28, 0.55, 0.78];
  async function run(tag, form) {
    await win.webContents.executeJavaScript(`
      (() => {
        const st = document.getElementById('stage');
        st.className = 'stage ${form === 'stand' ? 'form-stand' : ''} singing acting';
        document.querySelector('.rig-stand .p-head').setAttribute('data-eyes', 'open');
        return st.className;
      })()
    `);
    await sleep(200);
    for (let i = 0; i < phases.length; i++) {
      await win.webContents.executeJavaScript(`
        (() => {
          const m = document.querySelector('.${form === 'stand' ? 'rig-stand' : 'rig-mic'} .f-mouth');
          const list = m.getAnimations();
          list.forEach(a => { a.pause(); a.currentTime = a.effect.getTiming().duration * ${phases[i]}; });
          return list.length;
        })()
      `);
      await sleep(120);
      const img = await win.webContents.capturePage();
      fs.writeFileSync(path.join(OUT, 'mouth_' + tag + '_' + i + '.png'), img.toPNG());
    }
  }
  await run('stand', 'stand');
  await run('mic', 'mic');
  console.log('MOUTH_OK');
  app.quit();
});
