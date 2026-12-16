import ctypes, time, json, os, sys

u = ctypes.windll.user32

# 每显示器 DPI 感知：坐标才是真实物理像素，跨屏才不会算偏
try:
    ctypes.windll.shcore.SetProcessDpiAwareness(2)
except Exception:
    try:
        u.SetProcessDPIAware()
    except Exception:
        pass


class RECT(ctypes.Structure):
    _fields_ = [("left", ctypes.c_long), ("top", ctypes.c_long),
                ("right", ctypes.c_long), ("bottom", ctypes.c_long)]


class POINT(ctypes.Structure):
    _fields_ = [("x", ctypes.c_long), ("y", ctypes.c_long)]


def win_rect():
    hwnd = u.FindWindowW(None, "唱歌的小老虎")
    if not hwnd:
        return None
    r = RECT()
    u.GetWindowRect(hwnd, ctypes.byref(r))
    return r


def cur():
    p = POINT()
    u.GetCursorPos(ctypes.byref(p))
    return p.x, p.y


move = lambda x, y: u.SetCursorPos(int(x), int(y))
down = lambda: u.mouse_event(0x0002, 0, 0, 0, 0)
up = lambda: u.mouse_event(0x0004, 0, 0, 0, 0)

r = win_rect()
if not r:
    print("NO_WINDOW")
    sys.exit(1)

WIN_W_DIP, WIN_H_DIP = 229, 298
w, h = r.right - r.left, r.bottom - r.top
scale = w / WIN_W_DIP
pet_h = 210 * scale
pet_w = pet_h * 409 / 520
x0 = r.left + (w - pet_w) / 2
y0 = r.bottom - 6 * scale - pet_h
cx, cy = int(x0 + pet_w * 0.5), int(y0 + pet_h * 0.62)
print("RECT", r.left, r.top, w, h, "scale=%.3f" % scale)
print("CLICK_AT", cx, cy)

old = cur()
before = (r.left, r.top)
move(cx, cy)
time.sleep(0.4)
down()
time.sleep(0.12)
for i in range(1, 11):
    move(cx + 4 * i, cy + 2 * i)
    time.sleep(0.03)
time.sleep(0.1)
up()
time.sleep(0.5)
r2 = win_rect()
after = (r2.left, r2.top)
print("BEFORE", before, "AFTER", after, "DELTA", after[0] - before[0], after[1] - before[1], "expect 40 20")

# 拖回原位
if after != before:
    move(cx + 40, cy + 20)
    time.sleep(0.25)
    down()
    time.sleep(0.1)
    for i in range(1, 11):
        move(cx + 40 - 4 * i, cy + 20 - 2 * i)
        time.sleep(0.03)
    time.sleep(0.1)
    up()
    time.sleep(0.4)
    r3 = win_rect()
    print("RESTORED", r3.left, r3.top)

move(*old)
cfg = os.path.join(os.environ["APPDATA"], "desktop-pet-singing-tiger", "pet-config.json")
print("CFG", json.load(open(cfg, encoding="utf-8")))
