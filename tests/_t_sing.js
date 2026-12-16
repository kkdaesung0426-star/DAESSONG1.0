// 起唱/收话筒 逐帧过渡（trans_sing）离屏验证：逻辑时序 + 衔接帧截图
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const OUT = path.join(__dirname, '_frames');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const remembered = [];

app.whenReady().then(async () => {
  try {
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
      const disp = (sel) => getComputedStyle(document.querySelector(sel)).display;
      return {
        state: i.state, base: i.baseForm, cur: i.curForm, trans: i.trans,
        idx: t.idx, n: t.seq.length,
        seq: t.seq.map(s => s.replace(/^.*trans_/, '').replace(/\\.png$/, '')).join(','),
        ms: t.ms[0] || 0,
        rigMic: disp('.rig-mic'), rigStand: disp('.rig-stand'), rigSit: disp('.rig-sit'), rigSleep: disp('.rig-sleep'),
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
    console.log('A0 boot             ', await info());

    // ---------- 0) 起唱衔接帧：歌唱姿态 0% vs 过渡末帧 t00 ----------
    await ev(`window.__petDev.singNow()`);
    await sleep(760);                                  // 9 帧 × 70ms = 630ms 后应已进 singing
    console.log('A1 after prep->sing ', await info());
    await ev(`document.getAnimations().forEach(a => { a.pause(); a.currentTime = 0; }); 'ok'`);
    await sleep(120);
    await snap('sg_pose_sing0');
    await ev(`document.getAnimations().forEach(a => a.play()); 'ok'`);
    // 同布局下把 #trans 直接摆到 t00 / t08 截一张对比
    await ev(`(() => {
      const st = document.getElementById('stage');
      st.classList.remove('singing', 'acting');
      st.classList.add('transitioning');
      document.getElementById('trans-img').src = 'assets/forms/trans_sing/t00.png';
      return 'ok';
    })()`);
    await sleep(250);
    await snap('sg_pose_frame_t00');
    await ev(`(() => {
      document.getElementById('trans-img').src = 'assets/forms/trans_sing/t08.png';
      return 'ok';
    })()`);
    await sleep(250);
    await snap('sg_pose_frame_t08');
    await ev(`window.__petDev.idle()`);          // 收话筒回到站立（620ms 过渡）
    await sleep(950);
    console.log('A2 settled stand    ', await info());

    // ---------- 1) 站立双击起唱：stand→mic 倒放 t08→t00，播完直接 singing ----------
    await ev(`window.__petDev.singNow()`);
    console.log('B0 dblclick start   ', await info());
    await sleep(210); console.log('B+210               ', await info()); await snap('sg_raise_210');
    await sleep(210); console.log('B+420               ', await info()); await snap('sg_raise_420');
    await sleep(140); console.log('B+560               ', await info()); await snap('sg_raise_560');
    await sleep(200); console.log('B+760 (singing?)    ', await info()); await snap('sg_sing_760');
    // 播放几拍后拍一张真正的唱歌瞬间
    await sleep(900); await snap('sg_singing_later');

    // ---------- 2) 唱完收话筒：mic→stand 正放 t00→t08 ----------
    await ev(`window.__petDev.idle()`);
    console.log('C0 idle/sing end    ', await info());
    await sleep(200); console.log('C+200               ', await info()); await snap('sg_lower_200');
    await sleep(260); console.log('C+460               ', await info()); await snap('sg_lower_460');
    await sleep(400); console.log('C+860 (stand?)      ', await info()); await snap('sg_stand_860');

    // ---------- 3) 坐姿起唱：sit→stand(18) + stand→mic(9) = 27 帧 ----------
    await ev(`window.__petDev.form('sit')`);
    await sleep(1400);
    console.log('D0 sit settled      ', await info());
    await ev(`window.__petDev.singNow()`);
    console.log('D1 sing from sit    ', await info());
    await sleep(600); console.log('D+600 (sit->stand)  ', await info()); await snap('sg_sit_600');
    await sleep(560); console.log('D+1160 (stand->mic) ', await info()); await snap('sg_sit_1160');
    await sleep(500); console.log('D+1660              ', await info()); await snap('sg_sit_1660');
    await sleep(300); console.log('D+1960 (singing?)   ', await info());
    // 唱完回坐姿：mic→stand(9) + stand→sit(18) = 27 帧
    await ev(`window.__petDev.idle()`);
    console.log('E0 back to sit      ', await info());
    await sleep(700); console.log('E+700 (mic->stand)  ', await info()); await snap('sg_back_700');
    await sleep(600); console.log('E+1300 (stand->sit) ', await info()); await snap('sg_back_1300');
    await sleep(700); console.log('E+2000 (sit?)       ', await info()); await snap('sg_back_2000');

    // ---------- 4) 唱歌中睡着：mic→stand(9) + stand→sleep(19) = 28 帧 ----------
    await ev(`window.__petDev.form('stand')`);
    await sleep(1500);
    await ev(`window.__petDev.singNow()`);
    await sleep(800);
    console.log('F0 singing          ', await info());
    await ev(`window.__petDev.sleep()`);
    console.log('F1 sleep interrupt  ', await info());
    await sleep(500); console.log('F+500 (mic->stand)  ', await info()); await snap('sg_sleep_500');
    await sleep(450); console.log('F+950 (stand->sleep)', await info()); await snap('sg_sleep_950');
    await sleep(1100); console.log('F+2050 (sleep?)     ', await info()); await snap('sg_sleep_2050');
    await ev(`window.__petDev.wake(true)`);
    await sleep(1500); console.log('F+ wake             ', await info());

    // ---------- 5) 菜单切形态：stand→mic / mic→sit / sit→stand ----------
    await ev(`window.__petDev.form('mic')`);
    console.log('G0 menu -> mic      ', await info());
    await sleep(350); console.log('G+350               ', await info());
    await sleep(500); console.log('G+850 (mic idle?)   ', await info()); await snap('sg_menu_mic');
    await ev(`window.__petDev.form('sleep')`);
    console.log('G1 mic -> sleep     ', await info());
    await sleep(700); console.log('G+700 (mic->stand)  ', await info());
    await sleep(600); console.log('G+1300 (stand->sleep)', await info());
    await sleep(1200); console.log('G+2500 (sleep?)     ', await info());
    await ev(`window.__petDev.form('mic')`);
    console.log('G2 sleep -> mic     ', await info());
    await sleep(600); console.log('G+600               ', await info());
    await sleep(1300); console.log('G+1900 (mic idle?)  ', await info());
    await ev(`window.__petDev.form('stand')`);
    console.log('G3 mic -> stand     ', await info());
    await sleep(900); console.log('G+900 (stand?)      ', await info());

    // ---------- 6) 唱歌中切跳舞：restoreForm mic→stand 帧 + dancing ----------
    await ev(`window.__petDev.singNow()`);
    await sleep(800);
    await ev(`window.__petDev.dance(4000)`);
    console.log('H0 sing -> dance    ', await info());
    await sleep(300); console.log('H+300               ', await info()); await snap('sg_dance_300');
    await sleep(600); console.log('H+900 (dance?)      ', await info()); await snap('sg_dance_900');
    await ev(`window.__petDev.idle()`);
    await sleep(200);

    // ---------- 7) 举话筒过渡中途被菜单切走 / 再双击 ----------
    await ev(`window.__petDev.form('stand')`);
    await sleep(900);
    await ev(`window.__petDev.singNow()`);
    await sleep(200);
    console.log('I0 raising          ', await info());
    await ev(`window.__petDev.form('sit')`);
    console.log('I1 menu->sit mid    ', await info());
    await sleep(1500); console.log('I+1500 settled      ', await info());

    // 已删除的旧「空手」形态：form('bare') 应被忽略，形态保持不变
    const beforeBare = JSON.parse(await info());
    await ev(`window.__petDev.form('bare')`);
    await sleep(300);
    const afterBare = JSON.parse(await info());
    console.log('J0 bare ignored     base=' + beforeBare.base + '->' + afterBare.base + ' cur=' + afterBare.cur + ' miclessClass=' + /micless/.test(afterBare.cls));
    console.log('remembered=' + JSON.stringify(remembered));
  } catch (err) {
    console.error('FAILED', err && (err.stack || err.message));
  }
  app.quit();
});
