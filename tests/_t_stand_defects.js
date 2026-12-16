// 站立形态（form-stand）还原手绘原始层后的相位回归：
// 冻结待机 / 跳舞 / 唱歌 / 预唱各相位，抓帧用于检查透明洞、露缝、残线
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
      ['notes','rings','zzz','spot','shadow','micw','bubble'].forEach(id => {
        const el = document.getElementById(id); if (el) el.style.display = 'none';
      });
      const st = document.createElement('style'); st.id = 'freeze'; document.head.appendChild(st);
      return 'ok';
    })()`);
    await sleep(150);

    const D = (sel, v) => `.stage.dancing ${sel}{animation-delay:calc(${v}) !important}`;
    const S = (sel, v) => `.stage.singing ${sel}{animation-delay:calc(${v}) !important}`;
    const I = (sel, v) => `.stage.form-stand ${sel}{animation-delay:calc(${v}) !important}`;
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
      ].join('+'))};`;
    const sing = (p) => `document.getElementById('stage').className='stage form-stand singing';
      document.getElementById('freeze').textContent='.stage *{animation-play-state:paused !important;animation-delay:0s !important}'+
      '.stage.singing *{animation-delay:0s !important}'+
      ${JSON.stringify([
        S('.step', `var(--beat) * ${-(2 * p)}`),
        S('.bob', `var(--beat) * ${-p}`),
        S('.p-head', `var(--beat) * ${-p}`),
        S('.g-arm-r', `var(--beat) * ${-(2 * p)}`),
        S('.g-arm-l', `var(--beat) * ${-(2 * p)}`),
        S('.p-tail', `var(--beat) * ${-(3 * p)}`),
      ].join('+'))};`;
    const idle = (p) => `document.getElementById('stage').className='stage form-stand';
      document.getElementById('freeze').textContent='.stage *{animation-play-state:paused !important;animation-delay:0s !important}'+
      ${JSON.stringify([
        I('.p-head', `-${(5.6 * p).toFixed(3)}s`),
        I('.g-arm-l', `-${(5.6 * p).toFixed(3)}s`),
        I('.p-tail', `-${(3.8 * p).toFixed(3)}s`),
      ].join('+'))};`;

    const phases = {
      rest: `document.getElementById('stage').className='stage form-stand';
        document.getElementById('freeze').textContent='.stage *{animation-play-state:paused !important;animation-delay:0s !important}';`,
      idle25: idle(0.25),
      idle50: idle(0.5),
      idle75: idle(0.75),
      dance8: dance(0.08),
      dance30: dance(0.30),
      dance56: dance(0.56),
      dance74: dance(0.74),
      sing25: sing(0.25),
      sing50: sing(0.5),
      presing50: `document.getElementById('stage').className='stage form-stand pre-sing';
        document.getElementById('freeze').textContent='.stage *{animation-play-state:paused !important}'+
        '.stage.pre-sing .step{animation-delay:-0.09s !important}'+
        '.stage.pre-sing .bob{animation-delay:-0.09s !important}'+
        '.stage.pre-sing .p-head{animation-delay:-0.09s !important}'+
        '.stage.pre-sing .p-tail{animation-delay:-0.09s !important}'+
        '.stage.pre-sing .g-arm-l{animation-delay:-0.09s !important}'+
        '.stage.pre-sing .g-arm-r{animation-delay:-0.09s !important}';`,
    };
    for (const [name, js] of Object.entries(phases)) {
      await ev(js + `'ok'`);
      await sleep(160);
      await snap('sd_' + name);
      console.log('snap', name);
    }
    console.log('done');
  } catch (err) { console.error('FAILED', err && err.message); }
  app.quit();
});
