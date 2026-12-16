// 离屏验证气泡文案：真实窗口尺寸 300x388，逐条显示并测量是否溢出/截断
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

const OUT = path.join(__dirname, '_frames');
const W = 300, H = 388;

const LINES = [
  'DAESSONG！',
  'Everythings happens for a reason~',
  '想要一直唱到发不出声音为止啊...',
  '哆啦曼！',
  '天气真好哇！但是还是不太想出门呢...',
  '我叫DAESSONG!要发出大大的声音！',
];

app.commandLine.appendSwitch('force-device-scale-factor', '1');

app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const win = new BrowserWindow({
    width: W, height: H, show: false,
    backgroundColor: '#00000000',
    transparent: true,
    webPreferences: {
      offscreen: true,
      preload: path.join(__dirname, '_shot_preload.js'),
      backgroundThrottling: false,
    },
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await new Promise(r => setTimeout(r, 700));
  await win.webContents.executeJavaScript(`
    document.documentElement.style.setProperty('--pet-h', '300px');
    document.getElementById('notes').style.display = 'none';
    document.getElementById('rings').style.display = 'none';
    document.getElementById('zzz').style.display = 'none';
    'ok'
  `);

  const report = [];
  for (let i = 0; i < LINES.length; i++) {
    const line = LINES[i];
    await win.webContents.executeJavaScript(`
      (() => { window.__petDev.say(${JSON.stringify(line)}, 600000); return 'ok'; })()
    `);
    await new Promise(r => setTimeout(r, 420));
    const m = await win.webContents.executeJavaScript(`
      (() => {
        const b = document.getElementById('bubble');
        const r = b.getBoundingClientRect();
        const t = document.getElementById('bubble-text');
        return {
          left: +r.left.toFixed(1), right: +r.right.toFixed(1),
          top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1),
          w: Math.round(r.width), h: Math.round(r.height),
          scrollW: t.scrollWidth, clientW: t.clientWidth,
          vw: innerWidth, vh: innerHeight,
          fs: getComputedStyle(b).fontSize,
        };
      })()
    `);
    report.push({ i: i + 1, line, ...m });
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(OUT, 'bubble_' + (i + 1) + '.png'), img.toPNG());
  }
  console.log('BUBBLE_REPORT ' + JSON.stringify(report, null, 1));
  app.quit();
});
