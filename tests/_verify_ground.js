// 验证坐姿落地校正：离屏抓图量「站立 / 过渡中 / 坐姿」三种画面里角色最低像素的屏幕 y
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

const OUT = path.join(__dirname, '_frames');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function bottomOf(win) {
  const img = await win.webContents.capturePage();
  return { png: img.toPNG(), size: img.getSize() };
}

app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const win = new BrowserWindow({
    width: 420, height: 560, show: false, transparent: true, backgroundColor: '#00000000',
    webPreferences: { offscreen: true, preload: path.join(__dirname, '_shot_preload.js'), backgroundThrottling: false },
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await sleep(900);
  const ev = (js) => win.webContents.executeJavaScript(js);
  await ev(`
    document.documentElement.style.setProperty('--pet-h', '520px');
    ['notes','rings','zzz','spot','shadow','micw','bubble'].forEach(id => {
      const el = document.getElementById(id); if (el) el.style.display = 'none';
    });
    const st = document.createElement('style');
    st.textContent = '.step,.bob{animation:none !important;transform:none !important}';
    document.head.appendChild(st);
    'ok'
  `);

  const shoot = async (name) => {
    const { png, size } = await bottomOf(win);
    fs.writeFileSync(path.join(OUT, name + '.png'), png);
    return size;
  };

  // 1) 站立
  await ev(`document.getElementById('stage').className = 'stage form-stand'; 'ok'`);
  await sleep(350);
  console.log('STAND', JSON.stringify(await shoot('g_stand')));

  // 2) 坐姿（直接切类名，不走过渡）
  await ev(`document.getElementById('stage').className = 'stage form-sit'; 'ok'`);
  await sleep(350);
  const info = await ev(`JSON.stringify({
    sitTr: getComputedStyle(document.querySelector('.rig-sit')).transform,
    rigH: document.getElementById('pet').getBoundingClientRect().height,
    petRect: (() => { const r = document.getElementById('pet').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })(),
  })`);
  console.log('SIT', info, JSON.stringify(await shoot('g_sit')));

  // 3) 走真实过渡：站立 → 坐姿，在若干时刻抓图
  await ev(`document.getElementById('stage').className = 'stage form-stand'; window.__petDev.form('stand'); 'ok'`);
  await sleep(300);
  await ev(`window.__petDev.form('sit'); 'ok'`);
  for (const t of [250, 440, 620, 820, 1000, 1400]) {
    await sleep(t === 250 ? 250 : 0);
    if (t !== 250) await sleep(t - [250, 440, 620, 820, 1000, 1400][[250, 440, 620, 820, 1000, 1400].indexOf(t) - 1]);
    const st = await ev(`(() => { const s = window.__petDev.trans(); return JSON.stringify({playing: s.playing, idx: s.idx, src: document.getElementById('trans-img').getAttribute('src').slice(-8), cls: document.getElementById('stage').className.replace('stage','').trim()}); })()`);
    console.log('T+' + t, st, JSON.stringify(await shoot('g_t' + t)));
  }
  app.quit();
});
