// 验证：① 平时不出现嘴 ② 唱歌时嘴的上沿被鼻子压住 ③ 话筒版鼻贴片无接缝
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

const OUT = path.join(__dirname, '_frames');
const W = 420, H = 560;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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

  async function setStage(form, singing) {
    const cls = 'stage' + (form === 'stand' ? ' form-stand' : '') + (singing ? ' singing acting' : '');
    await win.webContents.executeJavaScript(`
      (() => {
        const st = document.getElementById('stage');
        st.className = ${JSON.stringify(cls)};
        document.querySelector('.rig-stand .p-head').setAttribute('data-eyes', 'open');
        document.querySelectorAll('.f-mouth').forEach(m => m.getAnimations().forEach(a => a.cancel()));
        return st.className;
      })()
    `);
    await sleep(260);
  }
  async function freeze(rig, frac) {
    await win.webContents.executeJavaScript(`
      (() => {
        const m = document.querySelector('.${rig} .f-mouth');
        const list = m.getAnimations().filter(a => a.animationName === 'mouth-sing');
        list.forEach(a => { a.pause(); a.currentTime = a.effect.getTiming().duration * ${frac}; });
        return list.length;
      })()
    `);
    await sleep(140);
  }
  async function shoot(name) {
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(OUT, 'v2_' + name + '.png'), img.toPNG());
  }

  // 站立：不唱（嘴应完全不出现）
  await setStage('stand', false); await shoot('stand_idle');
  // 站立：唱（相位 0 与最大张口）
  await setStage('stand', true); await freeze('rig-stand', 0); await shoot('stand_sing0');
  await freeze('rig-stand', 0.78); await shoot('stand_sing3');
  // 话筒版：不唱
  await setStage('mic', false); await shoot('mic_idle');
  // 话筒版：唱
  await setStage('mic', true); await freeze('rig-mic', 0); await shoot('mic_sing0');
  await freeze('rig-mic', 0.78); await shoot('mic_sing3');
  console.log('V2_OK');
  app.quit();
});
