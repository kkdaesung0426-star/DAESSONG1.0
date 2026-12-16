// 验证拿话筒形态层级：空着的手（画面左，g-arm-l）压在斜带下面，拿话筒的手（g-arm-r）回到斜带上面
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
      const st = document.createElement('style');
      st.id = 'freeze';
      document.head.appendChild(st);
      const ov = document.createElement('style');
      ov.id = 'ov';
      document.head.appendChild(ov);
      return 'ok';
    })()`);
    await sleep(150);

    const zinfo = async () => ev(`(() => {
      const cs = (sel) => getComputedStyle(document.querySelector(sel)).zIndex;
      return JSON.stringify({ sash: cs('.rig-mic .p-sash'), armL: cs('.rig-mic .g-arm-l'), armR: cs('.rig-mic .g-arm-r'), head: cs('.rig-mic .p-head'), body: cs('.rig-mic .p-body') });
    })()`);

    // 唱歌：空手摆到 arm-idle 最大处；再测跳舞 arm-wave 最大处（摆幅更大）
    const cases = [
      ['sing', 'stage singing', '.step,.bob,.p-head,.p-tail,.g-arm-r{animation:none !important;transform:none !important}' +
        '.rig-mic .g-arm-l{animation: arm-idle 0.6s ease-in-out infinite !important; animation-delay:-0.3s !important; animation-play-state:paused !important}'],
      ['dance', 'stage dancing', '.step,.bob,.p-head,.p-tail,.g-arm-r{animation:none !important;transform:none !important}' +
        '.rig-mic .g-arm-l{animation: arm-wave 0.6s ease-in-out infinite !important; animation-delay:-0.3s !important; animation-play-state:paused !important}' +
        '.rig-mic .p-hand-l{animation: hand-wave 0.6s ease-in-out infinite !important; animation-delay:-0.3s !important; animation-play-state:paused !important}'],
    ];
    for (const [tag, cls, css] of cases) {
      await ev(`document.getElementById('stage').className = '${cls}'; 'ok'`);
      await ev(`document.getElementById('freeze').textContent = ${JSON.stringify(css)}; 'ok'`);
      await ev(`document.getElementById('ov').textContent = ''; 'ok'`);
      await sleep(120);
      console.log('Z[' + tag + ']', await zinfo());
      await snap('handfix_new_' + tag);
      // 旧层级：空手 z=6（高于斜带）
      await ev(`document.getElementById('ov').textContent = '.rig-mic .g-arm-l{z-index:6 !important}'; 'ok'`);
      await sleep(120);
      await snap('handfix_old_' + tag);
    }
    console.log('done');
  } catch (err) { console.error('FAILED', err && err.message); }
  app.quit();
});
