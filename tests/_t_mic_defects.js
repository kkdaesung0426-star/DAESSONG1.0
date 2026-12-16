// 冻结拿话筒形态在跳舞/唱歌各相位，抓帧用于排查残线、手臂脱节、头部遗留突起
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

    const phases = {
      rest: `document.getElementById('stage').className='stage';
        document.getElementById('freeze').textContent='.stage *{animation-play-state:paused !important;animation-delay:0s !important}';`,
      // 跳舞各相位（先暂停，再用 animation-delay 负值定格）
      dance8: `document.getElementById('stage').className='stage form-mic dancing';
        document.getElementById('freeze').textContent='.stage.dancing *{animation-play-state:paused !important}'+
        '.stage.dancing .step{animation-delay:calc(var(--bar) * -0.08) !important}'+
        '.stage.dancing .bob{animation-delay:calc(var(--bar) * -0.08) !important}'+
        '.stage.dancing .p-head{animation-delay:calc(var(--beat) * -0.32) !important}'+
        '.stage.dancing .g-arm-l{animation-delay:calc(var(--beat) * -0.16) !important}'+
        '.stage.dancing .p-hand-l{animation-delay:calc(var(--beat) * -0.16) !important}'+
        '.stage.dancing .p-tail{animation-delay:calc(var(--beat) * -0.16) !important}'+
        '.stage.dancing .g-arm-r{animation-delay:calc(var(--beat) * -0.16) !important}'+
        '.stage.dancing .p-foot-r{animation-delay:calc(var(--bar) * -0.08) !important}'+
        '.stage.dancing .p-foot-l{animation-delay:calc(var(--bar) * -0.08) !important}';`,
      dance30: `document.getElementById('stage').className='stage form-mic dancing';
        document.getElementById('freeze').textContent='.stage.dancing *{animation-play-state:paused !important}'+
        '.stage.dancing .step{animation-delay:calc(var(--bar) * -0.30) !important}'+
        '.stage.dancing .bob{animation-delay:calc(var(--bar) * -0.30) !important}'+
        '.stage.dancing .p-head{animation-delay:calc(var(--beat) * -1.2) !important}'+
        '.stage.dancing .g-arm-l{animation-delay:calc(var(--beat) * -0.6) !important}'+
        '.stage.dancing .p-hand-l{animation-delay:calc(var(--beat) * -0.6) !important}'+
        '.stage.dancing .p-tail{animation-delay:calc(var(--beat) * -0.6) !important}'+
        '.stage.dancing .g-arm-r{animation-delay:calc(var(--beat) * -0.6) !important}'+
        '.stage.dancing .p-foot-r{animation-delay:calc(var(--bar) * -0.30) !important}'+
        '.stage.dancing .p-foot-l{animation-delay:calc(var(--bar) * -0.30) !important}';`,
      dance56: `document.getElementById('stage').className='stage form-mic dancing';
        document.getElementById('freeze').textContent='.stage.dancing *{animation-play-state:paused !important}'+
        '.stage.dancing .step{animation-delay:calc(var(--bar) * -0.56) !important}'+
        '.stage.dancing .bob{animation-delay:calc(var(--bar) * -0.56) !important}'+
        '.stage.dancing .p-head{animation-delay:calc(var(--beat) * -2.24) !important}'+
        '.stage.dancing .g-arm-l{animation-delay:calc(var(--beat) * -1.12) !important}'+
        '.stage.dancing .p-hand-l{animation-delay:calc(var(--beat) * -1.12) !important}'+
        '.stage.dancing .p-tail{animation-delay:calc(var(--beat) * -1.12) !important}'+
        '.stage.dancing .g-arm-r{animation-delay:calc(var(--beat) * -1.12) !important}'+
        '.stage.dancing .p-foot-r{animation-delay:calc(var(--bar) * -0.56) !important}'+
        '.stage.dancing .p-foot-l{animation-delay:calc(var(--bar) * -0.56) !important}';`,
      dance74: `document.getElementById('stage').className='stage form-mic dancing';
        document.getElementById('freeze').textContent='.stage.dancing *{animation-play-state:paused !important}'+
        '.stage.dancing .step{animation-delay:calc(var(--bar) * -0.74) !important}'+
        '.stage.dancing .bob{animation-delay:calc(var(--bar) * -0.74) !important}'+
        '.stage.dancing .p-head{animation-delay:calc(var(--beat) * -2.96) !important}'+
        '.stage.dancing .g-arm-l{animation-delay:calc(var(--beat) * -1.48) !important}'+
        '.stage.dancing .p-hand-l{animation-delay:calc(var(--beat) * -1.48) !important}'+
        '.stage.dancing .p-tail{animation-delay:calc(var(--beat) * -1.48) !important}'+
        '.stage.dancing .g-arm-r{animation-delay:calc(var(--beat) * -1.48) !important}'+
        '.stage.dancing .p-foot-r{animation-delay:calc(var(--bar) * -0.74) !important}'+
        '.stage.dancing .p-foot-l{animation-delay:calc(var(--bar) * -0.74) !important}';`,
      sing50: `document.getElementById('stage').className='stage form-mic singing';
        document.getElementById('freeze').textContent='.stage.singing *{animation-play-state:paused !important}'+
        '.stage.singing .step{animation-delay:calc(var(--beat) * -1) !important}'+
        '.stage.singing .bob{animation-delay:calc(var(--beat) * -0.38) !important}'+
        '.stage.singing .p-head{animation-delay:calc(var(--beat) * -0.5) !important}'+
        '.stage.singing .g-arm-r{animation-delay:calc(var(--beat) * -1) !important}'+
        '.stage.singing .g-arm-l{animation-delay:calc(var(--beat) * -1) !important}'+
        '.stage.singing .p-tail{animation-delay:calc(var(--beat) * -1.5) !important}';`,
    };
    for (const [name, js] of Object.entries(phases)) {
      await ev(js + `'ok'`);
      await sleep(160);
      await snap('micfix_' + name);
      console.log('snap', name);
    }
    console.log('done');
  } catch (err) { console.error('FAILED', err && err.message); }
  app.quit();
});
