// 离屏验证新脸部：睁眼 / 闭眼 / 眨眼过渡 / 睡觉 / 唱歌张嘴（站立 & 拿话筒两形态）
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

const OUT = path.join(__dirname, '_frames');
const W = 300, H = 388;

app.commandLine.appendSwitch('force-device-scale-factor', '1');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const win = new BrowserWindow({
    width: W, height: H, show: false,
    backgroundColor: '#00000000',
    transparent: true,
    webPreferences: {
      offscreen: true,
      preload: path.join(__dirname, '_shot_preload.js'),
      backgroundThrottling: false,
    },
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await sleep(800);

  await win.webContents.executeJavaScript(`
    document.documentElement.style.setProperty('--pet-h', '300px');
    document.getElementById('notes').style.display = 'none';
    document.getElementById('rings').style.display = 'none';
    document.getElementById('zzz').style.display = 'none';
    document.getElementById('spot').style.display = 'none';
    document.getElementById('shadow').style.display = 'none';
    document.getElementById('micw').style.display = 'none';
    document.getElementById('bubble').style.display = 'none';
    'ok'
  `);

  const shots = [];
  async function shot(name, prep, waitMs) {
    if (prep) await win.webContents.executeJavaScript('(() => {' + prep + '; return "ok";})()');
    await sleep(waitMs || 260);
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(OUT, 'face_' + name + '.png'), img.toPNG());
    const info = await win.webContents.executeJavaScript(`
      (() => {
        const hd = document.querySelector('.rig-stand .p-head');
        const mo = document.querySelector('.rig-stand .f-mouth');
        const cs = mo ? getComputedStyle(mo) : null;
        return {
          eyes: hd ? hd.getAttribute('data-eyes') : '-',
          mouthT: cs ? cs.transform : '-',
          form: document.getElementById('stage').className,
        };
      })()
    `);
    shots.push({ name, ...info });
  }

  // 1 待机：睁眼
  await shot('01_idle_open', 'window.__petDev.idle(); window.__petDev.eyes("open")', 400);
  // 2 闭眼
  await shot('02_closed', 'window.__petDev.eyes("closed")', 200);
  // 3 睡觉
  await shot('03_sleep', 'window.__petDev.sleep(); window.__petDev.eyes("closed")', 900);
  // 4 唱歌：三个相位
  await shot('04_sing_a', 'window.__petDev.idle(); window.__petDev.sing(20000); window.__petDev.eyes("open")', 700);
  const phases = [0, 0.30, 0.62, 0.80];
  for (let i = 0; i < phases.length; i++) {
    await win.webContents.executeJavaScript(`
      (() => {
        const mo = document.querySelector('.rig-stand .f-mouth');
        const anims = mo.getAnimations();
        anims.forEach(a => { a.pause(); const d = a.effect.getTiming().duration; a.currentTime = d * ${phases[i]}; });
        return anims.length;
      })()
    `);
    await sleep(120);
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(OUT, 'face_05_sing_' + i + '.png'), img.toPNG());
  }
  // 6 拿话筒形态唱歌（嘴在另一套坐标系里）
  await shot('06_mic_sing', `
    document.querySelectorAll('.rig-stand .f-mouth').forEach(m => m.getAnimations().forEach(a => a.play()));
    window.__petDev.idle(); window.__petDev.sing(20000);
  `, 900);
  await win.webContents.executeJavaScript(`
    (() => {
      const m = document.querySelector('.rig-mic .f-mouth');
      m.getAnimations().forEach(a => { a.pause(); a.currentTime = a.effect.getTiming().duration * 0.78; });
      return 'ok';
    })()
  `);
  await sleep(150);
  {
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(OUT, 'face_07_mic_mouth.png'), img.toPNG());
  }

  console.log('FACE_REPORT ' + JSON.stringify(shots, null, 1));
  app.quit();
});
