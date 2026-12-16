import ctypes, time, math, sys

u = ctypes.windll.user32

# 让本进程按"每显示器 DPI 感知"工作，坐标才和物理像素一致
try:
    ctypes.windll.shcore.SetProcessDpiAwareness(2)
except Exception:
    try:
        u.SetProcessDPIAware()
    except Exception:
        pass


class POINT(ctypes.Structure):
    _fields_ = [("x", ctypes.c_long), ("y", ctypes.c_long)]


def cur():
    p = POINT()
    u.GetCursorPos(ctypes.byref(p))
    return p.x, p.y


cx, cy = 3325, 759          # 测试窗口中心（物理像素）
old = cur()
print("CURSOR0", old)
t0 = time.time()
i = 0
while time.time() - t0 < 8:
    ang = i * 0.35
    x = int(cx + math.cos(ang) * 40)
    y = int(cy + math.sin(ang) * 40)
    u.SetCursorPos(x, y)
    i += 1
    time.sleep(0.05)
u.SetCursorPos(*old)
print("DONE ticks", i)
