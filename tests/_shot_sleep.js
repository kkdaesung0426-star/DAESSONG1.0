// 睡姿在真实窗口尺寸(300×388, --pet-h 300)下的观感截图：影子/气泡/Zzz 落点
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const OUT = path.join(__dirname, '_frames');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  try {
    const win = new BrowserWindow({
      width: 300, height: 388, show: false, transparent: true, backgroundColor: '#00000000',
      webPreferences: { offscreen: true, preload: path.join(__dirname, '_shot_preload.js'), backgroundThrottling: false },
    });
    await win.loadFile(path.join(__dirname, '..', 'index.html'));
    await sleep(800);
    const ev = (js) => win.webContents.executeJavaScript(js);
    const snap = async (name) => {
      const img = await win.webContents.capturePage();
      fs.writeFileSync(path.join(OUT, name + '.png'), img.toPNG());
    };
    await ev(`document.documentElement.style.setProperty('--pet-h', '300px'); 'ok'`);
    await sleep(200);
    await ev(`window.__petDev.say('', 10); document.getElementById('bubble').classList.remove('show'); 'ok'`);
    // 站 → 睡
    await ev(`window.__petDev.form('sleep'); 'ok'`);
    await sleep(1550);
    await ev(`window.__petDev.say('Zzz…', 6000); 'ok'`);
    await sleep(250);
    await snap('ui_sleep_a');
    await sleep(500);
    await snap('ui_sleep_b');
    await sleep(800);
    await snap('ui_sleep_c');
    // 醒来后的那句话
    await ev(`window.__petDev.wake(false); 'ok'`);
    await sleep(500);
    await snap('ui_wake_mid');
    console.log('ok');
  } catch (e) {
    console.error('FAILED', e && e.message);
  }
  app.quit();
});
