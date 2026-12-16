// 全状态切换过渡回归：唱歌/跳舞/喝奶茶/睡眠/过渡中途 从托盘换形态、睡醒后做动作
const { app, BrowserWindow } = require('electron');
const path = require('path');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 420, height: 560, show: false, transparent: true, backgroundColor: '#00000000',
    webPreferences: { offscreen: true, preload: path.join(__dirname, '_shot_preload.js'), backgroundThrottling: false },
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await sleep(900);
  const ev = (js) => win.webContents.executeJavaScript(js);
  const info = async () => JSON.parse(await ev(`JSON.stringify((() => {
    const i = window.__petDev.info();
    const t = window.__petDev.trans();
    const short = (s) => s.replace(/^.*trans_/, '').replace(/\\.png$/, '');
    return {
      state: i.state, base: i.baseForm, cur: i.curForm, trans: i.trans,
      n: t.seq.length, idx: t.idx,
      first: t.seq.length ? short(t.seq[0]) : '',
      last: t.seq.length ? short(t.seq[t.seq.length - 1]) : '',
      pre: /pre-sing/.test(i.cls),
      act: /(singing|dancing|acting)/.test(i.cls),
      cls: i.cls.replace('stage', '').trim()
    };
  })())`));
  const waitSettled = async (ms = 4000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      const i = await info();
      if (!i.trans) { await sleep(120); return info(); }
      await sleep(80);
    }
    return info();
  };
  const waitState = async (st, ms = 5000) => {
    const t0 = Date.now();
    let i;
    while (Date.now() - t0 < ms) {
      i = await info();
      if (i.state === st && !i.trans) { await sleep(100); return info(); }
      await sleep(80);
    }
    return info();
  };
  const show = (tag, o) => console.log(tag.padEnd(26), JSON.stringify(o));
  const check = (tag, cond, o) => console.log((cond ? 'PASS ' : 'FAIL ') + tag.padEnd(34), JSON.stringify(o));

  let o;

  // 基准站立
  await ev(`window.__petDev.form('stand')`);
  await waitSettled();
  await sleep(200);

  // 1) 站立起唱（过渡）→ 唱歌中托盘选坐姿：mic→stand→sit 27 帧
  await ev(`window.__petDev.singNow()`);
  o = await waitState('sing');
  show('1a singing from stand', o);
  await ev(`window.__petDev.form('sit')`);
  o = await info(); show('1b sing -> sit start', o);
  check('1b seq mic>stand>sit 27', o.trans && o.n === 27 && o.first === 'sing/t00' && o.last === 'sit/t00' && o.state === 'idle' && o.base === 'sit' && o.cur === 'sit' && !/singing/.test(o.cls), o);
  await sleep(700);
  o = await info(); show('1c mid transition', o);
  check('1c still transitioning', o.trans === true, o);
  o = await waitSettled(4000);
  show('1d settled sit', o);
  check('1d settled sit idle', !o.trans && o.state === 'idle' && o.base === 'sit' && o.cur === 'sit', o);

  // 2) 唱歌中选站立：mic→stand 9 帧
  await ev(`window.__petDev.form('stand')`); await waitSettled();
  await ev(`window.__petDev.singNow()`); await waitState('sing');
  await ev(`window.__petDev.form('stand')`);
  o = await info(); show('2a sing -> stand', o);
  check('2a seq mic>stand 9', o.trans && o.n === 9 && o.first === 'sing/t00' && o.last === 'sing/t08' && o.state === 'idle' && !/singing/.test(o.cls), o);
  o = await waitSettled();
  check('2b settled stand', !o.trans && o.state === 'idle' && o.base === 'stand' && o.cur === 'stand', o);

  // 3) 唱歌中（站立起唱，画面已是拿话筒）选「拿话筒」：把 mic 记为长期形态，唱歌不被打断
  await ev(`window.__petDev.singNow()`); await waitState('sing');
  await ev(`window.__petDev.form('mic')`);
  o = await info(); show('3a sing -> mic', o);
  check('3a keep singing, base=mic', o.state === 'sing' && o.base === 'mic' && o.cur === 'mic' && o.act && !o.trans, o);
  await ev(`window.__petDev.form('sit')`); await waitSettled();
  // 拿话筒待机起唱：pre-sing 过渡，180ms 后进 singing
  await ev(`window.__petDev.form('mic')`); await waitSettled();
  await ev(`window.__petDev.singNow()`);
  await sleep(60);
  o = await info(); show('3b mic sing pre-sing', o);
  check('3b pre-sing active', o.pre === true && o.state === 'idle', o);
  o = await waitState('sing', 2000);
  check('3c enters singing', o.state === 'sing' && o.cur === 'mic' && o.base === 'mic', o);

  // 4) 拿话筒唱歌中托盘选坐姿：mic→stand→sit 27 帧
  await ev(`window.__petDev.form('sit')`);
  o = await info(); show('4a mic sing -> sit', o);
  check('4a seq 27', o.trans && o.n === 27 && o.first === 'sing/t00' && o.last === 'sit/t00' && o.state === 'idle', o);
  o = await waitSettled();
  check('4b settled sit', !o.trans && o.base === 'sit' && o.cur === 'sit', o);

  // 5) 睡眠中选形态：睡→站→坐 37 帧
  await ev(`window.__petDev.form('mic')`); await waitSettled();
  await ev(`window.__petDev.form('sleep')`);
  o = await info(); show('5a mic -> sleep', o);
  check('5a seq mic>stand>sleep 28', o.trans && o.n === 28 && o.first === 'sing/t00' && o.last === 'sleep/t00', o);
  o = await waitState('sleep', 4000);
  await ev(`window.__petDev.form('sit')`);
  o = await info(); show('5b sleep -> sit', o);
  check('5b seq sleep>stand>sit 37', o.trans && o.n === 37 && o.first === 'sleep/t00' && o.last === 'sit/t00' && o.state === 'idle' && o.base === 'sit' && o.cur === 'sit', o);
  o = await waitSettled(5000);
  check('5c settled sit', !o.trans && o.base === 'sit' && o.cur === 'sit', o);

  // 6) 喝奶茶中托盘选拿话筒：sit→stand→mic 27 帧
  await ev(`window.__petDev.form('stand')`); await waitSettled();
  await ev(`window.__petDev.sipNow(3500)`);
  o = await waitState('sip', 4000);
  show('6a sipping', o);
  await ev(`window.__petDev.form('mic')`);
  o = await info(); show('6b sip -> mic', o);
  check('6b seq sit>stand>mic 27', o.trans && o.n === 27 && o.first === 'sit/t00' && o.last === 'sing/t00' && o.state === 'idle' && o.base === 'mic' && o.cur === 'mic' && !/acting/.test(o.cls), o);
  o = await waitSettled();
  check('6c settled mic', !o.trans && o.base === 'mic' && o.cur === 'mic' && o.state === 'idle', o);

  // 7) 长期坐姿跳舞：sit→stand 18 帧；跳舞中选坐姿：stand→sit 18 帧
  await ev(`window.__petDev.form('sit')`); await waitSettled();
  await ev(`window.__petDev.dance(6000)`);
  o = await info(); show('7a sit -> dance', o);
  check('7a seq sit>stand 18', o.trans && o.n === 18 && o.first === 'sit/t00' && o.last === 'sit/t17' && o.state === 'dance' && o.cur === 'stand', o);
  await sleep(1200);
  o = await info(); show('7b dancing on stand', o);
  check('7b dancing', o.state === 'dance' && !o.trans && o.cur === 'stand', o);
  await ev(`window.__petDev.form('sit')`);
  o = await info(); show('7c dance -> sit', o);
  check('7c seq stand>sit 18', o.trans && o.n === 18 && o.first === 'sit/t17' && o.last === 'sit/t00' && o.state === 'idle' && o.base === 'sit' && o.cur === 'sit' && !/dancing/.test(o.cls), o);
  o = await waitSettled();
  check('7d settled sit idle', !o.trans && o.state === 'idle' && o.cur === 'sit', o);

  // 8) 唱歌中（从坐姿起唱）→ 选坐姿：mic→stand→sit 27 帧
  await ev(`window.__petDev.singNow()`);
  o = await waitState('sing', 5000);
  show('8a sing from sit', o);
  await ev(`window.__petDev.form('sit')`);
  o = await info(); show('8b sing(sit) -> sit', o);
  check('8b seq 27', o.trans && o.n === 27 && o.first === 'sing/t00' && o.last === 'sit/t00' && o.state === 'idle' && o.base === 'sit' && o.cur === 'sit', o);
  await waitSettled(4000);

  // 9) 起唱过渡中途选坐姿：不闪切，走 mic→sit，且原起唱回调被取消
  await ev(`window.__petDev.form('stand')`); await waitSettled();
  await ev(`window.__petDev.singNow()`);
  await sleep(180);
  o = await info(); show('9a raising mid', o);
  check('9a raising trans', o.trans && o.n === 9, o);
  await ev(`window.__petDev.form('sit')`);
  o = await info(); show('9b mid-raise -> sit', o);
  check('9b seq mic>sit 27', o.trans && o.n === 27 && o.state === 'idle' && o.base === 'sit', o);
  await sleep(900);
  o = await info(); show('9c still sit transition', o);
  check('9c no singing resumed', o.state === 'idle' && o.trans === true, o);
  o = await waitSettled(4000);
  check('9d settled, never sang', !o.trans && o.state === 'idle' && o.base === 'sit' && o.cur === 'sit', o);

  // 10) 起唱预备动作中途选坐姿：pre-sing 被清掉，不偷跑进 singing
  await ev(`window.__petDev.form('mic')`); await waitSettled();
  await ev(`window.__petDev.singNow()`);
  await sleep(60);
  await ev(`window.__petDev.form('sit')`);
  o = await info(); show('10a pre-sing -> sit', o);
  check('10a seq mic>sit 27, pre cleared', o.trans && o.n === 27 && o.pre === false && o.state === 'idle' && o.base === 'sit', o);
  await sleep(400);
  o = await info(); show('10b +400', o);
  check('10b no sneaky singing', o.state === 'idle' && /transitioning/.test(o.cls), o);
  await waitSettled(4000);

  // 11) 睡梦中被托盘叫去唱歌/跳舞：先播完睡→站，再接起唱过渡/跳舞
  await ev(`window.__petDev.form('sleep')`); await waitSettled(5000);
  await ev(`window.__petDev.singNow()`);
  o = await info(); show('11a sleep -> sing start', o);
  check('11a wake trans first (sleep>stand 19)', o.trans && o.n === 19 && o.first === 'sleep/t00' && o.last === 'sleep/t18', o);
  await sleep(1250);
  o = await info(); show('11b after wake trans', o);
  check('11b now raising mic', o.trans && o.n === 9 && o.first === 'sing/t08', o);
  o = await waitState('sing', 4000);
  check('11c ends singing', o.state === 'sing' && o.cur === 'mic' && o.base === 'stand', o);

  await ev(`window.__petDev.form('sleep')`); await waitSettled(6000);
  await ev(`window.__petDev.dance(6000)`);
  o = await info(); show('12a sleep -> dance start', o);
  check('12a wake trans first 19', o.trans && o.n === 19 && o.first === 'sleep/t00', o);
  await sleep(1300);
  o = await info(); show('12b dancing after wake', o);
  check('12b dance stand', o.state === 'dance' && o.cur === 'stand' && !o.trans, o);

  // 13) 直接选睡姿（动作中）：唱歌→睡 28 帧
  await ev(`window.__petDev.form('stand')`); await waitSettled();
  await ev(`window.__petDev.singNow()`); await waitState('sing');
  await ev(`window.__petDev.form('sleep')`);
  o = await info(); show('13a sing -> sleep', o);
  check('13a seq mic>stand>sleep 28', o.trans && o.n === 28 && o.first === 'sing/t00' && o.last === 'sleep/t00' && o.state === 'sleep' && !/singing/.test(o.cls), o);
  await waitSettled(5000);
  await ev(`window.__petDev.wake(true)`); await waitSettled(3000);

  console.log('DONE');
  app.quit();
});
