// 诊断：显示器布局 + 主进程侧命中判定几何是否与渲染层一致
const { app, screen } = require('electron');
const path = require('path');
const fs = require('fs');

app.whenReady().then(() => {
  const ds = screen.getAllDisplays().map((d) => ({
    id: d.id,
    bounds: d.bounds,
    workArea: d.workArea,
    scaleFactor: d.scaleFactor,
    primary: d.id === screen.getPrimaryDisplay().id,
  }));
  console.log('DISPLAYS ' + JSON.stringify(ds));
  console.log('CURSOR ' + JSON.stringify(screen.getCursorScreenPoint()));
  const p = path.join(app.getPath('userData'), 'pet-config.json');
  console.log('CFG_PATH ' + p);
  try {
    console.log('CFG ' + fs.readFileSync(p, 'utf8').replace(/\s+/g, ' '));
  } catch (e) {
    console.log('CFG missing');
  }
  app.quit();
});
