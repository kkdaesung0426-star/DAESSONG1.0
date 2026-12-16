// 站立↔坐姿 逐帧过渡：离屏验证
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const OUT = path.join(__dirname, '_frames');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const win = new BrowserWindow({
    width: 420, height: 560, show: false, transparent: true, backgroundColor: '#00000000',
    webPreferences: { offscreen: true, preload: path.join(__dirname, '_shot_preload.js'), backgroundThrottling: false },
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await sleep(900);
  const ev = (js) => win.webContents.executeJavaScript(js);
  const snap = async (name) => {
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(OUT, name + '.png'), img.toPNG());
  };
  const state = () => ev(`(() => {
    const t = window.__petDev.trans();
    const tr = document.getElementById('trans');
    return JSON.stringify({ playing: t.playing, idx: t.idx, cls: t.cls.replace('stage','').trim(),
      src: document.getElementById('trans-img').getAttribute('src').slice(-8),
      transDisp: getComputedStyle(tr).display,
      swayVis: getComputedStyle(document.getElementById('sway')).visibility,
      rigSit: getComputedStyle(document.querySelector('.rig-sit')).display,
      rigStand: getComputedStyle(document.querySelector('.rig-stand')).display });
  })()`);

  await ev(`
    document.documentElement.style.setProperty('--pet-h', '520px');
    ['notes','rings','zzz','spot','shadow','micw','bubble'].forEach(id => {
      const el = document.getElementById(id); if (el) el.style.display = 'none';
    });
    window.__petDev.form('stand');
    'ok'
  `);
  await sleep(400);

  console.log('T0 stand          ', await state());

  // 站 → 坐（倒放）
  await ev(`window.__petDev.form('sit')`);
  console.log('T1 start->sit     ', await state());
  await sleep(280);
  console.log('T2 mid(+280)      ', await state());
  await snap('trans_a_sit_mid1');
  await sleep(300);
  console.log('T3 mid(+580)      ', await state());
  await snap('trans_b_sit_mid2');
  await sleep(320);
  console.log('T4 mid(+900)      ', await state());
  await snap('trans_c_sit_mid3');
  await sleep(400);
  console.log('T5 after(+1300)   ', await state());
  await snap('trans_d_sit_end');

  // 坐 → 站（正放）
  await ev(`window.__petDev.form('stand')`);
  console.log('T6 start->stand   ', await state());
  await sleep(300);
  console.log('T7 mid(+300)      ', await state());
  await snap('trans_e_stand_mid1');
  await sleep(320);
  console.log('T8 mid(+620)      ', await state());
  await snap('trans_f_stand_mid2');
  await sleep(700);
  console.log('T9 after(+1320)   ', await state());
  await snap('trans_g_stand_end');

  // 中途打断：切到 mic 应立刻取消过渡
  await ev(`window.__petDev.form('sit')`);
  await sleep(200);
  await ev(`window.__petDev.sing(3000)`);
  await sleep(120);
  console.log('TC interrupt      ', await state());
  app.quit();
});
