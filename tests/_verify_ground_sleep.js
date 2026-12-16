// 验证睡姿 / 睡↔站 过渡帧的落地基线：离屏抓图，量角色可见最低像素的屏幕 y
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const OUT = path.join(__dirname, '_frames', 'ground_sleep');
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
    st.textContent = '.step,.bob{animation:none !important;transform:none !important}';
    document.head.appendChild(st);
    return 'ok';
  })()`);

  // 1) 站立
  await ev(`document.getElementById('stage').className = 'stage form-stand'; 'ok'`);
  await sleep(300);
  await shoot('stand');

  // 2) 睡姿循环三帧（冻结循环，逐帧单显）
  await ev(`document.getElementById('stage').className = 'stage form-sleep';
    window.__fix = document.createElement('style');
    document.head.appendChild(window.__fix);
    window.__fix.textContent = '.rig-sleep .sl{animation:none !important;opacity:0 !important}'; 'ok'`);
  for (const k of ['sl-c', 'sl-b', 'sl-a']) {
    await ev(`window.__fix.textContent = '.rig-sleep .sl{animation:none !important;opacity:0 !important} .rig-sleep .${k}{opacity:1 !important}'; 'ok'`);
    await sleep(150);
    await shoot('sleep_' + k);
  }

  // 3) 睡↔站 过渡 19 帧（逐张设 #trans-img 的 src，等解码完再抓）
  await ev(`(() => {
    const st2 = document.createElement('style');
    st2.textContent = '#pet{visibility:hidden}';
    document.head.appendChild(st2);
    document.getElementById('stage').className = 'stage transitioning';
    return 'ok';
  })()`);
  for (let i = 0; i < 19; i++) {
    const src = 'assets/forms/trans_sleep/t' + String(i).padStart(2, '0') + '.png';
    await ev(`(async () => { const im = document.getElementById('trans-img'); im.src = '${src}'; await im.decode(); return 'ok'; })()`);
    await sleep(80);
    await shoot('trans_t' + String(i).padStart(2, '0'));
  }
  console.log('done', fs.readdirSync(OUT).length);
  } catch (err) { console.error('FAILED', err && err.message); }
  app.quit();
});
