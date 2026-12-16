/* ---------- 桌宠行为逻辑 ---------- */
const stage = document.getElementById('stage');
const petImg = document.getElementById('pet');
const bubble = document.getElementById('bubble');
const bubbleText = document.getElementById('bubble-text');
const notesLayer = document.getElementById('notes');
const zzzLayer = document.getElementById('zzz');
const micw = document.getElementById('micw');
const ringsLayer = document.getElementById('rings');
const transImg = document.getElementById('trans-img');

const SING_LINES = [
  'DAESSONG is great！',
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

const IDLE_LINES = [
  'DAESSONG！',
  'Everythings happens for a reason~',
  '想要一直唱到发不出声音为止啊...',
  '哆啦曼！',
  '天气真好哇！但是还是不太想出门呢...',
  '我叫DAESSONG!要发出大大的声音！',
];

const WAKE_LINES = ['啊……我睡着了吗', '几点了？我的场次呢', '唔……再睡五分钟嘛', '梦到我在开演唱会了'];

const DANCE_LINES = ['这段编舞练了三天', '看我的滑步！', '节拍给我！', '这段是自创的'];

const SIP_LINES = [
  '咕噜……这杯珍珠加多了',
  '要不要也来一杯？',
  '吸到珍珠了！',
  '奶茶要三分糖少冰才行',
  '唔……这口有点甜',
];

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

/* ---------- 表情：常态闭眼，眨眼时才睁一下 ----------
   站立版的脸是分层的：瞳孔和闭眼弧线是两张图，叠在同一位置，
   这里只负责把 data-eyes 在 open/closed 之间翻。
   常态是「闭眼」；所谓眨眼，反而是「睁开一瞬再闭上」。
   为什么不纯用 CSS：睁眼的间隔要随机（偶尔连睁两下），
   CSS 的固定周期一眼就能看出是机器在动。 */
const headStand = document.querySelector('.rig-stand .p-head');
const BLINK_OPEN_MS = 120;      // 睁眼停留，一瞬也就 100~150ms
let eyesClosed = true;          // 常态闭嘴闭眼：初值就是闭合

function setEyes(closed) {
  if (eyesClosed === closed) return;
  eyesClosed = closed;
  if (headStand) headStand.setAttribute('data-eyes', closed ? 'closed' : 'open');
}

let blinkTimer = null;

function scheduleBlink() {
  clearTimeout(blinkTimer);
  blinkTimer = setTimeout(blinkCycle, 2400 + Math.random() * 4400);
}

function blinkCycle() {
  if (state === 'sleep') return scheduleBlink();   // 睡着就完全不睁
  const double = Math.random() < 0.18;             // 偶尔连睁两下
  setEyes(false);                                  // 睁开一瞬
  setTimeout(() => {
    if (state === 'sleep') { setEyes(true); return scheduleBlink(); }
    setEyes(true);                                 // 闭回常态
    if (!double) return scheduleBlink();
    setTimeout(() => {
      setEyes(false);
      setTimeout(() => {
        setEyes(true);
        scheduleBlink();
      }, BLINK_OPEN_MS);
    }, 160);
  }, BLINK_OPEN_MS);
}

/* ---------- 状态机 ---------- */
let state = 'idle'; // idle | sing | dance | sip | sleep
let actTimer = null;
let zzzTimer = null;
let idleLoopTimer = null;
let sipPopTimer = null;
// 这次睡着是不是「电脑没人用」自动睡的：是 → 主进程一检测到有键鼠输入就发 auto-wake 叫醒；
// 手动睡的（菜单「睡觉」/ 形态→睡姿）保持 false，行为不变，仍然要戳它才醒。
let autoSleep = false;

function clearAct() {
  clearTimeout(actTimer);
  clearTimeout(preSingTimer);          // 起唱预备还没走完就被打断：定时器和类名一起收掉
  clearTimeout(sipPopTimer);
  stopBeat();
  cancelTrans();                       // 唱/跳/喝/睡打断过渡时把逐帧层收掉
  stage.classList.remove('singing', 'dancing', 'acting', 'pre-sing', 'sip-pop');
}

function enterIdle(quiet) {
  clearAct();
  clearInterval(zzzTimer);
  zzzLayer.textContent = '';           // 醒来把还在飘的 z 收掉，免得跟着换形态跑到右侧
  state = 'idle';
  restoreForm();                       // 唱完/跳完/醒来 → 回到用户选定的形态（睡姿→baseForm 会走逐帧）
  if (!quiet) return;
}

function enterSing(duration = 11000) {
  clearAct();
  state = 'sing';
  // 站立/坐姿形态都没有话筒层，唱歌时临时换成拿话筒版（唱完 enterIdle 会换回来）；
  // 正常路径 beginSing 已经静默切好了，这里 f===curForm 直接返回，只是兜底
  if (baseForm === 'stand' || baseForm === 'sit') setForm('mic');
  stage.classList.add('singing', 'acting');
  setEyes(true);                       // 唱的时候也是常态闭眼（嘴由 CSS 跟着拍子张合）
  startBeat((i) => {
    spawnRing();
    if (i % 2 === 0) spawnNote(1.1);
  });
  sayKaraoke(pick(SING_LINES).replace(/♪/g, ' ♪ '));
  actTimer = setTimeout(() => enterIdle(true), duration);
}

/* 起唱入口（双击 / 单击随机到唱歌 / 托盘「唱歌」都走这里）。
   - 站立、坐姿没有话筒层：切到拿话筒版走逐帧过渡
       stand→mic  = trans_sing 倒放（举话筒）
       sit→mic    = trans_sit 正放（站起） + trans_sing 倒放（举话筒）
     过渡期间 .sway 藏掉，底层先静默切到 mic；帧播完回调 enterSing 直接开唱。
     末帧 t00 画的就是起唱姿势（≈ sing-step 0%），所以不再需要 0.18s 预备动作。
   - 本来就拿着话筒（baseForm='mic'）：不换形态，走原来的路径（0.18s 预备动作）。
   withPre=true：没有逐帧过渡可播时（本来就拿着话筒）先跑 0.18s 预备动作，
     把待机相位收进唱歌起点，这也算一段过渡（返回 true）。
   返回 true 表示正在播过渡/预备动作（此时还没进 singing，节拍由回调接上）。 */
function beginSing(duration, withPre) {
  const from = curForm;
  if (from === 'stand' || from === 'sit') {
    setForm('mic', true);                           // 底层先静默切到拿话筒版
    if (playTrans(from, 'mic', () => enterSing(duration))) return true;
    flashForm();                                    // 兜底：过渡帧缺失时闪切
    if (withPre) runPreSing(duration); else enterSing(duration);
    return false;
  }
  if (withPre) { runPreSing(duration); return true; }
  enterSing(duration);
  return false;
}

/* 0.18s 预备动作：把待机相位收进唱歌起点后再开节拍（只在不用过渡时用） */
function runPreSing(duration) {
  stage.classList.add('pre-sing');
  clearTimeout(preSingTimer);
  preSingTimer = setTimeout(() => {
    preSingTimer = null;
    enterSing(duration);
  }, PRE_SING_MS);
}

/* 双击随机到「唱歌」时的起唱入口（另一个分支是 startSip 喝奶茶，见 startDoubleAct）：
   先跑 0.18s 的预备动作，再进唱歌节拍。
   为什么需要它：CSS 换类名时 animation 会把相位重置到 0%，待机和唱歌用的是
   同名控件的不同关键帧（尾巴 3.8s→1.56s、手臂 3.5°→4°），直接切会让各
   部件在一帧之内各自弹回起点，尾巴最多跳 8°。预备动作把它们统一收进
   "唱歌起点"（见 style.css 的 pre-sing-*），切换就连续了。
   站立/坐姿起唱改走逐帧过渡（beginSing），下面这段只在本来就拿着话筒时生效。 */
const PRE_SING_MS = 180;
let preSingTimer = null;

function startSinging() {
  if (state === 'sleep') { wakeThen(() => startSinging(), true); return; }
  if (transPlaying) return;         // 正在换形态/起身：不打断过渡，等播完再唱
  wake(true);
  clearTimeout(bubbleTimer);        // 收掉单击时冒出来的那句话，别和歌词打架
  bubble.classList.remove('show');
  clearAct();                       // 停掉跳舞/上段唱歌、清掉 singing·acting（连同未跑完的预备动作）
  beginSing(11000 + Math.random() * 4000, true);
}

/* ---------- 坐下喝奶茶 ----------
   双击随机到的另一件事（与「唱一段」二选一）：从当前形态坐下，抱着奶茶喝一阵，
   到点自动起身回到 baseForm。画面直接复用「坐姿·喝奶茶」形态 rig-sit
   （自带 7.2s 一轮的吸管循环动画），不新增图层，只是把它临时借作动作状态 state='sip'：
   - 站立 → 坐姿：trans_sit 倒放（t17=站立 … t00=坐姿，18 帧 × 60ms，约 1.1s）；
     拿话筒 → 坐姿：经站立中转（收话筒 9 帧 + 坐下 18 帧 = 27 帧）；
     本来就坐着（baseForm='sit'）：不换形态，直接开始喝。
   - 过渡播完回调 enterSip：先立刻嗦一口（sip-pop 单次动画），说一句 SIP_LINES，
     之后交给 sit-sip 循环；到点 enterIdle → restoreForm 逐帧站起回到 baseForm。 */
function sipPop() {
  stage.classList.remove('sip-pop');
  void stage.offsetWidth;               // 重启动画（连续戳也能每次都重新嗦一口）
  stage.classList.add('sip-pop');
  clearTimeout(sipPopTimer);
  sipPopTimer = setTimeout(() => stage.classList.remove('sip-pop'), 950);
}

function enterSip(duration = 10000) {
  clearAct();
  state = 'sip';
  sipPop();
  say(pick(SIP_LINES), 2600);
  actTimer = setTimeout(() => enterIdle(true), duration);   // 喝完 → restoreForm 逐帧站起
}

/* 起喝奶茶入口：返回 true 表示正在播坐下过渡（此时还没进 sip，喝完计时由回调接上） */
function beginSip(duration) {
  const from = curForm;
  if (from !== 'sit') {
    setForm('sit', true);               // 底层先静默切到坐姿，逐帧过渡盖住这一刀
    if (playTrans(from, 'sit', () => enterSip(duration))) return true;
    flashForm();                        // 兜底：过渡帧缺失时闪切
  }
  enterSip(duration);
  return false;
}

/* 双击随机到「喝奶茶」：收气泡 → 从当前形态坐下喝 8~12s → 自己起身回 baseForm */
function startSip(duration) {
  if (state === 'sleep') { wakeThen(() => startSip(duration), true); return; }
  if (transPlaying) return;             // 正在换形态/起身：不打断过渡
  wake(true);
  clearTimeout(bubbleTimer);            // 收掉单击时冒出来的那句话，别和喝奶茶台词打架
  bubble.classList.remove('show');
  clearAct();
  beginSip(duration || 8000 + Math.random() * 4000);
}

/* 双击：唱歌 / 喝奶茶 各一半概率，随机出一件 */
function startDoubleAct() {
  if (state === 'sleep') { wakeThen(() => startDoubleAct(), true); return; }
  if (transPlaying) return;             // 换形态过渡中不打断
  if (Math.random() < 0.5) startSinging();
  else startSip();
}

function enterDance(duration = BEAT * 16) {
  if (state === 'sleep') { wakeThen(() => enterDance(duration), true); return; }
  clearAct();
  state = 'dance';
  // 跳舞要用的形态：长期拿话筒就拿着话筒跳；坐姿没法踏步，临时换成站立版；
  // 从当前画面形态到目标形态一律走逐帧过渡（唱完收话筒 mic→stand、坐姿站起 sit→stand…）
  const from = curForm;
  const target = baseForm === 'sit' ? 'stand' : baseForm;
  if (target !== from) {
    setForm(target, true);
    if (!playTrans(from, target)) flashForm();   // 兜底：没有过渡帧时闪切
  }
  stage.classList.add('dancing', 'acting');
  startBeat((i) => {
    spawnFootRing();
    if (i % 4 === 0 || i % 4 === 1) spawnNote(1.25);
  });
  actTimer = setTimeout(() => enterIdle(true), duration);
}

/* ---------- 睡眠 ----------
   躺下睡觉是一个真正的形态 rig-sleep（assets/forms/sleep，泡泡呼吸循环）。
   状态 state='sleep' 时画面一定是睡姿（curForm='sleep'）；baseForm 仍记着
   用户原来的形态，醒来时 restoreForm 逐帧（或闪切）换回去。
   什么时候睡：
     · 自动：主进程每秒问一次系统「键鼠空闲了多久」（powerMonitor.getSystemIdleTime），
       满 1 分钟没动键鼠 → 发 'auto-sleep'，这里 enterSleep() 并记 autoSleep=true；
       之后一直睡着，直到系统空闲时间归零（用户重新动键鼠）→ 'auto-wake' → wake()。
       计时完全看操作系统级的键鼠输入，不看有没有碰桌宠：人在电脑前干活它就不睡。
     · 手动：菜单「睡觉 / 叫醒」、菜单「形态→睡姿」也走这里，autoSleep=false，
       不会被键鼠输入叫醒（否则刚点完菜单鼠标一动就醒了）。
   从菜单直接选「睡姿」时 baseForm='sleep'，被戳醒后长期形态改回站立。 */
function startSleepTimers(withSay) {
  clearInterval(zzzTimer);
  state = 'sleep';
  zzzTimer = setInterval(spawnZzz, 1200);
  if (withSay) say('Zzz…', 2400);
}

function enterSleep() {
  if (state === 'sleep') return;
  clearAct();                          // 停掉唱/跳、收掉未播完的过渡
  const from = curForm;
  startSleepTimers(true);
  setEyes(true);                       // 睡着不眨眼
  if (from === 'sleep') return;
  setForm('sleep', true);              // 底层先静默切到睡姿，逐帧过渡盖住这一刀
  if (!playTrans(from, 'sleep')) flashForm();  // 拿话筒 → 睡 经站中转
}

function wake(quiet = false) {
  if (state !== 'sleep') return;
  autoSleep = false;
  if (baseForm === 'sleep') {
    // 从菜单选的「睡姿」被叫醒：起身后长期形态回到站立，并让主进程记住（菜单勾选跟着走）
    baseForm = 'stand';
    if (window.pet.rememberForm) window.pet.rememberForm('stand');
  }
  enterIdle(true);                     // 内部 clearAct + restoreForm：睡姿 → baseForm
  if (!quiet) say(pick(WAKE_LINES));
}

/* 睡着时被托盘/双击叫去做别的事：先播完醒来的逐帧过渡（睡→baseForm），
   再在回调里执行动作（唱歌/跳舞/喝奶茶），避免刚起一半就被新动作 clearAct 掐断
   造成从睡姿硬切。没在睡就直接执行。 */
function wakeThen(act, quiet = true) {
  if (state !== 'sleep') { act(); return; }
  wake(quiet);
  if (transPlaying) {
    const prev = transOnDone;
    transOnDone = () => { if (prev) prev(); act(); };
  } else {
    act();
  }
}

/* 自动犯困不在这里计时：睡眠由主进程按系统级键鼠空闲 1 分钟触发（见 main.js startIdleWatch
   与文件末尾 onCmd 的 auto-sleep / auto-wake）。原来「100s 没碰桌宠就睡」的定时器已删除，
   否则用户一直在用电脑、只是没戳它，也会被它睡着。 */

/* 待机时自己找事做：隔一阵随机唱一段或跳一段。
   firstDelay 用于开机后的第一段"静默期"——刚启动先安静地站着待机，
   不要一开机十几秒就开始唱歌。 */
function scheduleIdleAct(firstDelay) {
  clearTimeout(idleLoopTimer);
  const wait = firstDelay || (14000 + Math.random() * 22000);
  idleLoopTimer = setTimeout(() => {
    if (state === 'idle' && !stage.classList.contains('dragging')
        && !stage.classList.contains('pre-sing') && !transPlaying) {
      if (baseForm === 'sit') {
        // 坐姿形态：不打断喝奶茶，只偶尔自言自语一句
        if (!bubble.classList.contains('show')) say(pick(IDLE_LINES), 3400);
      } else if (Math.random() < 0.55) beginSing(9000 + Math.random() * 6000, true);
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
  if (transPlaying) return;            // 变形过程中不打断
  wake();
  if (transPlaying) return;            // 刚被叫醒，正在起身/恢复形态：这一下只负责唤醒
  if (baseForm === 'sit' || state === 'sip') {
    // 坐姿喝奶茶（长期坐姿，或双击随机到了喝奶茶）：戳一下就是"嗦一口"，不切唱歌/跳舞
    sipPop();
    say(pick(SIP_LINES), 2400);
    return;
  }
  const r = Math.random();
  if (state === 'sing' || state === 'dance') {
    say(pick(SING_LINES));
    spawnNote(1.3);
    return;
  }
  if (r < 0.3) {
    // 起唱：站立/坐姿先播举话筒的逐帧过渡，拿话筒形态先跑 0.18s 预备动作；
    // 两种都算过渡进行中（返回 true），期间不叠 jump
    if (!beginSing(9000 + Math.random() * 5000, true)) jump();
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
function sendHover(over) {
  if (over === hovering) return;
  hovering = over;
  window.pet.hover(over);
  document.body.style.cursor = over ? 'grab' : 'default';
}

/* 命中判定以主进程的像素检测为准（本机 forward:true 不转发 mousemove，
   所以只有在窗口已经接管鼠标时这里才会收到事件）。这里的结果只作为
   "光标确实在角色上"的佐证下发给主进程，用来延长接管宽限期。 */
function updateHover(x, y) {
  if (downAt) return; // 拖动过程中不切换穿透，否则会丢 mouseup
  sendHover(isOverPet(x, y));
}

let lastMouse = { x: 0, y: 0 };
document.addEventListener('mousemove', (e) => {
  lastMouse = { x: e.clientX, y: e.clientY };
  updateHover(e.clientX, e.clientY);
});
document.addEventListener('mouseleave', () => {
  if (downAt) return;
  sendHover(false);
});

/* ---------- 拖拽 / 点击 ----------
   位移由渲染层算：按下时记下光标的 screenX/Y（CSS 像素，等于 DIP），
   之后每帧把 screenX/Y 的绝对差发给主进程，主进程加到起始窗口位置上。
   用绝对差而不是"累加 clientX 增量"：窗口自己在动，clientX 的增量会
   被抵消，累加式拖动会越拖越滞后，这里不会。 */
let downAt = null;
let moved = false;
let dragging = false;
let lastTapAt = 0;
let accX = 0;
let accY = 0;
let moveRaf = 0;

petImg.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  wake();
  downAt = { t: Date.now(), sx: e.screenX, sy: e.screenY };
  accX = 0;
  accY = 0;
  moved = false;
  dragging = true;
  try { petImg.setPointerCapture(e.pointerId); } catch (_) {}
  window.pet.dragStart();
  document.body.style.cursor = 'grabbing';
});

function flushMove() {
  moveRaf = 0;
  if (!downAt) return;
  window.pet.dragMove(accX, accY);
}

document.addEventListener('pointermove', (e) => {
  lastMouse = { x: e.clientX, y: e.clientY };
  if (!downAt) {
    updateHover(e.clientX, e.clientY);
    return;
  }
  if (e.buttons === 0) {        // 漏掉了 pointerup 也能收尾，不会一直黏着鼠标
    endDrag(true);
    return;
  }
  // 用 screenX/Y 的绝对差：它直接反映光标在屏幕上的位移，
  // 不会被"窗口自己也在动"抵消掉（用 clientX 累加会越拖越滞后）
  accX = e.screenX - downAt.sx;
  accY = e.screenY - downAt.sy;
  if (!moveRaf) moveRaf = requestAnimationFrame(flushMove);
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
  if (moveRaf) { cancelAnimationFrame(moveRaf); moveRaf = 0; }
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
      startDoubleAct();          // 双击 = 随机「唱一段」或「坐下喝奶茶」
    } else {
      lastTapAt = now;
      onTap();
    }
  }
}

// 兜底：pointerup / mouseup / 失焦，任何一个到都能结束拖动。
// 注意不要监听 pointercancel：移动窗口时系统偶尔发它，会把手里的拖动直接掐断。
window.addEventListener('pointerup', () => endDrag(true));
window.addEventListener('mouseup', () => endDrag(true));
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

/* ---------- 形态状态 ----------
   形态：'stand' 站立（默认） / 'mic' 拿话筒 / 'sit' 坐姿喝奶茶 / 'sleep' 睡姿躺下睡觉。
   baseForm 是用户选定的"长期形态"（菜单切换 / 配置文件）；
   curForm 是当前实际显示的那套。两者的差别来自动作与睡眠：
   - 唱歌：站立/坐姿图层里没有话筒，唱的时候临时换成拿话筒版，唱完换回（enterSing / restoreForm）；
   - 跳舞：坐姿没法踏步，临时换成站立版；
   - 睡觉：不论当前形态，睡着时画面统一是睡姿 rig-sleep（curForm='sleep'），
     醒来 restoreForm 再换回 baseForm；若用户就是从菜单选的「睡姿」，醒来后长期形态改回站立。 */
let baseForm = 'stand';
let curForm = 'stand';
let swapTimer = null;

/* ---------- 逐帧过渡 ----------
   trans_sit  ：坐↔站 18 帧，t00=坐姿、t17=站立（素材顺序 = 坐→站）
   trans_sleep：睡↔站 19 帧，t00=刚醒趴睡、t18=站立（素材顺序 = 睡→站）
   trans_sing ：拿话筒↔站 9 帧，t00=拿话筒唱歌姿势、t08=站立（素材顺序 = 拿着话筒→放下）
   三组都是「非站立 → 站立」正放、反过来倒放。
   其余没有直拍素材的组合都经站台中转：先 from→站立，再从站立→to
   （坐↔睡、坐↔拿话筒、睡↔拿话筒）。各段的站立衔接帧都是站立原地，能无缝接上。
   过渡期间 .sway 藏掉，只显示 #trans 里的整帧图；播完收起并露出目标形态（已先静默切好）。
   所有形态/动作状态切换（包括唱歌/跳舞/喝奶茶途中从菜单换形态、睡梦中被叫去做动作、
   过渡中途换目标）都拼出完整帧序列；只有过渡素材缺失的兜底才闪切（form-swap）。 */
const TRANS_SRC = {
  sit:   { ms: 60, frames: Array.from({ length: 18 }, (_, i) => 'assets/forms/trans_sit/t' + String(i).padStart(2, '0') + '.png') },
  sleep: { ms: 60, frames: Array.from({ length: 19 }, (_, i) => 'assets/forms/trans_sleep/t' + String(i).padStart(2, '0') + '.png') },
  sing:  { ms: 70, frames: Array.from({ length: 9 }, (_, i) => 'assets/forms/trans_sing/t' + String(i).padStart(2, '0') + '.png') },
};
/* 可直接播放的两端组合：[素材来源, 是否正放（非站立→站立）] */
const TRANS_DIRECT = {
  'sit>stand': ['sit', true],
  'stand>sit': ['sit', false],
  'sleep>stand': ['sleep', true],
  'stand>sleep': ['sleep', false],
  'mic>stand': ['sing', true],        // 唱完收话筒：举着话筒 → 放下 → 站立
  'stand>mic': ['sing', false],       // 起唱举话筒：站立 → 举话筒（倒放）
};
let transTimer = null;
let transPlaying = false;
let transList = [];                    // 本次要播的帧列表 [{ src, ms }]
let transIdx = 0;
let transOnDone = null;                // 播完后的回调（如起唱：帧收话筒 → 直接开唱）

function preloadTrans() {
  Object.values(TRANS_SRC).forEach((set) => set.frames.forEach((src) => {
    const im = new Image();
    im.src = src;
    if (im.decode) im.decode().catch(() => {});
  }));
}

/* 从视觉形态 from 到 to 的整条帧序列；没有可用素材返回 null（调用方改走闪切） */
function transFrames(from, to) {
  if (from === to) return null;
  const d = TRANS_DIRECT[from + '>' + to];
  if (d) {
    const set = TRANS_SRC[d[0]];
    const list = set.frames.map((src) => ({ src, ms: set.ms }));
    return d[1] ? list : list.reverse();
  }
  // 没有直拍素材：经「站立原地」中转（坐↔睡、坐↔拿话筒、睡↔拿话筒）
  if (from !== 'stand' && to !== 'stand') {
    const a = transFrames(from, 'stand');
    const b = transFrames('stand', to);
    if (a && b) return a.concat(b);
  }
  return null;
}

function showTransFrame() {
  const src = transList[transIdx].src;
  if (transImg.getAttribute('src') !== src) transImg.src = src;
}

function cancelTrans() {
  if (!transTimer && !transPlaying) return;
  clearTimeout(transTimer);
  transTimer = null;
  transPlaying = false;
  transList = [];
  transIdx = 0;
  transOnDone = null;
  stage.classList.remove('transitioning');
}

/* 播一段过渡。onDone（可选）：整条序列播完、逐帧层收起之后调用。
   被 clearAct / setForm 等中途打断时不会调用（cancelTrans 清掉回调）。 */
function playTrans(from, to, onDone) {
  const list = transFrames(from, to);
  if (!list) return false;
  cancelTrans();
  transList = list;
  transIdx = 0;
  transOnDone = typeof onDone === 'function' ? onDone : null;
  transPlaying = true;
  stage.classList.add('transitioning');
  showTransFrame();
  const tick = () => {
    transIdx++;
    if (transIdx >= transList.length) {
      const cb = transOnDone;
      cancelTrans();
      if (cb) cb();
      return;
    }
    showTransFrame();
    transTimer = setTimeout(tick, transList[transIdx].ms);
  };
  transTimer = setTimeout(tick, transList[0].ms);
  return true;
}

/* 换形态的闪切（0.15s 白闪遮住硬跳，见 style.css form-swap） */
function flashForm() {
  stage.classList.remove('form-swap');
  void stage.offsetWidth;                 // 重启动画
  stage.classList.add('form-swap');
  clearTimeout(swapTimer);
  swapTimer = setTimeout(() => stage.classList.remove('form-swap'), 170);
}

function setForm(f, silent) {
  if (transPlaying) cancelTrans();        // 过渡中别的流程直接换形态 → 立刻收掉逐帧层
  if (f === curForm) return;
  curForm = f;
  stage.classList.toggle('form-stand', f === 'stand');
  stage.classList.toggle('form-sit', f === 'sit');
  stage.classList.toggle('form-sleep', f === 'sleep');
  if (silent) return;
  // 几套图层是不同的画法，直接切是硬跳；闪一下（0.15s）盖住这一刀
  flashForm();
}

function restoreForm() {
  if (curForm === baseForm) return;
  const from = curForm;
  setForm(baseForm, true);                // 底层先静默切到目标形态，画面上由逐帧过渡盖住
  if (!playTrans(from, baseForm)) flashForm();
}

/* 菜单/开机时调用：同时设定"长期形态"。
   选「睡姿」= 现在就躺下睡（baseForm='sleep'，醒来时改回站立并通知主进程保存）；
   其它形态：若正在睡就先醒过来，画面从睡姿逐帧过渡（或闪切）到目标形态。 */
function applyFormClass(f, silent) {
  if (!['stand', 'mic', 'sit', 'sleep'].includes(f)) return;   // 已删除的旧形态（如 bare）直接忽略
  const prevBase = baseForm;
  const prevShown = curForm;
  const wasSleep = state === 'sleep';

  if (f === 'sleep') {
    baseForm = 'sleep';
    autoSleep = false;                     // 手动选的睡姿：不会因为动鼠标就自己醒
    if (wasSleep) return;                  // 已经在睡：不打断，只记下醒来回站立
    if (transPlaying) cancelTrans();
    enterSleep();                          // 从当前画面形态逐帧/经站台中转到睡姿
    return;
  }

  if (!wasSleep) {
    if (prevShown === f) {
      // 目标就是画面当前这套图层（也可能是唱歌/跳舞/喝奶茶临时借用的形态）：
      // 只把它登记为长期形态，不打断正在进行的动作、过渡或起唱预备。
      baseForm = f;
      return;
    }
    if (silent) { baseForm = f; setForm(f, true); return; }
    // 不管当时在唱歌、跳舞、喝奶茶、播过渡还是起唱预备，先把动作收干净再换形态，
    // 这样唱歌中（curForm='mic'）选坐姿也能按 mic→站立→坐姿 完整播过渡，不再闪切。
    clearAct();
    state = 'idle';
    baseForm = f;
    setForm(f, true);                      // 底层先静默切到目标形态，画面上由逐帧过渡盖住
    if (!playTrans(prevShown, f)) flashForm();  // 其余组合在 transFrames 里经站台中转
    return;
  }

  // 正在睡 → 先醒：停睡眠计时、收掉 zzz 和残留动作，再从睡姿逐帧到目标形态（经站台中转）
  clearInterval(zzzTimer);
  zzzLayer.textContent = '';
  autoSleep = false;
  clearAct();
  state = 'idle';
  baseForm = f;
  if (silent) { setForm(f, true); return; }
  setForm(f, true);
  if (prevShown === f) return;
  if (!playTrans(prevShown, f)) flashForm();
}

/* ---------- 启动 ---------- */
// 调试钩子（截图/调参用，不影响正常使用）
window.__petDev = {
  sing: (ms) => enterSing(ms || 20000),
  sipNow: (ms) => startSip(ms),        // 走完整链路：坐下过渡 → 喝 → 到点起身
  double: () => startDoubleAct(),      // 双击的分支选择（测试用，可直接 stub Math.random）
  dance: (ms) => enterDance(ms || 20000),
  sleep: () => enterSleep(),
  autoSleep: () => { if (state !== 'sleep') { autoSleep = true; enterSleep(); } },
  autoWake: () => { if (state === 'sleep' && autoSleep) { autoSleep = false; wake(); } },
  wake: (quiet) => wake(quiet === true),
  idle: () => enterIdle(true),
  say,
  singNow: startSinging,
  spin,
  note: spawnNote,
  ring: spawnRing,
  form: (f) => applyFormClass(f),
  trans: () => ({ playing: transPlaying, idx: transIdx, seq: transList.map((f) => f.src), ms: transList.map((f) => f.ms), cls: stage.className }),
  info: () => ({ state, baseForm, curForm, autoSleep, trans: transPlaying, cls: stage.className }),
  tap: () => onTap(),
  eyes: (s) => setEyes(s === 'closed'),
  blink: () => { setEyes(false); setTimeout(() => setEyes(true), BLINK_OPEN_MS); },
};

(async function boot() {
  const cfg = await window.pet.init();
  setScale(cfg.scale || 1);
  preloadTrans();                          // 预载过渡帧，切换时第一帧不闪空白
  const startForm = cfg.form || 'stand';

  if (startForm === 'sleep') {
    // 开机就是「睡姿」：静默躺好直接进入睡眠状态，不播过渡、不打招呼，点一下才醒
    baseForm = 'sleep';
    setForm('sleep', true);
    startSleepTimers(false);
  } else {
    applyFormClass(startForm, true);       // 开机按配置的形态显示（silent：启动时不闪）
    enterIdle(true);                       // 启动即待机：不唱不跳
    setTimeout(() => say(greetLine(), 4200), 900);
  }
  setEyes(true);                           // 常态闭眼
  scheduleBlink();                         // 开始随机「睁一下」（睡着时不睁）
  scheduleIdleAct(60000 + Math.random() * 30000);  // 先安静 60~90s 再考虑自己找事做

  // 偶尔自言自语
  setInterval(() => {
    if (state === 'idle' && !bubble.classList.contains('show') && Math.random() < 0.5) {
      const line = pick(IDLE_LINES);
      // 句子越长留得越久，免得没看完就消失
      say(line, Math.max(3200, 2000 + [...line].length * 130));
    }
  }, 7 * 60 * 1000);

  window.pet.onCmd((cmd) => {
    if (cmd === 'sing') {
      startSinging();                      // 坐着先站起/站着先举话筒逐帧过渡；睡着先起身再唱
    } else if (cmd === 'dance') {
      if (state === 'sleep') wakeThen(() => { enterDance(BEAT * 16); say(pick(DANCE_LINES), 2600); }, true);
      else { wake(); enterDance(BEAT * 16); say(pick(DANCE_LINES), 2600); }
    } else if (cmd === 'speak') {
      wake();
      say(pick([...CLICK_LINES, ...SING_LINES]));
    } else if (cmd === 'sleep') {
      if (state === 'sleep') wake();
      else { autoSleep = false; enterSleep(); }
    } else if (cmd === 'auto-sleep') {
      // 主进程：系统键鼠已空闲 1 分钟 → 自动躺下睡。已经睡着（含手动睡的）就不动它
      if (state === 'sleep') { if (window.pet.log) window.pet.log('auto-sleep ignored: already sleeping, auto=' + autoSleep); return; }
      autoSleep = true;
      enterSleep();
      if (window.pet.log) window.pet.log('auto-sleep → state=' + state + ' cur=' + curForm + ' base=' + baseForm);
    } else if (cmd === 'auto-wake') {
      // 主进程：用户重新开始用电脑（键鼠有输入）→ 只叫醒自动睡着的；手动睡的保持睡
      if (state !== 'sleep' || !autoSleep) return;
      autoSleep = false;
      wake();
      if (window.pet.log) window.pet.log('auto-wake → state=' + state + ' cur=' + curForm + ' base=' + baseForm + ' trans=' + transPlaying);
    } else if (cmd.startsWith('form:')) {
      applyFormClass(cmd.slice(5));
    }
  });
})();
