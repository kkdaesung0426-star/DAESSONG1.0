// 睡姿形态 + 睡↔站 / 坐↔睡 逐帧过渡：离屏验证
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const OUT = path.join(__dirname, '_frames');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const remembered = [];

app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  ipcMain.on('test:remember', (_e, f) => remembered.push(f));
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
  const info = () => ev(`JSON.stringify((() => {
    const i = window.__petDev.info();
    const t = window.__petDev.trans();
    const tr = document.getElementById('trans');
    const op = (sel) => getComputedStyle(document.querySelector(sel)).opacity;
    return {
      state: i.state, base: i.baseForm, cur: i.curForm, trans: i.trans,
      idx: t.idx, n: t.seq.length, src: (t.seq[t.idx] || '').slice(-18),
      transDisp: getComputedStyle(tr).display,
      rigSleep: getComputedStyle(document.querySelector('.rig-sleep')).display,
      rigStand: getComputedStyle(document.querySelector('.rig-stand')).display,
      rigSit: getComputedStyle(document.querySelector('.rig-sit')).display,
      op: [op('.sl-a'), op('.sl-b'), op('.sl-c')].join('/'),
      cls: i.cls.replace('stage', '').trim()
    };
  })())`);

  await ev(`
    document.documentElement.style.setProperty('--pet-h', '520px');
    ['notes','rings','zzz','spot','shadow','micw','bubble'].forEach(id => {
      const el = document.getElementById(id); if (el) el.style.display = 'none';
    });
    'ok'
  `);
  await sleep(300);
  console.log('A0 boot stand       ', await info());

  // ---------- 1) 站立 → 睡姿（倒放 trans_sleep：t18→t00） ----------
  await ev(`window.__petDev.form('sleep')`);
  console.log('B0 start->sleep     ', await info());
  const marks = [300, 560, 820, 1000, 1300];
  let prev = 0;
  for (const t of marks) {
    await sleep(t - prev); prev = t;
    console.log('B+' + t + '              ', await info());
    if (t === 300 || t === 560 || t === 820) await snap('sl_stand_to_sleep_' + t);
  }
  await snap('sl_sleep_end');

  // ---------- 2) 睡眠循环帧：C → B → A → B ----------
  const seq = [];
  for (let k = 0; k < 20; k++) {
    const o = await ev(`JSON.stringify([...document.querySelectorAll('.rig-sleep .sl')].map(e => +getComputedStyle(e).opacity))`);
    const arr = JSON.parse(o);
    const vis = arr.indexOf(Math.max(...arr));
    seq.push('CBA'[vis] + (Math.max(...arr) > 0.5 ? '' : '?') + (arr.filter(v => v > 0.5).length === 1 ? '' : '!'));
    if (k === 0) await snap('sl_loop_0');
    if (k === 3) await snap('sl_loop_3');
    if (k === 6) await snap('sl_loop_6');
    await sleep(100);
  }
  console.log('C0 loop sequence    ', seq.join(' '));

  // ---------- 3) 醒来：睡 → 站立（正放 t00→t18），baseForm='sleep' 应改回 stand 并通知主进程 ----------
  await ev(`window.__petDev.wake(false)`);
  console.log('D0 wake start       ', await info());
  await sleep(340); console.log('D+340               ', await info()); await snap('sl_sleep_to_stand_340');
  await sleep(340); console.log('D+680               ', await info()); await snap('sl_sleep_to_stand_680');
  await sleep(360); console.log('D+1040              ', await info());
  await sleep(400); console.log('D+1440 end          ', await info(), 'remembered=' + JSON.stringify(remembered));

  // ---------- 4) 坐 → 站 → 睡 链式（经站台中转） ----------
  await ev(`window.__petDev.form('sit')`);
  await sleep(1400);
  console.log('E0 sit settled      ', await info());
  await ev(`window.__petDev.sleep()`);
  console.log('E1 sleep start      ', await info());
  await sleep(560); console.log('E+560 sit->stand    ', await info()); await snap('sl_chain_sit_stand');
  await sleep(640); console.log('E+1200 stand->sleep ', await info());
  await sleep(340); console.log('E+1540              ', await info()); await snap('sl_chain_lying');
  await sleep(1000); console.log('E+2540 end          ', await info()); await snap('sl_chain_sleep_end');

  // ---------- 5) 自动睡醒 → 回坐姿：睡 → 站 → 坐 链式 ----------
  await ev(`window.__petDev.wake(false)`);
  console.log('F0 wake start       ', await info());
  await sleep(700); console.log('F+700 sleep->stand  ', await info());
  await sleep(500); console.log('F+1200 stand->sit   ', await info()); await snap('sl_chain_to_sit');
  await sleep(1400); console.log('F+2600 end          ', await info());

  // ---------- 6) 选中睡姿后在睡：再点睡姿 / 点回站立 ----------
  await ev(`window.__petDev.form('sleep')`);
  await sleep(1400);
  console.log('G0 sleep by menu    ', await info());
  await ev(`window.__petDev.form('sleep')`);
  await sleep(200);
  console.log('G1 again sleep      ', await info());
  // 在睡时从菜单点「站立」→ 醒来
  await ev(`window.__petDev.form('stand')`);
  console.log('G2 menu stand wake  ', await info());
  await sleep(1400);
  console.log('G3 settled          ', await info(), 'remembered=' + JSON.stringify(remembered));

  // ---------- 7) 中途打断：站→睡 播到一半切 mic ----------
  await ev(`window.__petDev.form('sleep')`);
  await sleep(320);
  console.log('H0 mid sleep        ', await info());
  await ev(`window.__petDev.form('mic')`);
  await sleep(150);
  console.log('H1 interrupt->mic   ', await info());
  await ev(`window.__petDev.form('stand')`);
  await sleep(400);
  console.log('H2 back stand       ', await info());

  // ---------- 8) 点一下（onTap）睡着时只唤醒、不触发随机动作 ----------
  await ev(`window.__petDev.form('sleep')`);
  await sleep(1400);
  await ev(`window.__petDev.tap()`);
  console.log('I0 tap while sleep  ', await info());
  await sleep(1400);
  console.log('I1 after tap        ', await info());

  app.quit();
});
