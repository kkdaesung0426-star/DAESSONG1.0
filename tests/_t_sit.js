const { app, BrowserWindow } = require('electron');
const path = require('path');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 420, height: 560, show: false, transparent: true,
    webPreferences: { offscreen: true, preload: path.join(__dirname, '_shot_preload.js'), backgroundThrottling: false } });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await sleep(900);
  const ev = (js) => win.webContents.executeJavaScript(js);
  const snap = () => ev(`(function(){
    const st = document.getElementById('stage');
    const vis = {};
    ['rig-mic','rig-stand','rig-sit'].forEach(c => {
      const el = document.querySelector('.' + c);
      vis[c] = getComputedStyle(el).display;
    });
    return JSON.stringify({cls: st.className.replace('stage','').trim(), vis,
      bubble: document.getElementById('bubble').classList.contains('show'),
      text: document.getElementById('bubble-text').textContent});
  })()`);

  await ev(`window.__petDev.form('sit')`);
  await sleep(300); console.log('boot+sit  ', await snap());

  await ev(`window.__petDev.sing(400)`);
  await sleep(150); console.log('singing   ', await snap());
  await sleep(500); console.log('after sing', await snap());

  await ev(`window.__petDev.dance(400)`);
  await sleep(150); console.log('dancing   ', await snap());
  await sleep(500); console.log('after dance', await snap());

  await ev(`window.__petDev.sleep()`);
  await sleep(300); console.log('sleeping  ', await snap());
  await ev(`window.__petDev.idle()`);
  await sleep(300); console.log('after sleep', await snap());

  await ev(`window.__petDev.tap()`);
  await sleep(120); console.log('tap       ', await snap());
  app.quit();
});
