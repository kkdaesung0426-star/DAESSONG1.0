// 站立版肩部接缝验证：在真实渲染里把待机 / 跳舞的各部件动画按相位冻结，逐相位截帧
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
      document.documentElement.style.setProperty('--beat', '520ms');
      ['notes','rings','zzz','spot','shadow','micw','bubble'].forEach(id => {
        const el = document.getElementById(id); if (el) el.style.display = 'none';
      });
      const st = document.createElement('style'); st.id = 'freeze'; document.head.appendChild(st);
      const old = document.createElement('style'); document.head.appendChild(old);
      old.textContent = '@keyframes arm-old{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(-11deg)}} @keyframes idle-old{0%,100%{transform:rotate(0deg)}50%{transform:rotate(-3.5deg)}} .rig-stand .g-arm-l{transform-origin:41.77% 62.80% !important}';
      return 'ok';
    })()`);
    const STATIC = '.step,.bob,.p-tail,.g-arm-r,.p-foot-l,.p-foot-r{animation:none !important;transform:none !important}';
    // 待机：head-idle / arm-idle 都是 5.6s
    for (const pct of [0, 20, 25, 50, 75, 100]) {
      const t = (5.6 * pct / 100).toFixed(3);
      await ev(`(() => {
        document.getElementById('stage').className = 'stage form-stand';
        document.getElementById('freeze').textContent = ${JSON.stringify(STATIC)} +
          '.rig-stand .p-head{animation: head-idle 5.6s ease-in-out infinite !important; animation-delay:-${t}s !important; animation-play-state:paused !important}' +
          '.rig-stand .g-arm-l{animation: idle-old 5.6s ease-in-out infinite !important; animation-delay:-${t}s !important; animation-play-state:paused !important}';
        return 'ok';
      })()`);
      await sleep(140);
      const img = await win.webContents.capturePage();
      fs.writeFileSync(path.join(OUT, `sho_idle_${pct}.png`), img.toPNG());
    }
    // 跳舞：2 拍 = 2.08s
    for (const pct of [0, 12, 25, 50, 75, 100]) {
      const t = (2.08 * pct / 100).toFixed(3);
      await ev(`(() => {
        document.getElementById('stage').className = 'stage form-stand dancing';
        document.getElementById('freeze').textContent = ${JSON.stringify(STATIC)} +
          '.rig-stand .p-head{animation: head-dance 2.08s ease-in-out infinite !important; animation-delay:-${t}s !important; animation-play-state:paused !important}' +
          '.rig-stand .g-arm-l{animation: arm-old 2.08s ease-in-out infinite !important; animation-delay:-${t}s !important; animation-play-state:paused !important}' +
          '.rig-stand .p-hand-l{animation: hand-wave 2.08s ease-in-out infinite !important; animation-delay:-${t}s !important; animation-play-state:paused !important}';
        return 'ok';
      })()`);
      await sleep(140);
      const img = await win.webContents.capturePage();
      fs.writeFileSync(path.join(OUT, `sho_dance_${pct}.png`), img.toPNG());
    }
    console.log('captured');
  } catch (err) { console.error('FAILED', err && err.stack); }
  app.quit();
});
