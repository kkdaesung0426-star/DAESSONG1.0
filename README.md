# DAESSONG 1.0 · 桌面宠物（唱歌的小老虎）

一套完整、可直接拷到新 Windows 电脑上离线运行的 DAESSONG 桌宠工程包：包含可运行程序、内嵌 Electron 运行时、全部手绘素材与原始素材、素材制作/修复脚本、离屏测试脚本、过程预览图与开发记录。

- 打包日期：2026-12-16
- 适用系统：Windows 10 / 11（64 位）
- 运行方式：
  - **离线完整包**（本文件夹完整拷贝）：内置 Electron 45 运行时（`node_modules/`，约 370 MB），**无需安装 Node.js、npm、Python**，双击 `启动DAESSONG.bat` 即可；
  - **GitHub 仓库源码**：`node_modules/` 体积过大（其中 `electron.exe` 单文件约 250 MB，超过 GitHub 单文件 100 MB 限制）所以不入库，克隆后需要 Node.js 18+ 执行 `npm install` 再运行（详见下方「获取方式」）。
- 文件夹总大小：约 400 MB（其中 `node_modules` 约 370 MB，源码与素材约 30 MB）

---

## 获取方式

### 方式 A：从 GitHub 克隆源码运行

```bash
git clone https://github.com/kkdaesung0426-star/DAESSONG1.0.git
cd DAESSONG
npm install        # 自动下载 Electron 运行时（国内网络可先设置镜像，见下）
npm start          # 或 npm start 等同 electron .
```

- 国内网络下载 Electron 较慢时，可先执行：`npm config set electron_mirror https://npmmirror.com/mirrors/electron/` 再 `npm install`。
- 也可以克隆后把本机离线包里的整个 `node_modules/` 拷进仓库目录，直接双击 `启动DAESSONG.bat`。
- 想下载「免安装 Node 的完整离线包」，可在仓库的 **Releases** 页面下载 `DAESSONG1.0-win-x64.zip`（若已发布）。

### 方式 B：离线完整包（拷贝整个文件夹）

把整个 `DAESSONG1.0` 文件夹复制到新电脑任意位置，双击 `启动DAESSONG.bat` 即可，无需联网、无需安装任何运行环境。

---

## 一、在新电脑上使用

1. 把整个 `DAESSONG1.0` 文件夹复制到新电脑的任意位置（路径可以含中文，但**不要只拷其中某几个文件**，`node_modules`、`assets` 必须和 `main.js` 保持相对位置）。
2. 双击 **`启动DAESSONG.bat`** 即可启动桌宠（默认出现在屏幕右下角，站立形态）。
3. （可选）双击 **`创建桌面快捷方式.bat`**，会在当前用户桌面生成带图标的 `DAESSONG` 快捷方式；以后双击快捷方式即可启动。
4. 首次运行如果 Windows 弹出「已保护你的电脑 / 未知发布者」（Electron 未做商业代码签名，属正常现象），点「更多信息」→「仍要运行」。

> 提示：如果旧位置的桌宠还在运行，直接启动新文件夹的副本不会出现第二只——程序是单实例的，会直接唤起已运行的那只。请先在托盘图标菜单里「退出」旧实例，再启动新位置的副本。

### 基本操作

| 操作 | 效果 |
| --- | --- |
| 左键单击角色 | 随机互动：起唱一段 / 跳一段 / 跳一下 / 说一句话；坐姿时是「嗦一口奶茶」；正在唱歌跳舞时会冒音符/台词 |
| 左键双击角色 | 随机「唱一段」或「坐下喝奶茶」（各一半概率，带完整逐帧过渡） |
| 按住拖动 | 移动桌宠位置，自动限制在屏幕工作区内，并记住落点 |
| 右键角色 | 弹出菜单：唱一首 / 跳一段 / 说句话 / 睡觉·叫醒 / 形态（拿话筒·站立·坐姿·睡姿）/ 大小（小·中·大）/ 总在最前 / 透明处鼠标穿透 / 隐藏 / 退出 |
| 左键单击托盘图标 | 显示 / 隐藏桌宠 |
| 右键托盘图标 | 同右键菜单；隐藏后可从托盘叫回 |

### 形态与状态

- 四种形态：**拿话筒（mic）**、**站立（stand，默认）**、**坐姿喝奶茶（sit）**、**睡姿（sleep）**。
- 唱歌、跳舞、喝奶茶、睡觉、形态切换、睡中被叫去做动作等**所有状态切换都有逐帧过渡动画**；没有直达素材的组合会先经「站立」中转，不会硬切闪帧。
- 唱歌、跳舞、起立、入睡等动作结束后会回到当前基础形态；**键鼠整机空闲约 60 秒**自动躺下睡觉，重新动键鼠会自动醒来（手动让它睡的不受自动唤醒影响）。安静 60~90 秒后还会随机自己唱一段或跳一段。
- 角色透明区域鼠标穿透，只有角色实体像素（含气泡）可点；可在托盘菜单关闭「透明处鼠标穿透」。

### 配置与存档

- 配置保存在 `%APPDATA%\desktop-pet-singing-tiger\pet-config.json`（窗口位置、大小、形态、置顶、穿透等），**不随本文件夹移动**；新电脑首次运行会自动生成默认配置。
- 想恢复出厂状态：先从托盘菜单「退出」桌宠，删除上面这个 `pet-config.json`，再重新启动。
- 可选环境变量：
  - `PET_SLEEP_IDLE_SEC`：自动睡眠的空闲秒数（默认 60）。例：`set PET_SLEEP_IDLE_SEC=300` 后再启动。
  - `PET_DEBUG=1`：向 `%TEMP%\pet-debug.log` 写调试日志。
  - `PET_SHOT=<png路径>`、`PET_STATE=sing|dance|sleep|...`：截图调试后退出（开发用）。
- 注意：如果系统环境变量里存在 `ELECTRON_RUN_AS_NODE=1`（部分开发机有），直接运行 `electron.exe` 会退化成 Node 而不弹窗；`启动DAESSONG.bat` 已自动清掉该变量，请优先用 bat 启动。

---

## 二、文件夹结构

```
DAESSONG1.0/
├─ 启动DAESSONG.bat          双击启动桌宠（自动清除 ELECTRON_RUN_AS_NODE）
├─ 创建桌面快捷方式.bat        在桌面生成 DAESSONG.lnk（指向本文件夹，可移动后重建）
├─ README.md                 本说明
├─ package.json              应用元信息（name=desktop-pet-singing-tiger 同时决定配置目录，勿改）
├─ index.html                页面结构：四种形态的图层 DOM、过渡帧容器、气泡
├─ main.js                   主进程：透明无边框窗口、托盘、菜单、配置、拖拽、穿透命中、空闲睡眠
├─ preload.js                预加载脚本：安全桥接 IPC
├─ renderer.js               渲染层：状态机、逐帧过渡编排、动作/节拍、气泡、点击/拖拽
├─ style.css                 全部关键帧动画、旋转轴心、图层 z-index、形态切换样式
│
├─ assets/                   运行素材（全部被程序直接引用）
│  ├─ icon.ico / icon.png    应用图标（托盘、快捷方式）
│  ├─ tray.png               托盘图标
│  ├─ pet.png / char.png / body.png / stage.png   最初抠图与拆层过程的中间素材
│  ├─ char_union.png         所有形态+过渡帧的轮廓并集（点击热区蒙版来源）
│  ├─ hitmask.js / hitmask.json   80×102 像素命中网格
│  ├─ parts/                 拿话筒版分层部件（手绘原始层，10 张）
│  ├─ parts_raw/             拿话筒版拆分原始文件副本（01_body … 10_tail）
│  ├─ forms/
│  │  ├─ stand/              站立版分层部件（含 00_shoulder_cap.png 肩部补缝层、10_sash.png）
│  │  ├─ stand_raw/          站立版用户手绘原始层
│  │  ├─ milktea/            坐姿喝奶茶形态素材
│  │  ├─ milktea_raw/        坐姿喝奶茶用户手绘原始层
│  │  ├─ sleep/              睡姿循环帧（s00~s02）
│  │  ├─ sleep_raw/          睡姿用户手绘原始帧（30 张原始序列）
│  │  ├─ trans_sing/         起唱/收话筒过渡帧 9 张（拿话筒 ↔ 站立）
│  │  ├─ sing_raw/           过渡动画—唱歌原始帧副本
│  │  ├─ trans_sit/          站起/坐下过渡帧 18 张
│  │  ├─ trans_sit_raw/      过渡动画—喝奶茶原始帧副本
│  │  ├─ trans_sleep/        醒来/躺下过渡帧 19 张
│  │  └─ trans_sleep_raw/    过渡动画—睡觉平移前的过渡帧留档
│  └─ _archive/              历史版本备份（旧描边、旧补缝层、旧脸部、单层实验版等）
│
├─ node_modules/             内置 Electron 45 运行时（electron.exe 及依赖），勿删
├─ 原始素材/                  用户提供的 7 组原始素材，原样保留：
│  ├─ 图层—唱歌/ 图层—喝奶茶/ 图层—头部拆分/ 图层—站立/
│  └─ 过渡动画—唱歌/ 过渡动画—喝奶茶/ 过渡动画—睡觉/
│
├─ scripts/                  素材制作 / 修复 / 预览生成脚本（Python）
├─ tests/                    离屏渲染测试、抓帧与鼠标自动化脚本（Electron / Python）
├─ previews/                 制作过程交付的对比图与过渡预览 GIF
├─ docs/                     项目制作记忆与完整开发日志
└─ _archive/                 早期实验文件留档（sleep_try、旧尾巴/斜带等）
```

---

## 三、制作脚本（scripts/）

除特别说明外，都是 **在项目根目录下运行**（例如 `python scripts/make_union.py`），需要 Python 3 + Pillow + numpy。这些脚本是**素材再生成/修复工具**，日常使用桌宠不需要运行它们。

| 脚本 | 用途 |
| --- | --- |
| `prep_assets.py` | 最早一步：清理抠图结果（去淡黄光锥、裁切留白），产出 `assets/pet.png` 等；其中原始输入文件名是当时上传的临时文件，仅作历史记录 |
| `split_layers.py` | 把 `pet.png` 用颜色分离拆成角色层 `body.png` 与舞台层 `stage.png`（早期舞台版，现版本已不使用舞台） |
| `make_char.py` | 从 `body.png` 去掉圆盘舞台残余，生成纯角色 `char.png` |
| `prep_sleep.py` | 从 `原始素材/过渡动画—睡觉` 的 30 张原始帧整理出睡姿循环帧与 19 帧醒来过渡，并统一对齐地面线 y=443 |
| `align_ground.py` | 把坐姿喝奶茶过渡帧统一平移到站立脚底地面线 y=443 |
| `prep_sing.py` | 从 `原始素材/过渡动画—唱歌` 的 9 张原始帧整理起唱/收话筒过渡，对齐地面线，并给缺斜带的帧补细斜带 |
| `thin_sash.py` | 把站立版斜带 `10_sash.png` 收细到与手绘过渡帧一致的厚度 |
| `fix_outline.py` | v37 的描边统一脚本（历史）；现各分层已还原手绘原始层，本脚本当前无实际作用 |
| `restore_parts_raw.py` | 把拿话筒版分层还原成手绘原始层（去掉早期膨胀环） |
| `restore_stand_raw.py` | 把站立版分层还原成手绘原始层（去掉早期膨胀环） |
| `make_shoulder_cap.py` | 生成站立版 19px 肩部补缝层 `assets/forms/stand/00_shoulder_cap.png`（只补拆层切掉的共用黑线） |
| `make_union.py` | 重建所有形态+过渡帧的轮廓并集 `assets/char_union.png` |
| `make_hitmask.py` | 由 `char_union.png` 重新生成点击命中网格 `assets/hitmask.js` / `hitmask.json` |
| `make_ground_preview.py` | 生成「坐下喝奶茶」落地修复预览（GIF、18 帧拼图、前后对比） |
| `make_sing_preview.py` | 生成唱歌过渡预览（GIF、9 帧拼图、首末帧对接对比）；层序为当时版本，仅影响预览效果 |
| `make_sleep_preview.py` | 生成睡觉过渡与睡姿预览（GIF、19 帧拼图、对比图） |
| `make_shortcut.py` | 在桌面创建 `DAESSONG.lnk`（只用 Windows 自带 PowerShell，无第三方依赖；与 `创建桌面快捷方式.bat` 等价） |

> 改动素材后记得依次执行 `python scripts/make_union.py`、`python scripts/make_hitmask.py`，再重启桌宠。

## 四、测试脚本（tests/）

全部是从项目根目录启动的**离屏**回归脚本，不会弹出可见窗口，也不会改动正在运行的桌宠配置。

- 运行方式（在 `DAESSONG1.0` 根目录）：
  - Git Bash：`env -u ELECTRON_RUN_AS_NODE ./node_modules/electron/dist/electron.exe tests/_t_switch.js`
  - PowerShell：先 `$env:ELECTRON_RUN_AS_NODE=$null`，再 `.\node_modules\electron\dist\electron.exe tests\_t_switch.js`
- 带 `_shot_preload.js` 的脚本会注入 `window.__petDev` 调试接口（info / trans / tap / singNow / sipNow / dance / wake 等），抓帧输出到 `tests/_frames/`（运行后自动创建，可删）。
- 常用回归：
  - `_t_switch.js`：全状态切换过渡回归（13 组，含唱歌→喝奶茶、睡中被叫醒、中途换形态等），最近一次在本包内运行全部 PASS。
  - `_t_sing.js` / `_t_sip.js` / `_t_sleep.js` / `_t_trans.js`：演唱、喝奶茶、睡眠、过渡素材检查。
  - `_t_outline.js`：描边厚度/轮廓对比；`_t_stand_defects.js` / `_t_mic_defects.js` / `_t_shoulder_slide.js`：站立与拿话筒版逐相位缺陷检查。
  - `_shot*.js` / `_diag_stand_shoulder.js` / `_verify_ground*.js` / `_t_*.py` 等：各阶段抓帧、落地对齐、鼠标拖拽验证脚本，留作制作记录。
- 上述 JS 测试已修正为从 `tests/` 加载上级目录的 `index.html`；部分 Python 脚本仍假定从项目根目录运行。

## 五、预览与文档

- `previews/`：`效果预览.png`、`时态对比图`、`唱歌过渡预览.gif`（9 帧）、`坐姿喝奶茶_过渡预览.gif`（18 帧）、`睡觉过渡预览.gif`（19 帧）以及各阶段修复前后对比图。
- `docs/制作记录_项目记忆.md`：项目长期约定（描边规则、旋转轴心、层序、补缝层、测试方法等）。
- `docs/开发日志_2026-12-14.md`：从最初抠图到 v47 的完整问题排查与修复记录。

## 六、本版本要点（1.0）

- 命名统一为 **DAESSONG**（窗口标题、托盘提示与菜单、快捷方式、package 描述）。
- 四种形态（拿话筒 / 站立 / 坐姿 / 睡姿）+ 睡觉循环 + 三组手绘过渡动画。
- 所有状态切换均带过渡：唱歌↔喝奶茶/坐姿/睡姿等经「站立」中转，睡中被叫去唱歌/跳舞先播完醒来过渡。
- 修复拿话筒版尾根露黑块（尾轴钉到接缝）、站立版滑行露黑点（左臂锁死、头绕肩缝点纯转动、19px 肩部补缝层），描边与手绘原帧一致。
- 完整整理：运行程序、内嵌运行时、手绘原始素材、制作脚本、测试、预览图、开发记录一套齐全，可离线迁移到新电脑。

## 七、常见问题

- **双击 bat 没弹出桌宠？** 确认整个文件夹完整（尤其 `node_modules\electron\dist\electron.exe` 与 `assets` 未丢）；看托盘区是否有 DAESSONG 图标（可能被隐藏或已有一只在运行）。
- **点击没反应 / 总点不中？** 透明区域是穿透的，请点角色实体；若开了缩放请对准角色本体。
- **桌宠跑到屏幕外或位置不对？** 程序会自动钳制到工作区；也可以删掉 `%APPDATA%\desktop-pet-singing-tiger\pet-config.json` 重置落点。
- **想改文件夹名字/位置？** 可以，移动后重新双击 `创建桌面快捷方式.bat` 即可；不要改 `package.json` 里的 `name`，否则桌面宠物配置目录会变（要改也可以，只是旧配置不再读取）。
- **能拷到 Mac / Linux 用吗？** 当前 `node_modules` 内置的是 Windows x64 版 Electron，仅支持 Windows；其它系统需自行安装 Node.js 后重新 `npm install`。
