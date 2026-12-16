import ctypes, time, json, os, sys

u = ctypes.windll.user32


class RECT(ctypes.Structure):
    _fields_ = [("left", ctypes.c_long), ("top", ctypes.c_long),
                ("right", ctypes.c_long), ("bottom", ctypes.c_long)]


class POINT(ctypes.Structure):
    _fields_ = [("x", ctypes.c_long), ("y", ctypes.c_long)]


def win_rect(title):
    hwnd = u.FindWindowW(None, title)
    if not hwnd:
        return None
    r = RECT()
    u.GetWindowRect(hwnd, ctypes.byref(r))
    return hwnd, r


def cur():
    p = POINT()
    u.GetCursorPos(ctypes.byref(p))
    return p.x, p.y


def move(x, y):
    u.SetCursorPos(int(x), int(y))


def down():
    u.mouse_event(0x0002, 0, 0, 0, 0)


def up():
    u.mouse_event(0x0004, 0, 0, 0, 0)


title = "唱歌的小老虎"
got = win_rect(title)
if not got:
    print("NO_WINDOW")
    sys.exit(1)
hwnd, r = got
w, h = r.right - r.left, r.bottom - r.top
print("RECT", r.left, r.top, w, h)

# 角色在窗口内：底边留 6 DIP、水平居中，宽高比 409/520
scale = 1.35  # 主屏缩放
pet_h = 210 * scale
pet_w = pet_h * 409 / 520
x0 = r.left + (w - pet_w) / 2
y0 = r.bottom - 6 * scale - pet_h
cx, cy = int(x0 + pet_w * 0.5), int(y0 + pet_h * 0.62)
print("PET_CENTER", cx, cy, "PET_BOX", int(x0), int(y0), int(pet_w), int(pet_h))

before = (r.left, r.top)
old_cursor = cur()

move(cx, cy)
time.sleep(0.35)   # 等命中轮询把窗口变成可接收鼠标
down()
time.sleep(0.12)
for i in range(1, 11):
    move(cx + 4 * i, cy + 2 * i)
    time.sleep(0.03)
time.sleep(0.12)
up()
time.sleep(0.5)

got2 = win_rect(title)
after = (got2[1].left, got2[1].top) if got2 else None
print("BEFORE", before, "AFTER", after)
if after:
    print("DELTA", after[0] - before[0], after[1] - before[1])

# 把窗口拖回原位（若动过）
if after and (after[0] != before[0] or after[1] != before[1]):
    move(cx + 40, cy + 20)
    time.sleep(0.2)
    down()
    time.sleep(0.1)
    for i in range(1, 11):
        move(cx + 40 - 4 * i, cy + 20 - 2 * i)
        time.sleep(0.03)
    time.sleep(0.1)
    up()
    time.sleep(0.4)
    got3 = win_rect(title)
    print("RESTORED", got3[1].left, got3[1].top)

move(*old_cursor)

cfg = os.path.join(os.environ["APPDATA"], "desktop-pet-singing-tiger", "pet-config.json")
if os.path.exists(cfg):
    print("CFG", json.load(open(cfg, encoding="utf-8")))
