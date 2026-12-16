// 抓取整块桌面（每块显示器一张），用于确认桌宠实际位置/可见性
const { app, desktopCapturer, screen } = require('electron');
const path = require('path');
const fs = require('fs');

const OUT = path.join(__dirname, '_frames');

app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const displays = screen.getAllDisplays();
  const maxW = Math.max(...displays.map((d) => d.bounds.width));
  const maxH = Math.max(...displays.map((d) => d.bounds.height));
  const sf = Math.max(...displays.map((d) => d.scaleFactor));
  const sources = await desktopCapturer.getSources({
    types: ['screen'],
    thumbnailSize: { width: Math.round(maxW * sf), height: Math.round(maxH * sf) },
  });
  const out = [];
  for (const s of sources) {
    const p = path.join(OUT, 'desk_' + s.id.replace(/[^\w]/g, '_') + '.png');
    fs.writeFileSync(p, s.thumbnail.toPNG());
    out.push(p + ' ' + JSON.stringify(s.thumbnail.getSize()));
  }
  console.log('DESK_CAP\n' + out.join('\n'));
  app.quit();
});
