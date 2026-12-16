const { app, BrowserWindow } = require('electron');
const path = require('path');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 420, height: 560, show: false, transparent: true, backgroundColor: '#00000000',
    webPreferences: { offscreen: true, preload: path.join(__dirname, '_shot_preload.js'), backgroundThrottling: false },
  });
  win.webContents.on('console-message', (e, lvl, msg) => console.log('[page]', msg));
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await sleep(700);
  const steps = [
    "document.documentElement.style.setProperty('--pet-h','520px'); 'a'",
    "['notes','rings','zzz','spot','shadow','micw','bubble'].forEach(id => document.getElementById(id).style.display='none'); 'b'",
    "document.querySelector('.rig-stand .p-head') ? 'head-ok' : 'head-null'",
    "const st=document.getElementById('stage'); st.className='stage form-stand'; st.className",
    "document.querySelectorAll('.f-mouth').length",
    "document.querySelectorAll('.f-mouth').forEach(m => m.getAnimations().forEach(a => a.cancel())); 'c'",
    "const st2=document.getElementById('stage'); st2.className='stage form-stand singing acting'; st2.className",
    "(() => { const m=document.querySelector('.rig-stand .f-mouth'); const list=m.getAnimations(); return 'anims='+list.length; })()",
    "(() => { const m=document.querySelector('.rig-stand .f-mouth'); m.getAnimations().forEach(a => { a.pause(); a.currentTime = 0; }); return 'paused'; })()",
    "(() => { const m=document.querySelector('.rig-stand .f-mouth'); return getComputedStyle(m).transform; })()",
  ];
  for (const s of steps) {
    try {
      const r = await win.webContents.executeJavaScript(s);
      console.log('OK  ', JSON.stringify(r), '<=', s.slice(0, 70));
    } catch (err) {
      console.log('FAIL', err.message, '<=', s);
    }
  }
  app.quit();
});
