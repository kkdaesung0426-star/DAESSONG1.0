// 抓取「站立形态 / 拿话筒形态 / 过渡末帧(t08) / 过渡首帧(t00)」四张 1:1 渲染图，用来比对边缘描边粗细
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const OUT = path.join(__dirname, '_frames');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TAG = process.argv[2] || 'cur';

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
      st.textContent = '.step,.bob,.rig .pt,.rig .grp{animation:none !important;transform:none !important}'
        + '.rig,.trans{filter:none !important} .rig-sleep .sl{opacity:1 !important}';
      return 'ok';
    })()`);
    await sleep(150);
    const cases = [
      ['stand_form', 'stage form-stand', null],
      ['stand_trans', 'stage transitioning form-stand', 'assets/forms/trans_sing/t08.png'],
      ['mic_form', 'stage form-mic', null],
      ['mic_trans', 'stage transitioning form-mic', 'assets/forms/trans_sing/t00.png'],
    ];
    for (const [name, cls, src] of cases) {
      await ev(`(() => {
        document.getElementById('stage').className = ${JSON.stringify(cls)};
        ${src ? `document.getElementById('trans-img').src = ${JSON.stringify(src)};` : ''}
        return 'ok';
      })()`);
      if (src) {
        await ev(`(() => { const im = document.getElementById('trans-img'); return new Promise(r => { if (im.complete) r('ok'); else { im.onload = () => r('ok'); } }); })()`);
      }
      await sleep(150);
      await snap(`ol_${TAG}_${name}`);
      console.log('snap', name);
    }
    console.log('done');
  } catch (err) { console.error('FAILED', err && err.message); }
  app.quit();
});
