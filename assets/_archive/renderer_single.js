/* ---------- 桌宠行为逻辑 ---------- */
const stage = document.getElementById('stage');
const petImg = document.getElementById('pet');
const bubble = document.getElementById('bubble');
const bubbleText = document.getElementById('bubble-text');
const notesLayer = document.getElementById('notes');
const zzzLayer = document.getElementById('zzz');
const micw = document.getElementById('micw');
const ringsLayer = document.getElementById('rings');

const SING_LINES = [
  '下一首：《小跳蛙》♪',
  '这个高音……我尽力了',
  '掌声在哪里！',
  '麦克风有点啸叫，等我一下',
  '听众只有你一个，也够了 ♪',
  '我再唱一首就收工',
  '要不要合个声？',
];

const CLICK_LINES = [
  '别戳啦，我在调音',
  '要点一首吗？',
  '麦克风是我的，不给',
  '谢谢你的掌声 ♪',
  '灯光师，就位！',
  '嘿嘿，被发现了',
];

const IDLE_LINES = ['（清嗓子）', '今天唱点什么好呢', '舞台有点小，但够用'];

const WAKE_LINES = ['啊……我睡着了吗', '几点了？我的场次呢'];

const DANCE_LINES = ['这段编舞练了三天', '看我的滑步！', '节拍给我！', '这段是自创的'];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function greetLine() {
  const h = new Date().getHours();
  if (h >= 5 && h < 11) return '早上好，开嗓啦 ♪';
  if (h >= 11 && h < 14) return '午饭吃了吗？我给你唱首歌';
  if (h >= 14 && h < 18) return '下午好，来点音乐提神';
  if (h >= 18 && h < 23) return '晚上好，今天想听什么？';
  return '这么晚还不睡…那我小声点唱';
}

/* ---------- 尺寸 ---------- */
function setScale(scale) {
  const h = Math.round(300 * scale);
  document.documentElement.style.setProperty('--pet-h', h + 'px');
}
window.pet.onScale(setScale);

/* ---------- 节拍器 ----------
   动画本身由 CSS 关键帧运行（更顺滑），这里只负责"每一拍"要触发的
   粒子、声波和逐字歌词，并保证 CSS 的 --beat 与 JS 一致。 */
const BEAT = 520;                      // ms，约 115 BPM
document.documentElement.style.setProperty('--beat', BEAT + 'ms');

let beatTimer = null;
let beatIndex = 0;

function startBeat(onBeat) {
  stopBeat();
  beatIndex = 0;
  beatTimer = setInterval(() => {
    if (state === 'sleep') return stopBeat();
    onBeat(beatIndex);
    beatIndex++;
  }, BEAT);
}

function stopBeat() {
  clearInterval(beatTimer);
  beatTimer = null;
}

/* ---------- 气泡 ---------- */
let bubbleTimer = null;
let karaTimer = null;

function say(text, ms = 3200) {
  clearInterval(karaTimer);
  bubbleText.textContent = text;
  bubble.classList.add('show');
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => bubble.classList.remove('show'), ms);
}

/* 卡拉OK：逐字点亮，和节拍同步 */
function sayKaraoke(text, perChar = BEAT) {
  clearInterval(karaTimer);
  bubbleText.innerHTML = '';
  const chars = [...text];
  chars.forEach((c) => {
    const s = document.createElement('span');
    s.className = 'k';
    s.textContent = c;
    bubbleText.appendChild(s);
  });
  bubble.classList.add('show');
  const spans = bubbleText.querySelectorAll('.k');
  let i = 0;
  karaTimer = setInterval(() => {
    if (i >= spans.length) {
      clearInterval(karaTimer);
      return;
    }
    spans[i].classList.add('on');
    i++;
  }, perChar);
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(
    () => bubble.classList.remove('show'),
    spans.length * perChar + 2000
  );
}

/* ---------- 粒子 ---------- */
function spawnNote(energy = 1) {
  const n = document.createElement('span');
  n.className = 'note';
  n.textContent = pick(['♪', '♫', '♩', '♬']);
  const leftSide = Math.random() < 0.5;
  n.style.left = leftSide ? 4 + Math.random() * 20 + '%' : 64 + Math.random() * 24 + '%';
  n.style.setProperty('--dx', (leftSide ? -1 : 1) * (10 + Math.random() * 26) + 'px');
  n.style.setProperty('--rot', (Math.random() * 40 - 20).toFixed(0) + 'deg');
  n.style.setProperty('--dur', (3.2 + Math.random() * 1.6) / energy + 's');
  n.style.fontSize = (15 + Math.random() * 9) * Math.min(1.25, energy) + 'px';
  notesLayer.appendChild(n);
  setTimeout(() => n.remove(), 5600);
}

function spawnFootRing() {
  const r = document.createElement('span');
  r.className = 'foot-ring';
  ringsLayer.appendChild(r);
  setTimeout(() => r.remove(), 650);
}

function spawnRing() {
  const r = document.createElement('span');
  r.className = 'ring';
  micw.appendChild(r);
  setTimeout(() => r.remove(), 700);
}

function spawnZzz() {
  const z = document.createElement('span');
  z.className = 'zzz-item';
  z.textContent = 'z';
  z.style.fontSize = 12 + Math.random() * 8 + 'px';
  zzzLayer.appendChild(z);
  setTimeout(() => z.remove(), 3600);
}

/* ---------- 状态机 ---------- */
let state = 'idle'; // idle | sing | dance | sleep
let actTimer = null;
let idleTimer = null;
let zzzTimer = null;
let idleLoopTimer = null;

function clearAct() {
  clearTimeout(actTimer);
  stopBeat();
  stage.classList.remove('singing', 'dancing', 'acting');
}

function enterIdle(quiet) {
  clearAct();
  state = 'idle';
  stage.classList.remove('sleeping');
  armIdleTimer();
  if (!quiet) return;
}

function enterSing(duration = 11000) {
  clearAct();
  state = 'sing';
  stage.classList.remove('sleeping');
  stage.classList.add('singing', 'acting');
  startBeat((i) => {
    spawnRing();
    if (i % 2 === 0) spawnNote(1.1);
  });
  sayKaraoke(pick(SING_LINES).replace(/♪/g, ' ♪ '));
  actTimer = setTimeout(() => enterIdle(true), duration);
  armIdleTimer();
}

function enterDance(duration = BEAT * 16) {
  clearAct();
  state = 'dance';
  stage.classList.remove('sleeping');
  stage.classList.add('dancing', 'acting');
  startBeat((i) => {
    spawnFootRing();
    if (i % 4 === 0 || i % 4 === 1) spawnNote(1.25);
  });
  actTimer = setTimeout(() => enterIdle(true), duration);
  armIdleTimer();
}

function enterSleep() {
  clearAct();
  state = 'sleep';
  stage.classList.add('sleeping');
  clearInterval(idleTimer);
  clearInterval(zzzTimer);
  zzzTimer = setInterval(spawnZzz, 1200);
  say('Zzz…', 2400);
}

function wake(quiet = false) {
  if (state !== 'sleep') return;
  clearInterval(zzzTimer);
  enterIdle(true);
  if (!quiet) say(pick(WAKE_LINES));
}

function armIdleTimer() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (state !== 'sleep') enterSleep();
  }, 100000);
}

/* 待机时自己找事做：隔一阵随机唱一段或跳一段 */
function scheduleIdleAct() {
  clearTimeout(idleLoopTimer);
  const wait = 14000 + Math.random() * 22000;
  idleLoopTimer = setTimeout(() => {
    if (state === 'idle' && !stage.classList.contains('dragging')) {
      if (Math.random() < 0.55) enterSing(9000 + Math.random() * 6000);
      else {
        enterDance(BEAT * 16);
        say(pick(DANCE_LINES), 2600);
      }
    }
    scheduleIdleAct();
  }, wait);
}

/* ---------- 动作 ---------- */
let jumpLock = false;
function jump() {
  if (jumpLock) return;
  jumpLock = true;
  stage.classList.add('jumping');
  setTimeout(() => {
    stage.classList.remove('jumping');
    jumpLock = false;
  }, 640);
}

function spin() {
  stage.classList.add('spinning');
  setTimeout(() => stage.classList.remove('spinning'), 940);
}

function onTap() {
  wake();
  armIdleTimer();
  const r = Math.random();
  if (state === 'sing' || state === 'dance') {
    say(pick(SING_LINES));
    spawnNote(1.3);
    return;
  }
  if (r < 0.3) {
    enterSing(9000 + Math.random() * 5000);
    jump();
  } else if (r < 0.5) {
    enterDance(BEAT * 16);
    say(pick(DANCE_LINES), 2600);
  } else if (r < 0.72) {
    jump();
    spawnNote();
  } else {
    say(pick(CLICK_LINES));
  }
}

/* ---------- 鼠标穿透：只在角色实体像素上接管鼠标 ---------- */
const HIT_W = window.HITMASK_W;
const HIT_H = window.HITMASK_H;
const HIT_DATA = window.HITMASK_DATA;

function alphaCell(cx, cy) {
  if (cx < 0 || cy < 0 || cx >= HIT_W || cy >= HIT_H) return 0;
  return HIT_DATA.charCodeAt(cy * HIT_W + cx) - 48; // '0'(48)..'9'(57)
}

function isOverPet(clientX, clientY) {
  // 气泡区域也算可点
  const br = bubble.getBoundingClientRect();
  if (
    bubble.classList.contains('show') &&
    clientX >= br.left - 4 && clientX <= br.right + 4 &&
    clientY >= br.top - 4 && clientY <= br.bottom + 12
  ) {
    return true;
  }

  const r = petImg.getBoundingClientRect();
  if (clientX < r.left - 4 || clientX > r.right + 4 || clientY < r.top - 4 || clientY > r.bottom + 4) {
    return false;
  }
  const cx = Math.floor(((clientX - r.left) / r.width) * HIT_W);
  const cy = Math.floor(((clientY - r.top) / r.height) * HIT_H);
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (alphaCell(cx + dx, cy + dy) > 3) return true;
    }
  }
  return false;
}

let hovering = false;
function updateHover(x, y) {
  if (downAt) return; // 拖动过程中不切换穿透，否则会丢 mouseup
  const over = isOverPet(x, y);
  if (over !== hovering) {
    hovering = over;
    window.pet.hover(over);
    document.body.style.cursor = over ? 'grab' : 'default';
  }
}

let lastMouse = { x: 0, y: 0 };
document.addEventListener('mousemove', (e) => {
  lastMouse = { x: e.clientX, y: e.clientY };
  updateHover(e.clientX, e.clientY);
});
document.addEventListener('mouseleave', () => {
  if (hovering) {
    hovering = false;
    window.pet.hover(false);
  }
});

/* ---------- 拖拽 / 点击 ---------- */
let downAt = null;
let moved = false;
let dragging = false;
let lastTapAt = 0;

petImg.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  wake();
  armIdleTimer();
  downAt = { t: Date.now() };
  moved = false;
  dragging = true;
  try { petImg.setPointerCapture(e.pointerId); } catch (_) {}
  window.pet.dragStart();
  document.body.style.cursor = 'grabbing';
});

// 拖动位移由主进程按光标位置计算（DIP，与窗口同单位）；
// 这里只负责发起/结束拖动，以及"真的拖起来了"之后的视觉反馈。
window.pet.onDragging(() => {
  moved = true;
  stage.classList.add('dragging');
});

function endDrag(mayClick) {
  if (!downAt) return;
  const isClick = mayClick && !moved && Date.now() - downAt.t < 450;
  downAt = null;
  dragging = false;
  try { petImg.releasePointerCapture(1); } catch (_) {}
  window.pet.dragEnd();
  stage.classList.remove('dragging');
  document.body.style.cursor = hovering ? 'grab' : 'default';

  // 重新对齐穿透状态（主进程在拖拽结束时已切回默认穿透）
  hovering = false;
  updateHover(lastMouse.x, lastMouse.y);

  if (isClick) {
    const now = Date.now();
    if (now - lastTapAt < 340) {
      lastTapAt = 0;
      spin();
      say('转个圈给你看！');
    } else {
      lastTapAt = now;
      onTap();
    }
  }
}

// 三重兜底：pointerup / mouseup / 失焦，任何一个到都能结束拖动
window.addEventListener('pointerup', () => endDrag(true));
window.addEventListener('mouseup', () => endDrag(true));
window.addEventListener('pointercancel', () => endDrag(false));
window.addEventListener('blur', () => endDrag(false));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) endDrag(false);
});

/* ---------- 右键菜单 ---------- */
// 只有"真的按了鼠标右键"才弹菜单；触摸屏长按、触控笔误触都不弹
let rightDownAt = 0;
window.addEventListener(
  'pointerdown',
  (e) => {
    if (e.button === 2) rightDownAt = Date.now();
  },
  true
);

window.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  const isRealRightClick = rightDownAt && Date.now() - rightDownAt < 900;
  const isTouch =
    (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) || e.pointerType === 'touch';
  rightDownAt = 0;
  if (!isRealRightClick || isTouch) return;
  window.pet.menu();
});

/* ---------- 启动 ---------- */
// 调试钩子（截图/调参用，不影响正常使用）
window.__petDev = {
  sing: (ms) => enterSing(ms || 20000),
  dance: (ms) => enterDance(ms || 20000),
  sleep: () => enterSleep(),
  idle: () => enterIdle(true),
  say,
  note: spawnNote,
  ring: spawnRing,
};

(async function boot() {
  const cfg = await window.pet.init();
  setScale(cfg.scale || 1);
  enterIdle(true);
  scheduleIdleAct();
  setTimeout(() => say(greetLine(), 4200), 900);

  // 偶尔自言自语
  setInterval(() => {
    if (state === 'idle' && !bubble.classList.contains('show') && Math.random() < 0.5) {
      say(pick(IDLE_LINES));
    }
  }, 7 * 60 * 1000);

  window.pet.onCmd((cmd) => {
    if (cmd === 'sing') {
      wake();
      enterSing(12000);
    } else if (cmd === 'dance') {
      wake();
      enterDance(BEAT * 16);
      say(pick(DANCE_LINES), 2600);
    } else if (cmd === 'speak') {
      wake();
      say(pick([...CLICK_LINES, ...SING_LINES]));
    } else if (cmd === 'sleep') {
      if (state === 'sleep') wake();
      else enterSleep();
    }
  });
})();
