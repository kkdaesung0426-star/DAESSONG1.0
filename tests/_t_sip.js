// 「喝奶茶」动作 + 双击随机（唱歌/喝奶茶）离屏验证
// 覆盖：站→坐过渡→喝→站起、喝奶茶中戳一下、到点自动起身、拿话筒↔坐姿、
//       长期坐姿下直接喝、真实双击事件两条分支、喝奶茶中睡着。
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const OUT = path.join(__dirname, '_frames');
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
    const snap = async (name) => {
      const img = await win.webContents.capturePage();
      fs.writeFileSync(path.join(OUT, name + '.png'), img.toPNG());
    };
    const info = () => ev(`JSON.stringify((() => {
      const i = window.__petDev.info();
      const t = window.__petDev.trans();
      const st = document.getElementById('stage');
      const disp = (sel) => getComputedStyle(document.querySelector(sel)).display;
      const short = (s) => s.replace(/^.*trans_/, '').replace(/\\.png$/, '');
      return {
        state: i.state, base: i.baseForm, cur: i.curForm, trans: i.trans,
        n: t.seq.length, idx: t.idx, ms: t.ms[0] || 0,
        seq: t.seq.length ? short(t.seq[0]) + '..' + short(t.seq[t.seq.length - 1]) : '',
        pop: st.classList.contains('sip-pop'),
        rig: ['mic','stand','sit','sleep'].filter((k) => disp('.rig-' + k) !== 'none').join('+'),
        say: document.getElementById('bubble-text').textContent
      };
    })())`);

    const infoObj = async () => JSON.parse(await info());
    console.log('A0 boot              ', await info());

    // ---------- 1) 站立双击→喝奶茶：stand→sit 倒放 18 帧，播完立刻嗦一口 ----------
    await ev(`window.__petDev.sipNow(6000)`);
    console.log('B0 sip from stand    ', await info());
    await sleep(260); console.log('B+260                ', await info()); await snap('sp_down_260');
    await sleep(420); console.log('B+680                ', await info()); await snap('sp_down_680');
    await sleep(250); console.log('B+930                ', await info());
    await sleep(350); console.log('B+1280 (sip?)        ', await info()); await snap('sp_sip_pop');
    await sleep(1000); console.log('B+2280 (loop)        ', await info()); await snap('sp_sip_loop');
    // 喝奶茶中戳一下：只嗦一口，不打断
    await ev(`window.__petDev.tap()`);
    await sleep(120);
    console.log('C0 tap during sip    ', await info());
    // 手动 idle：逐帧站起 sit→stand 正放 18 帧
    await ev(`window.__petDev.idle()`);
    console.log('D0 idle (stand up)   ', await info());
    await sleep(360); console.log('D+360                ', await info()); await snap('sp_up_360');
    await sleep(820); console.log('D+1180 (stand?)      ', await info()); await snap('sp_stand_done');

    // ---------- 2) 到点自动起身（duration=1200） ----------
    await ev(`window.__petDev.sipNow(1200)`);
    await sleep(1250);
    console.log('E0 sip entered       ', await info());
    await sleep(1250);                        // 1200ms 后 enterIdle → 站起过渡
    console.log('E1 auto end (up)     ', await info());
    await sleep(1200);
    console.log('E2 settled           ', await info());

    // ---------- 3) 拿话筒出发：收话筒 9 + 坐下 18 = 27 帧；喝完回拿话筒 27 帧 ----------
    await ev(`window.__petDev.form('mic')`);
    await sleep(1500);
    console.log('F0 base=mic          ', await info());
    await ev(`window.__petDev.sipNow(3000)`);
    console.log('F1 sip from mic      ', await info());
    await sleep(700); console.log('F+700 (mic->stand)   ', await info()); await snap('sp_mic_700');
    await sleep(550); console.log('F+1250 (stand->sit)  ', await info());
    await sleep(650); console.log('F+1900 (sip?)        ', await info()); await snap('sp_mic_sip');
    await ev(`window.__petDev.idle()`);
    console.log('G0 back to mic       ', await info());
    await sleep(1200); console.log('G+1200 (sit->stand)  ', await info()); await snap('sp_mic_up_1200');
    await sleep(750); console.log('G+1950 (stand->mic)  ', await info());
    await sleep(500); console.log('G+2450 (mic?)        ', await info());
    await ev(`window.__petDev.form('stand')`);
    await sleep(1400);
    console.log('H0 base=stand        ', await info());

    // ---------- 4) 长期坐姿（baseForm='sit'）：双击喝奶茶不换形态，喝完仍坐着 ----------
    await ev(`window.__petDev.form('sit')`);
    await sleep(1500);
    console.log('I0 base=sit          ', await info());
    await ev(`window.__petDev.sipNow(900)`);
    console.log('I1 sip while sit     ', await info());
    await sleep(150); console.log('I+150                ', await info());
    await sleep(1000); console.log('I+1150 (backs to sit)', await info());
    // 戳一下：仍是原来「嗦一口 + 台词」，不触发别的动作
    await ev(`window.__petDev.tap()`);
    await sleep(120);
    console.log('I2 tap on sit        ', await info());

    // ---------- 5) 真实双击事件（pointerdown/up ×2）random 分支 ----------
    await ev(`window.__petDev.form('stand')`);
    await sleep(1400);
    const dblclick = (r1, r2) => ev(`(async () => {
      const _r = Math.random;
      const pet = document.getElementById('pet');
      const down = () => pet.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, buttons: 1, pointerId: 1, pointerType: 'mouse', isPrimary: true, screenX: 200, screenY: 200, clientX: 200, clientY: 200 }));
      const up = () => window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, pointerId: 1, pointerType: 'mouse', screenX: 200, screenY: 200 }));
      Math.random = () => ${r1};
      down(); up();
      await new Promise(r => setTimeout(r, 90));
      Math.random = () => ${r2};
      down();
      await new Promise(r => setTimeout(r, 30));
      up();
      Math.random = _r;
      return 'ok';
    })()`);
    await dblclick(0.95, 0.9);               // 第一次单击 = 普通说话；第二次 random 0.9 → 喝奶茶
    console.log('J0 dbl→sip (0.9)     ', await info());
    await sleep(500); console.log('J+500                ', await info()); await snap('sp_dbl_down');
    await sleep(800); console.log('J+1300 (sip?)        ', await info());
    await ev(`window.__petDev.idle()`);
    await sleep(1400);
    console.log('J1 back stand        ', await info());
    await sleep(500);
    await dblclick(0.95, 0.1);               // 第二次 random 0.1 → 唱歌
    console.log('K0 dbl→sing (0.1)    ', await info());
    await sleep(780); console.log('K+780 (sing?)        ', await info());
    await ev(`window.__petDev.idle()`);
    await sleep(1300);
    console.log('K1 back stand        ', await info());

    // ---------- 6) 喝奶茶中睡着：坐→站 18 + 站→睡 19 = 37 帧 ----------
    await ev(`window.__petDev.sipNow(6000)`);
    await sleep(1400);
    console.log('L0 sipping           ', await info());
    await ev(`window.__petDev.sleep()`);
    console.log('L1 sleep interrupt   ', await info());
    await sleep(1300); console.log('L+1300 (stand->sleep)', await info());
    await sleep(1300); console.log('L+2600 (sleep?)      ', await info());
    await ev(`window.__petDev.wake(true)`);
    await sleep(1400); console.log('L2 woken             ', await info());

    // 统计随机分支 100 次：只看 startDoubleAct 选了哪边太侵入，这里直接验证阈值
    console.log('DONE');
  } catch (err) {
    console.error('FAILED', err && (err.stack || err.message));
  }
  app.quit();
});
