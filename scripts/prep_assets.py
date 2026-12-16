# -*- coding: utf-8 -*-
"""把抠图结果清理成桌宠素材：去掉与画布边缘相连的淡黄色光锥/光斑，裁切留白，导出多尺寸。"""
import os
import numpy as np
from PIL import Image

SRC = "processed_image_1439661065-ProcessImageAsync-06f5b835397e5dfbb8b3b7d703b06220t_1.png"
OUT = "assets"
os.makedirs(OUT, exist_ok=True)

im = Image.open(SRC).convert("RGBA")
a = np.array(im).astype(np.int16)
r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]

# 淡黄光锥色 ≈ (254,238,154)；放宽一点把半透明软边也收进来
pale = (r >= 240) & (g >= 220) & (g <= 252) & (b >= 130) & (b <= 190) & (al > 0)
# 半透明过渡像素（任何颜色）只要不是实心都可能属于背景软边，仅对浅色生效
faint = (al > 0) & (al < 250) & (r > 235) & (g > 215) & (b > 120)
mask = pale | faint

h, w = mask.shape
reach = np.zeros_like(mask)
border = np.zeros_like(mask)
border[0, :] = border[-1, :] = True
border[:, 0] = border[:, -1] = True
reach |= mask & border

for i in range(4000):
    nxt = reach.copy()
    nxt[1:, :] |= reach[:-1, :]
    nxt[:-1, :] |= reach[1:, :]
    nxt[:, 1:] |= reach[:, :-1]
    nxt[:, :-1] |= reach[:, 1:]
    nxt &= mask
    if np.array_equal(nxt, reach):
        print("propagate iterations:", i)
        break
    reach = nxt

a[reach, 3] = 0

# 收一下光锥残留的孤立外圈像素：完全孤立的浅黄小碎点直接清掉
out = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")

bbox = out.split()[3].getbbox()
print("content bbox:", bbox)
pad = 6
box = (max(0, bbox[0] - pad), max(0, bbox[1] - pad),
       min(out.width, bbox[2] + pad), min(out.height, bbox[3] + pad))
out = out.crop(box)
print("cropped size:", out.size)

# 主素材：高度 520px（2x），桌宠显示约 260 CSS 像素
base_h = 520
scale = base_h / out.height
main = out.resize((max(1, round(out.width * scale)), base_h), Image.LANCZOS)
main.save(os.path.join(OUT, "pet.png"))
main.resize((round(main.width * 0.72), round(base_h * 0.72)), Image.LANCZOS).save(
    os.path.join(OUT, "pet@0.72.png"))
print("pet.png:", main.size)

# 头像：用于托盘图标 / 右键菜单
head = out.crop((0, 0, out.width, int(out.height * 0.52)))
side = max(head.size)
canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
canvas.paste(head, ((side - head.width) // 2, (side - head.height) // 2), head)
canvas.resize((256, 256), Image.LANCZOS).save(os.path.join(OUT, "icon.png"))
canvas.resize((32, 32), Image.LANCZOS).save(os.path.join(OUT, "tray.png"))
print("icon.png ok")
