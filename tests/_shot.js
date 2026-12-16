// 离屏截图：按状态与时间点冻结动画，逐帧导出 PNG，用于人工检查关节/接缝
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

const OUT = path.join(__dirname, '_frames');
const W = 260, H = 320;

const SHOTS = [
  ['form-stand', 0, 'stand-0'],
  ['form-stand', 1900, 'stand-1900'],
  ['form-stand dancing', 520, 'stand-dance'],
  ['form-stand sleeping', 800, 'stand-sleep'],
  ['dancing', 520, 'dance-mic'],
];

app.commandLine.appendSwitch('force-device-scale-factor', '3');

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

  // 与真实窗口一致：--pet-h 210px；隐藏歌词气泡/音符/光圈等干扰元素
  await win.webContents.executeJavaScript(`
    document.documentElement.style.setProperty('--pet-h', '210px');
    const st = document.getElementById('stage');
    for (const id of ['notes','rings','bubble','zzz','shadow']) {
      const el = document.getElementById(id); if (el) el.style.display = 'none';
    }
    'ok'
  `);

  const results = [];
  for (const [state, t, name] of SHOTS) {
    await win.webContents.executeJavaScript(`
      (() => {
        const st = document.getElementById('stage');
        st.className = 'stage ' + ${JSON.stringify(state === 'idle' ? '' : state)};
        document.getAnimations().forEach(a => { try { a.pause(); a.currentTime = ${t}; } catch(e){} });
        return document.getAnimations().length;
      })()
    `);
    await new Promise(r => setTimeout(r, 120));
    // 补一次：新类名可能触发新动画，先让它们各就位再冻结
    await win.webContents.executeJavaScript(`
      document.getAnimations().forEach(a => { try { a.pause(); a.currentTime = ${t}; } catch(e){} }); 'ok'
    `);
    await new Promise(r => setTimeout(r, 80));
    const img = await win.webContents.capturePage();
    const p = path.join(OUT, name + '.png');
    fs.writeFileSync(p, img.toPNG());
    results.push(p + ' ' + JSON.stringify(img.getSize()));
  }
  console.log('SHOTS:\n' + results.join('\n'));
  app.quit();
});
