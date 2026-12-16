// 站立形态「滑动」（待机摆臂 / 跳舞挥手）精细相位抓帧：
// 每个相位抓两张：肩根层正常显示 / 隐藏，用于定位肩根层露出的像素（黑点）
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
    const dance = (p) => `document.getElementById('stage').className='stage form-stand dancing';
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
    const I = (sel, v) => `.stage.form-stand ${sel}{animation-delay:calc(${v}) !important}`;
    const idle = (p) => `document.getElementById('stage').className='stage form-stand';
      document.getElementById('freeze').textContent='.stage *{animation-play-state:paused !important;animation-delay:0s !important}'+
      ${JSON.stringify([
        I('.p-head', `-${(5.6 * p).toFixed(3)}s`),
        I('.g-arm-l', `-${(5.6 * p).toFixed(3)}s`),
        I('.p-tail', `-${(3.8 * p).toFixed(3)}s`),
      ].join(''))};`;

    const S = (sel, v) => `.stage.singing ${sel}{animation-delay:calc(${v}) !important}`;
    const sing = (p) => `document.getElementById('stage').className='stage form-stand singing';
      document.getElementById('freeze').textContent='.stage *{animation-play-state:paused !important;animation-delay:0s !important}'+
      '.stage.singing *{animation-delay:0s !important}'+
      ${JSON.stringify([
        S('.p-head', `var(--beat) * ${-p}`),
        S('.g-arm-l', `var(--beat) * ${-(2 * p)}`),
        S('.g-arm-r', `var(--beat) * ${-(2 * p)}`),
        S('.p-tail', `var(--beat) * ${-(3 * p)}`),
      ].join(''))};`;
    const presing = (p) => `document.getElementById('stage').className='stage form-stand pre-sing';
      document.getElementById('freeze').textContent='.stage *{animation-play-state:paused !important}'+
      ${JSON.stringify(['.step', '.bob', '.p-head', '.p-tail', '.g-arm-l', '.g-arm-r'].map(
        (sel) => `.stage.pre-sing ${sel}{animation-delay:-${(0.18 * p).toFixed(4)}s !important}`
      ).join(''))};`;

    const jobs = [];
    for (let i = 0; i < 32; i++) jobs.push(['dance' + String(i).padStart(2, '0'), dance(i / 32)]);
    for (let i = 0; i < 16; i++) jobs.push(['idle' + String(i).padStart(2, '0'), idle(i / 16)]);
    for (let i = 0; i < 16; i++) jobs.push(['sing' + String(i).padStart(2, '0'), sing(i / 16)]);
    for (let i = 0; i < 8; i++) jobs.push(['pre' + String(i).padStart(2, '0'), presing(i / 8)]);

    await ev(`document.getElementById('freeze').textContent = '.stage *{animation-play-state:paused !important;animation-delay:0s !important}'`);
    for (const hide of [false, true]) {
      const vis = hide ? 'none' : 'block';
      await ev(`document.querySelectorAll('.p-shoulder-cap').forEach(el => el.style.display='${vis}')`);
      for (const [name, js] of jobs) {
        await ev(js + `'ok'`);
        await sleep(90);
        await snap(`sl_${name}${hide ? '_off' : ''}`);
      }
    }
    console.log('captured', jobs.length * 2);
  } catch (err) { console.error('FAILED', err && err.message); }
  app.quit();
});
