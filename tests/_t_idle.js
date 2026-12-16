// 自动睡眠状态机离屏验证：主进程按系统键鼠空闲 1 分钟发 auto-sleep / auto-wake
const { app, BrowserWindow, powerMonitor } = require('electron');
const path = require('path');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  try {
    const idle0 = powerMonitor.getSystemIdleTime();
    console.log('P0 powerMonitor.getSystemIdleTime() =', idle0, typeof idle0);

    const win = new BrowserWindow({
      width: 420, height: 560, show: false, transparent: true, backgroundColor: '#00000000',
      webPreferences: { offscreen: true, preload: path.join(__dirname, '_t_idle_preload.js'), backgroundThrottling: false },
    });
    await win.loadFile(path.join(__dirname, '..', 'index.html'));
    await sleep(900);
    const ev = (js) => win.webContents.executeJavaScript(js);
    const send = (cmd) => win.webContents.send('pet:cmd', cmd);
    const info = async () => {
      const o = JSON.parse(await ev('JSON.stringify(window.__petDev.info())'));
      return `state=${o.state} base=${o.baseForm} cur=${o.curForm} auto=${o.autoSleep} trans=${o.trans}`;
    };
    const say = async (tag) => console.log((tag + '                    ').slice(0, 20), await info());

    await say('A0 boot');
    // 遮挡物清掉，方便看截图；同时屏蔽待机自动找事做（不影响本测试）
    await ev(`['notes','rings','zzz','spot','shadow','micw','bubble'].forEach(id=>{const e=document.getElementById(id); if(e)e.style.display='none'}); 'ok'`);

    // 1) 系统空闲到点 → auto-sleep：从站立逐帧躺下
    send('auto-sleep');
    await sleep(120);
    await say('B0 auto-sleep sent');
    await sleep(1400);
    await say('B1 settled');
    const f1 = await win.webContents.capturePage();
    require('fs').writeFileSync(path.join(__dirname, '_frames', '_t_idle_sleep.png'), f1.toPNG());

    // 2) 重复 auto-sleep 不打断：帧不动、状态仍是 sleep
    const srcA = await ev(`document.getElementById('trans-img').getAttribute('src')`).catch(() => null);
    send('auto-sleep');
    await sleep(250);
    await say('C0 repeat auto-sleep');
    const zzz = await ev(`(() => { const e = document.getElementById('zzz'); return e.children.length; })()`);
    console.log('C1 zzz particles   ', zzz);

    // 3) 用户回来动键鼠 → auto-wake：逐帧起身回站立
    send('auto-wake');
    await sleep(120);
    await say('D0 auto-wake sent');
    await sleep(500);
    await say('D1 standing up');
    await sleep(1100);
    await say('D2 settled');

    // 4) 手动睡（菜单「睡觉」）不受 auto-wake 影响
    send('sleep');
    await sleep(1400);
    await say('E0 manual sleep');
    send('auto-wake');
    await sleep(300);
    await say('E1 after auto-wake');
    // 4b) 手动睡时收到 auto-sleep 也不改标记
    send('auto-sleep');
    await sleep(300);
    await say('E2 after auto-sleep');
    send('sleep');                        // 再点一次「睡觉 / 叫醒」→ 醒
    await sleep(1400);
    await say('E3 toggled wake');

    // 5) 形态→睡姿（baseForm=sleep）不被 auto-wake 叫醒
    send('form:sleep');
    await sleep(1400);
    await say('F0 form sleep');
    send('auto-wake');
    await sleep(300);
    await say('F1 after auto-wake');
    send('form:stand');
    await sleep(1500);
    await say('F2 form stand');

    // 6) 唱歌中途到点：auto-sleep 打断动作并睡下
    await ev(`window.__petDev.sing()`);
    await sleep(500);
    await say('G0 singing');
    send('auto-sleep');
    await sleep(1400);
    await say('G1 auto-sleep mid-sing');

    // 7) 起身过渡播到一半用户就回来了：auto-wake 立刻打断，重新走回站立
    send('auto-wake');                    // 先回站立
    await sleep(1500);
    await say('H0 back to idle');
    // 再从坐姿起：坐→睡经站中转（2.2s），在半路 auto-wake
    send('form:sit');
    await sleep(1500);
    send('auto-sleep');
    await sleep(1600);                   // 此时在 站→睡 段中途
    send('auto-wake');
    await sleep(200);
    await say('H1 wake mid-transition');
    await sleep(1600);
    await say('H2 settled');

    console.log('done');
  } catch (err) { console.error('FAILED', err && err.stack); }
  app.quit();
});
