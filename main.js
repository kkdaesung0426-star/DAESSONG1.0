const { app, BrowserWindow, ipcMain, screen, Menu, Tray, nativeImage, powerMonitor } = require('electron');
const path = require('path');
const fs = require('fs');

// ---------- 配置持久化 ----------
const CFG_PATH = () => path.join(app.getPath('userData'), 'pet-config.json');
// form 默认 'stand'：启动即为「站立」形态（用户另拆的图层），待机状态。
// 可选项：'stand' 站立 / 'mic' 拿话筒 / 'sit' 坐姿喝奶茶 / 'sleep' 睡姿躺下睡觉
const DEFAULT_CFG = { scale: 1, alwaysOnTop: true, clickThrough: true, form: 'stand', x: null, y: null };
const FORMS = ['stand', 'mic', 'sit', 'sleep'];
let cfg = { ...DEFAULT_CFG };

function loadCfg() {
  try {
    Object.assign(cfg, JSON.parse(fs.readFileSync(CFG_PATH(), 'utf8')));
  } catch (_) {}
  // 旧版本还有「空手（bare）」形态，现已删除；旧配置里若还留着它，回退到站立
  if (!FORMS.includes(cfg.form)) cfg.form = 'stand';
}
function saveCfg() {
  try {
    fs.writeFileSync(CFG_PATH(), JSON.stringify(cfg, null, 2), 'utf8');
  } catch (_) {}
}

// ---------- 尺寸计算（角色图宽高比从 hitmask.json 读取，见 PET_ASPECT） ----------
const BASE_PET_H = 300;
function dims() {
  const petH = Math.round(BASE_PET_H * cfg.scale);
  const petW = Math.round(petH * PET_ASPECT);
  return { petH, petW, winW: petW + 64, winH: petH + 88 };
}

let win = null;
let tray = null;
let dragStart = null;
let menuOpen = false;

function createWindow() {
  const { winW, winH } = dims();
  let pos = { x: cfg.x, y: cfg.y };
  if (pos.x == null || pos.y == null) {
    const wa = screen.getPrimaryDisplay().workArea;
    pos = { x: wa.x + wa.width - winW - 40, y: wa.y + wa.height - winH - 20 };
  }
  pos = clampIntoWorkArea(pos.x, pos.y, winW, winH);
  cfg.x = pos.x;
  cfg.y = pos.y;
  saveCfg(); // 首次启动也记住落点

  win = new BrowserWindow({
    width: winW,
    height: winH,
    x: pos.x,
    y: pos.y,
    transparent: true,
    frame: false,
    resizable: false,
    hasShadow: false,
    skipTaskbar: true,
    fullscreenable: false,
    maximizable: false,
    minimizable: false,
    show: false,
    title: 'DAESSONG',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  win.setAlwaysOnTop(cfg.alwaysOnTop, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.loadFile('index.html');

  // 页面就绪后把已保存的形态下发一次（'mic' 等）
  win.webContents.on('did-finish-load', () => {
    if (win && !win.isDestroyed()) win.webContents.send('pet:cmd', 'form:' + (cfg.form || 'stand'));
  });

  win.once('ready-to-show', () => {
    win.showInactive(); // 不抢焦点
    dbg('ready bounds=' + JSON.stringify(win.getBounds()) + ' dims=' + JSON.stringify(dims()) +
        ' cfg=' + JSON.stringify({ scale: cfg.scale, x: cfg.x, y: cfg.y, clickThrough: cfg.clickThrough }));
    // 默认让空白像素穿透鼠标，进入角色区域时再由渲染进程打开
    win.setIgnoreMouseEvents(cfg.clickThrough !== false, { forward: true });

    // 开发用：PET_SHOT=路径 时截图后自动退出
    if (process.env.PET_SHOT) {
      setTimeout(async () => {
        try {
          if (process.env.PET_STATE) {
            await win.webContents.executeJavaScript(
              `window.__petDev && window.__petDev.${process.env.PET_STATE} && window.__petDev.${process.env.PET_STATE}()`
            );
            await new Promise((r) => setTimeout(r, 1400));
          }
          const img = await win.capturePage();
          fs.writeFileSync(process.env.PET_SHOT, img.toPNG());
        } catch (err) {
          console.error('capture failed', err);
        }
        app.isQuitting = true;
        app.quit();
      }, 2400);
    }
  });

  win.on('closed', () => {
    win = null;
  });
}

function applyForm(form) {
  cfg.form = form;             // 'stand' 站立 | 'mic' 拿话筒 | 'sit' 坐姿喝奶茶 | 'sleep' 睡姿躺下睡觉
  saveCfg();
  if (win) win.webContents.send('pet:cmd', 'form:' + form);
  refreshTray();
}

// 渲染层在「从睡姿被叫醒」时回调：长期形态回到站立，持久化并刷新托盘勾选
ipcMain.on('pet:remember-form', (e, form) => {
  if (!FORMS.includes(form)) return;
  cfg.form = form;
  saveCfg();
  refreshTray();
});

function applyScale(scale) {
  cfg.scale = scale;
  if (!win) return;
  const { winW, winH } = dims();
  const b = win.getBounds();
  const newY = Math.max(0, b.y + b.height - winH); // 底边保持不动
  win.setBounds({ x: b.x, y: newY, width: winW, height: winH });
  cfg.x = b.x;
  cfg.y = newY;
  saveCfg();
  win.webContents.send('pet:scale', scale);
  refreshTray();
}

function toggleVisible() {
  if (!win) return createWindow();
  if (win.isVisible()) win.hide();
  else win.showInactive();
}

function buildMenu() {
  return Menu.buildFromTemplate([
    { label: 'DAESSONG', enabled: false },
    { type: 'separator' },
    { label: '🎤  唱一首', click: () => win && win.webContents.send('pet:cmd', 'sing') },
    { label: '💃  跳一段', click: () => win && win.webContents.send('pet:cmd', 'dance') },
    { label: '💬  说句话', click: () => win && win.webContents.send('pet:cmd', 'speak') },
    { label: '💤  睡觉 / 叫醒', click: () => win && win.webContents.send('pet:cmd', 'sleep') },
    {
      label: '🖐  形态',
      submenu: [
        { label: '拿话筒（唱歌版）', type: 'radio', checked: cfg.form === 'mic', click: () => applyForm('mic') },
        { label: '站立（新拆分图层）', type: 'radio', checked: cfg.form === 'stand', click: () => applyForm('stand') },
        { label: '坐姿（喝奶茶）', type: 'radio', checked: cfg.form === 'sit', click: () => applyForm('sit') },
        { label: '睡姿（躺下睡觉）', type: 'radio', checked: cfg.form === 'sleep', click: () => applyForm('sleep') },
      ],
    },
    { type: 'separator' },
    {
      label: '大小',
      submenu: [
        { label: '小', type: 'radio', checked: cfg.scale === 0.7, click: () => applyScale(0.7) },
        { label: '中', type: 'radio', checked: cfg.scale === 1, click: () => applyScale(1) },
        { label: '大', type: 'radio', checked: cfg.scale === 1.3, click: () => applyScale(1.3) },
      ],
    },
    {
      label: '总在最前',
      type: 'checkbox',
      checked: cfg.alwaysOnTop,
      click: (item) => {
        cfg.alwaysOnTop = item.checked;
        saveCfg();
        if (win) win.setAlwaysOnTop(item.checked, 'screen-saver');
        refreshTray();
      },
    },
    {
      label: '透明处鼠标穿透',
      type: 'checkbox',
      checked: cfg.clickThrough !== false,
      click: (item) => {
        cfg.clickThrough = item.checked;
        saveCfg();
        if (win) win.setIgnoreMouseEvents(!item.checked, { forward: true });
        refreshTray();
      },
    },
    { type: 'separator' },
    { label: '隐藏（托盘可叫回）', click: () => win && win.hide() },
    { label: '退出', click: () => { app.isQuitting = true; app.quit(); } },
  ]);
}

function refreshTray() {
  if (tray) tray.setContextMenu(buildMenu());
}

function createTray() {
  const icon = nativeImage.createFromPath(path.join(__dirname, 'assets', 'tray.png'));
  tray = new Tray(icon);
  tray.setToolTip('DAESSONG · 桌宠');
  tray.setContextMenu(buildMenu());
  tray.on('click', toggleVisible);
}

// ---------- 角色尺寸（命中判定在渲染进程做，这里只留尺寸信息） ----------
let HIT = null;
try {
  HIT = JSON.parse(fs.readFileSync(path.join(__dirname, 'assets', 'hitmask.json'), 'utf8'));
} catch (err) {
  console.error('hitmask 读取失败', err);
}

const PET_ASPECT = HIT ? HIT.aspect : 1.1054;
const PET_BASE_H = 300;
const PET_BOTTOM_GAP = 6; // 与 style.css 里 .sway 的 bottom 一致
const HIT_SLACK = 3;      // 判定外扩像素：手指缝、尾根这种细缝也能按住

function isOverPet(px, py, b) {
  if (!HIT) return true;
  const petH = Math.round(PET_BASE_H * cfg.scale);
  const petW = petH * PET_ASPECT;
  const x0 = b.x + (b.width - petW) / 2;
  const y0 = b.y + b.height - PET_BOTTOM_GAP - petH;
  const u = (px - x0) / petW;
  const v = (py - y0) / petH;
  if (u < 0 || u > 1 || v < 0 || v > 1) return false;
  const cx = Math.floor(u * HIT.w);
  const cy = Math.floor(v * HIT.h);
  for (let dy = -HIT_SLACK; dy <= HIT_SLACK; dy++) {
    for (let dx = -HIT_SLACK; dx <= HIT_SLACK; dx++) {
      const ax = cx + dx;
      const ay = cy + dy;
      if (ax < 0 || ay < 0 || ax >= HIT.w || ay >= HIT.h) continue;
      if (HIT.data.charCodeAt(ay * HIT.w + ax) - 48 > 3) return true;
    }
  }
  return false;
}

let ignoring = true;
function setIgnore(on) {
  if (!win || ignoring === on) return;
  ignoring = on;
  win.setIgnoreMouseEvents(on, on ? { forward: true } : undefined);
}

// ---------- IPC ----------
ipcMain.handle('pet:init', () => ({ scale: cfg.scale, alwaysOnTop: cfg.alwaysOnTop, form: cfg.form }));

const DEBUG = !!process.env.PET_DEBUG;
function dbg(msg) {
  if (!DEBUG) return;
  console.log('[pet]', msg);
  try {
    fs.appendFileSync(path.join(app.getPath('temp'), 'pet-debug.log'), msg + '\n');
  } catch (_) {}
}

ipcMain.on('pet:log', (e, m) => dbg(m));

// 穿透状态由主进程轮询光标决定（实测本机 forward:true 不会把 mousemove 转给渲染层，
// 所以渲染层没法自己判断"鼠标是否在角色上"）。
// 加 400ms 宽限：只要刚离开过角色，就继续接管鼠标一小会儿，
// 免得判定在边缘来回跳，用户按下去时窗口正好处于穿透状态（按不动）。
let overUntil = 0;
ipcMain.on('pet:hover', (e, over) => {
  if (over) overUntil = Date.now() + 400;
});

function startHitTest() {
  let lastOver = null;
  setInterval(() => {
    try {
      if (!win || win.isDestroyed()) return;
      if (menuOpen || dragStart) return; // 菜单/拖动期间不切换
      if (cfg.clickThrough === false) { setIgnore(false); return; }
      const p = screen.getCursorScreenPoint();
      const b = win.getBounds();
      const inRect =
        p.x >= b.x && p.x < b.x + b.width && p.y >= b.y && p.y < b.y + b.height;
      const over = inRect && isOverPet(p.x, p.y, b);
      if (over) overUntil = Date.now() + 400;
      const hot = over || Date.now() < overUntil;
      if (hot !== lastOver) {
        lastOver = hot;
        dbg(`hitTest hot=${hot} over=${over} cursor=${p.x},${p.y} rel=${p.x - b.x},${p.y - b.y}`);
      }
      setIgnore(!hot);
    } catch (err) {
      dbg('hitTest ERROR ' + (err && err.stack));
    }
  }, 30);
}

ipcMain.on('pet:menu', () => {
  if (!win || menuOpen) return;
  menuOpen = true;
  // 菜单是独立原生窗口，先确保本窗口能接收鼠标、且处于激活状态，否则菜单会关不掉
  win.setIgnoreMouseEvents(false);
  if (!win.isFocused()) win.focus();
  const menu = buildMenu();
  menu.once('menu-will-close', () => {
    setTimeout(() => {
      menuOpen = false;
      setIgnore(true);
    }, 120);
  });
  menu.popup({ window: win });
});

// 把窗口完全限制在所在屏幕的工作区内
function clampIntoWorkArea(nx, ny, w, h) {
  const disp = screen.getDisplayNearestPoint({
    x: Math.round(nx + w / 2),
    y: Math.round(ny + h / 2),
  }).workArea;
  return {
    x: Math.min(Math.max(nx, disp.x), disp.x + disp.width - w),
    y: Math.min(Math.max(ny, disp.y), disp.y + disp.height - h),
  };
}

function finishDrag() {
  dragStart = null;
  if (!win) return;
  const b = win.getBounds();
  // 兜底：万一被移出屏幕，松手时拉回来
  const fixed = clampIntoWorkArea(b.x, b.y, b.width, b.height);
  if (fixed.x !== b.x || fixed.y !== b.y) win.setPosition(fixed.x, fixed.y);
  cfg.x = fixed.x;
  cfg.y = fixed.y;
  saveCfg();
  // 松手后先恢复穿透，渲染层会立刻把"光标是否还在角色上"重新报一次
  ignoring = false;
  setIgnore(cfg.clickThrough !== false);
}

ipcMain.on('pet:drag-start', () => {
  if (!win) return;
  const b = win.getBounds();
  dbg('drag-start bounds=' + JSON.stringify(b));
  // 锚点是"按下那一刻"的窗口位置；之后所有位移都是相对它的绝对偏移，
  // 由渲染层按光标位移累加算出（DIP/CSS 像素，跨屏 DPI 一致）
  dragStart = { wx: b.x, wy: b.y, active: false, t: Date.now() };
});

let lastPosLog = 0;
ipcMain.on('pet:drag-move', (e, dx, dy) => {
  if (!win || !dragStart) return;
  dragStart.t = Date.now();
  const ddx = Number(dx) || 0;
  const ddy = Number(dy) || 0;
  if (!dragStart.active) {
    if (Math.hypot(ddx, ddy) < 4) return; // 抖动阈值，区分点击与拖动
    dragStart.active = true;
    dbg('drag-move active dx=' + ddx + ' dy=' + ddy);
    if (!win.isDestroyed()) win.webContents.send('pet:dragging');
  }
  const cur = win.getBounds();
  // setPosition 只接受整数（小数会被拒绝/四舍五入到同一像素，表现为"窗口不动"）
  const target = clampIntoWorkArea(
    Math.round(dragStart.wx + ddx),
    Math.round(dragStart.wy + ddy),
    cur.width,
    cur.height
  );
  if (cur.x !== target.x || cur.y !== target.y) {
    win.setPosition(target.x, target.y);
    if (Date.now() - lastPosLog > 400) {
      lastPosLog = Date.now();
      dbg('setPosition ' + target.x + ',' + target.y + ' (acc ' + Math.round(ddx) + ',' + Math.round(ddy) + ')');
    }
  }
});

// 看门狗：拖动状态超过 30s 没有新的位移就强制收尾，防止任何原因卡在拖动态
setInterval(() => {
  if (dragStart && Date.now() - dragStart.t > 30000) finishDrag();
}, 1000);

ipcMain.on('pet:drag-end', () => finishDrag());

ipcMain.on('pet:quit', () => {
  app.isQuitting = true;
  app.quit();
});

// ---------- 系统键鼠空闲 → 自动睡眠 ----------
// 每秒问一次操作系统「距离上一次鼠标/键盘输入过了多少秒」（powerMonitor.getSystemIdleTime，
// Windows / macOS / Linux 通用，统计的是整台电脑的输入，不只是有没有碰桌宠）。
//   idle >= 阈值(60s) → 发 'auto-sleep'：渲染层躺下睡觉，并一直保持；
//   idle <  阈值      → 发 'auto-wake' ：用户重新动了键鼠，叫醒自动睡着的桌宠（手动睡的不受影响）。
// 只在跨过阈值的那一下发一次指令，不重复发。阈值可用 PET_SLEEP_IDLE_SEC 覆盖（调试/验证用）。
const SLEEP_AFTER_IDLE_SEC = Number(process.env.PET_SLEEP_IDLE_SEC) || 60;
function startIdleWatch() {
  let idleSleeping = false;
  setInterval(() => {
    let idle = 0;
    try {
      idle = powerMonitor.getSystemIdleTime();
    } catch (err) {
      dbg('idleWatch ERROR ' + (err && err.message));
      return;
    }
    const shouldSleep = idle >= SLEEP_AFTER_IDLE_SEC;
    if (shouldSleep === idleSleeping) return;
    idleSleeping = shouldSleep;
    dbg('systemIdle=' + idle + 's → ' + (shouldSleep ? 'auto-sleep' : 'auto-wake'));
    if (win && !win.isDestroyed()) win.webContents.send('pet:cmd', shouldSleep ? 'auto-sleep' : 'auto-wake');
  }, 1000);
}

// ---------- 生命周期 ----------
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) { win.showInactive(); win.setAlwaysOnTop(true, 'screen-saver'); }
  });

  app.whenReady().then(() => {
    loadCfg();
    if (process.env.PET_DIAG) {
      // 诊断：验证边界钳制在真实屏幕参数下的表现
      const d = screen.getPrimaryDisplay();
      console.log('scaleFactor', d.scaleFactor, 'workArea', JSON.stringify(d.workArea), 'size', JSON.stringify(d.size));
      [[-9999, -9999], [99999, 99999], [0, 0], [1200, 800]].forEach(([x, y]) => {
        console.log(x, y, '=>', JSON.stringify(clampIntoWorkArea(x, y, 300, 388)));
      });
      app.quit();
      return;
    }
    createWindow();
    createTray();
    startHitTest();
    startIdleWatch();
  });

  app.on('window-all-closed', () => {
    app.quit();
  });
}
