// 验证唱歌过渡帧 / 拿话筒形态的落地基线：离屏抓图，量角色可见最低像素的屏幕 y
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const OUT = path.join(__dirname, '_frames', 'ground_sing');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  try {
    fs.mkdirSync(OUT, { recursive: true });
    const win = new BrowserWindow({
      width: 420, height: 560, show: false, transparent: true, backgroundColor: '#00000000',
      webPreferences: { offscreen: true, preload: path.join(__dirname, '_shot_preload.js'), backgroundThrottling: false },
    });
    await win.loadFile(path.join(__dirname, '..', 'index.html'));
    await sleep(900);
    const ev = (js) => win.webContents.executeJavaScript(js);
    const shoot = async (name) => {
      const img = await win.webContents.capturePage();
      fs.writeFileSync(path.join(OUT, name + '.png'), img.toPNG());
    };
    await ev(`(() => {
      document.documentElement.style.setProperty('--pet-h', '520px');
      ['notes','rings','zzz','spot','shadow','micw','bubble'].forEach(id => {
        const el = document.getElementById(id); if (el) el.style.display = 'none';
      });
      const st = document.createElement('style');
      st.textContent = '.step,.bob,.p-head,.p-tail,.g-arm-l,.g-arm-r,.pt{animation:none !important;transform:none !important;opacity:1 !important}';
      document.head.appendChild(st);
      return 'ok';
    })()`);

    // 1) 站立
    await ev(`document.getElementById('stage').className = 'stage form-stand'; 'ok'`);
    await sleep(300);
    await shoot('stand');

    // 2) 拿话筒（静态、无声波/嘴动画）
    await ev(`document.getElementById('stage').className = 'stage form-mic'; 'ok'`).catch(() => {});
    await ev(`document.getElementById('stage').className = 'stage'; 'ok'`);
    await sleep(250);
    await shoot('mic_idle');

    // 3) 唱歌过渡 9 帧（逐张设 #trans-img 的 src，等解码完再抓）
    await ev(`(() => {
      const st2 = document.createElement('style');
      st2.textContent = '#pet{visibility:hidden}';
      document.head.appendChild(st2);
      document.getElementById('stage').className = 'stage transitioning';
      return 'ok';
    })()`);
    for (let i = 0; i < 9; i++) {
      const src = 'assets/forms/trans_sing/t' + String(i).padStart(2, '0') + '.png';
      await ev(`(async () => { const im = document.getElementById('trans-img'); im.src = '${src}'; await im.decode(); return 'ok'; })()`);
      await sleep(80);
      await shoot('trans_t' + String(i).padStart(2, '0'));
    }
    console.log('done', fs.readdirSync(OUT).length);
  } catch (err) { console.error('FAILED', err && err.message); }
  app.quit();
});
