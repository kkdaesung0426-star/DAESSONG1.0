// 坐姿喝奶茶形态：离屏截图验证（基础姿态 / 吸一口 / 被戳嗦一口）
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
  await win.webContents.executeJavaScript(`
    document.documentElement.style.setProperty('--pet-h', '520px');
    ['notes','rings','zzz','spot','shadow','micw','bubble'].forEach(id => {
      const el = document.getElementById(id); if (el) el.style.display = 'none';
    });
    document.getElementById('stage').className = 'stage form-sit';
    'ok'
  `);
  await sleep(500);

  const freeze = async (sel, ratio) => win.webContents.executeJavaScript(`
    (() => {
      const el = document.querySelector(${JSON.stringify(sel)});
      if (!el) return 'no ' + ${JSON.stringify(sel)};
      el.getAnimations({ subtree: false }).forEach(a => {
        try {
          const d = a.effect.getTiming().duration;
          a.pause();
          a.currentTime = (typeof d === 'number' ? d : 1000) * ${ratio};
        } catch (e) {}
      });
      return 'ok';
    })()
  `);

  const shoot = async (name) => {
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(OUT, 'sit_' + name + '.png'), img.toPNG());
    console.log('shot', name);
  };

  // 全部动画定格在 0%（中性位）
  await win.webContents.executeJavaScript(`
    (() => {
      document.getAnimations().forEach(a => { try { a.pause(); a.currentTime = 0; } catch (e) {} });
      return 'ok';
    })()
  `);
  await sleep(250);
  await shoot('base');

  // 吸一口：g-hold / p-arm-l 的 sit-sip 定格到 36%
  await win.webContents.executeJavaScript(`
    (() => {
      document.querySelectorAll('.rig-sit .g-hold, .rig-sit .p-arm-l').forEach(el => {
        el.getAnimations().forEach(a => {
          try { a.pause(); a.currentTime = 7200 * 0.36; } catch (e) {}
        });
      });
      return 'ok';
    })()
  `);
  await sleep(250);
  await shoot('sip');

  // 被戳一下（sip-pop）定格在 45%
  await win.webContents.executeJavaScript(`
    (() => {
      const st = document.getElementById('stage');
      st.classList.add('sip-pop');
      document.querySelectorAll('.rig-sit .g-hold, .rig-sit .p-arm-l').forEach(el => {
        el.getAnimations().forEach(a => {
          try { a.pause(); a.currentTime = 950 * 0.45; } catch (e) {}
        });
      });
      return 'ok';
    })()
  `);
  await sleep(250);
  await shoot('pop');

  app.quit();
});
