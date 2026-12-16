// 诊断站立版左肩（画面左 = 角色右手）在待机摆动各相位下与头的衔接
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const OUT = path.join(__dirname, '_frames');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  try {
    fs.mkdirSync(OUT, { recursive: true });
    const win = new BrowserWindow({
      width: 409, height: 520, show: false, transparent: true, backgroundColor: '#00000000',
      useContentSize: true,
      webPreferences: { offscreen: true, preload: path.join(__dirname, '_shot_preload.js'), backgroundThrottling: false },
    });
    await win.loadFile(path.join(__dirname, '..', 'index.html'));
    await sleep(900);
    const ev = (js) => win.webContents.executeJavaScript(js);
    await ev(`(() => {
      document.documentElement.style.setProperty('--pet-h', '520px');
      ['notes','rings','zzz','spot','shadow','micw','bubble'].forEach(id => {
        const el = document.getElementById(id); if (el) el.style.display = 'none';
      });
      const st = document.createElement('style'); st.id = 'freeze';
      document.head.appendChild(st);
      document.getElementById('stage').className = 'stage form-stand';
      return 'ok';
    })()`);
    await ev(`document.getElementById('freeze').textContent = '.step,.bob,.p-tail{animation:none !important;transform:none !important}'; 'ok'`);
    await sleep(200);
    // 相位：t=0（静止 0%）/ 1.4s（25%）/ 2.8s（50%，摆最大）/ 4.2s（75%）
    for (const [tag, sec] of [['p00', 0], ['p25', 1.4], ['p50', 2.8], ['p75', 4.2]]) {
      await ev(`document.getElementById('freeze').textContent =
        '.step,.bob,.p-tail{animation:none !important;transform:none !important}' +
        '.rig-stand .p-head{animation: head-idle 5.6s ease-in-out infinite !important; animation-delay:-${sec}s !important; animation-play-state:paused !important}' +
        '.rig-stand .g-arm-l{animation: arm-idle 5.6s ease-in-out infinite !important; animation-delay:-${sec}s !important; animation-play-state:paused !important}'; 'ok'`);
      await sleep(150);
      const img = await win.webContents.capturePage();
      fs.writeFileSync(path.join(OUT, 'diag_stand_' + tag + '.png'), img.toPNG());
      const info = await ev(`(() => {
        const cs = (s) => getComputedStyle(document.querySelector(s)).transform;
        return JSON.stringify({ head: cs('.rig-stand .p-head'), armL: cs('.rig-stand .g-arm-l') });
      })()`);
      console.log(tag, info);
    }
    console.log('done');
  } catch (err) { console.error('FAILED', err && err.stack); }
  app.quit();
});
