// 出交付图用的四帧：常态化闭眼(无嘴) / 眨眼睁一瞬 / 睡着 / 唱歌张嘴
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

const OUT = path.join(__dirname, '_frames');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const win = new BrowserWindow({
    width: 420, height: 560, show: false, transparent: true, backgroundColor: '#00000000',
    webPreferences: { offscreen: true, preload: path.join(__dirname, '_shot_preload.js'), backgroundThrottling: false },
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await sleep(800);
  await win.webContents.executeJavaScript(`
    document.documentElement.style.setProperty('--pet-h', '520px');
    ['notes','rings','zzz','spot','shadow','micw','bubble'].forEach(id => document.getElementById(id).style.display = 'none');
    'ok'
  `);

  const head = `document.querySelector('.rig-stand .p-head')`;
  const run = async (name, js, wait) => {
    await win.webContents.executeJavaScript('(() => {' + js + '; return "ok";})()');
    await sleep(wait || 300);
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(OUT, 'fin_' + name + '.png'), img.toPNG());
  };

  // 1 常态：站立 + 闭眼，不唱歌（此时不应有嘴）
  await run('idle', `
    const st = document.getElementById('stage'); st.className = 'stage form-stand';
    ${head}.setAttribute('data-eyes', 'closed')
  `);
  // 2 眨眼：睁一瞬（瞳孔）
  await run('blink', `${head}.setAttribute('data-eyes', 'open')`, 260);
  // 3 睡着
  await run('sleep', `
    ${head}.setAttribute('data-eyes', 'closed');
    document.getElementById('stage').className = 'stage form-stand sleeping'
  `, 900);
  // 4 唱歌：最大张口（拿话筒版，嘴从鼻子下面露出来）
  await run('sing', `
    document.getElementById('stage').className = 'stage singing acting';
    ${head}.setAttribute('data-eyes', 'closed')
  `, 600);
  await win.webContents.executeJavaScript(`
    (() => {
      const m = document.querySelector('.rig-mic .f-mouth');
      m.getAnimations().filter(a => a.animationName === 'mouth-sing').forEach(a => {
        a.pause(); a.currentTime = a.effect.getTiming().duration * 0.78;
      });
      return 'ok';
    })()
  `);
  await sleep(200);
  {
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(OUT, 'fin_sing.png'), img.toPNG());
  }
  console.log('FIN_OK');
  app.quit();
});
