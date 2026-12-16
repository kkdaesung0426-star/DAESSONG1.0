// 冻结拿话筒形态 dancing / idle 的尾摆关键相位（尾根层显/隐各一套），检查尾巴无重影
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

    const D = (sel, v) => `.stage.dancing ${sel}{animation-delay:calc(${v}) !important}`;
    const dance = (p) => `document.getElementById('stage').className='stage form-mic dancing';
      document.getElementById('freeze').textContent='.stage *{animation-play-state:paused !important;animation-delay:0s !important}'+
      '.stage.dancing *{animation-delay:0s !important}'+
      ${JSON.stringify([
        D('.step', `var(--bar) * ${-p}`),
        D('.bob', `var(--bar) * ${-p}`),
        D('.p-head', `var(--beat) * ${-(4 * p)}`),
        D('.g-arm-l', `var(--beat) * ${-(2 * p)}`),
        D('.p-hand-l', `var(--beat) * ${-(2 * p)}`),
        D('.p-tail', `var(--beat) * ${-(2 * p)}`),
        D('.g-arm-r', `var(--beat) * ${-(2 * p)}`),
        D('.p-foot-r', `var(--bar) * ${-p}`),
        D('.p-foot-l', `var(--bar) * ${-p}`),
      ].join(''))};`;
    const I = (sel, v) => `.stage.form-mic ${sel}{animation-delay:calc(${v}) !important}`;
    const idle = (p) => `document.getElementById('stage').className='stage form-mic';
      document.getElementById('freeze').textContent='.stage *{animation-play-state:paused !important;animation-delay:0s !important}'+
      ${JSON.stringify([
        I('.p-head', `-${(5.6 * p).toFixed(3)}s`),
        I('.g-arm-l', `-${(5.6 * p).toFixed(3)}s`),
        I('.p-tail', `-${(3.8 * p).toFixed(3)}s`),
      ].join(''))};`;

    const jobs = [];
    // tail-dance 2 拍：p=0→-12°→+4°→-9°→0
    for (let i = 0; i < 16; i++) jobs.push(['d' + String(i).padStart(2, '0'), dance(i / 16)]);
    for (let i = 0; i < 8; i++) jobs.push(['i' + String(i).padStart(2, '0'), idle(i / 8)]);

    await ev(`document.getElementById('freeze').textContent = '.stage *{animation-play-state:paused !important;animation-delay:0s !important}'`);
    for (const hide of [false, true]) {
      const vis = hide ? 'none' : 'block';
      await ev(`document.querySelectorAll('.p-tail-root').forEach(el => el.style.display='${vis}')`);
      for (const [name, js] of jobs) {
        await ev(js + `'ok'`);
        await sleep(85);
        await snap(`mt_${name}${hide ? '_off' : ''}`);
      }
    }
    console.log('captured', jobs.length * 2);
  } catch (err) { console.error('FAILED', err && err.message); }
  app.quit();
});
