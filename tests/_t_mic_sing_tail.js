// 冻结拿话筒形态 singing 的精细相位帧（尾根层显/隐各一套），用于排查尾巴重叠/露边
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const OUT = path.join(__dirname, '_frames');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  try {
    const win = new BrowserWindow({
      width: 409, height: 520, show: false, transparent: true, backgroundColor: '#00000000',
      useContentSize: true,
      webPreferences: { offscreen: true, preload: path.join(__dirname, '_shot_preload.js'), backgroundThrottling: false },
    });
    await win.loadFile(path.join(__dirname, '..', 'index.html'));
    await sleep(800);
    const ev = (js) => win.webContents.executeJavaScript(js);
    const snap = async (name) => {
      const img = await win.webContents.capturePage();
      fs.writeFileSync(path.join(OUT, name + '.png'), img.toPNG());
    };
    await ev(`(() => {
      document.documentElement.style.setProperty('--pet-h', '520px');
      document.documentElement.style.setProperty('--beat', '520ms');
      ['notes','rings','zzz','spot','shadow','micw','bubble'].forEach(id => {
        const el = document.getElementById(id); if (el) el.style.display = 'none';
      });
      const st = document.createElement('style'); st.id = 'freeze'; document.head.appendChild(st);
      return 'ok';
    })()`);
    await sleep(150);

    const S = (sel, v) => `.stage.singing ${sel}{animation-delay:calc(${v}) !important}`;
    // t = 以拍为单位的相位（0..6 覆盖 step(2拍)/bob(1拍)/tail(3拍)/arm(2拍)/head(1拍) 的公周期）
    const sing = (t) => `document.getElementById('stage').className='stage form-mic singing';
      document.getElementById('freeze').textContent='.stage *{animation-play-state:paused !important;animation-delay:0s !important}'+
      '.stage.singing *{animation-delay:0s !important}'+
      ${JSON.stringify([
        S('.step', `var(--beat) * ${-t}`),
        S('.bob', `var(--beat) * ${-(t % 1)}`),
        S('.f-mouth', `var(--beat) * ${-(t % 1)}`),
        S('.p-head', `var(--beat) * ${-(t % 1)}`),
        S('.g-arm-l', `var(--beat) * ${-(t % 2)}`),
        S('.g-arm-r', `var(--beat) * ${-(t % 2)}`),
        S('.p-tail', `var(--beat) * ${-(t % 3)}`),
      ].join(''))};`;

    const jobs = [];
    for (let i = 0; i < 24; i++) jobs.push(['t' + String(i).padStart(2, '0'), sing(i * 6 / 24)]);

    await ev(`document.getElementById('freeze').textContent = '.stage *{animation-play-state:paused !important;animation-delay:0s !important}'`);
    for (const hide of [false, true]) {
      const vis = hide ? 'none' : 'block';
      await ev(`document.querySelectorAll('.p-tail-root').forEach(el => el.style.display='${vis}')`);
      for (const [name, js] of jobs) {
        await ev(js + `'ok'`);
        await sleep(90);
        await snap(`ms_${name}${hide ? '_off' : ''}`);
      }
    }
    console.log('captured', jobs.length * 2);
  } catch (err) { console.error('FAILED', err && err.message); }
  app.quit();
});
