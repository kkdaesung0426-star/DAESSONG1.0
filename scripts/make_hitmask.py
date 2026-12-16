# -*- coding: utf-8 -*-
"""生成鼠标命中蒙版：把角色图的 alpha 降采样成 0-9 的字符网格，供渲染进程做像素级穿透。
优先用 char_union.png —— 它是「拿话筒版」与「站立版」两套图层的轮廓并集，
这样切换形态后热区不用重算，两边都点得到。"""
from PIL import Image
import os

W = 80
SRC = "assets/char_union.png" if os.path.exists("assets/char_union.png") else "assets/char.png"
im = Image.open(SRC).convert("RGBA")
h = round(im.height / im.width * W)
alpha = im.getchannel("A").resize((W, h), Image.BOX)
rows = []
for y in range(h):
    line = "".join(str(min(9, alpha.getpixel((x, y)) * 10 // 256)) for x in range(W))
    rows.append(line)
data = "".join(rows)

with open("assets/hitmask.js", "w", encoding="utf-8") as f:
    f.write("// 自动生成：像素命中蒙版（0=透明，9=不透明）\n")
    f.write("window.HITMASK_W = %d;\n" % W)
    f.write("window.HITMASK_H = %d;\n" % h)
    f.write('window.HITMASK_DATA = "%s";\n' % data)
with open("assets/hitmask.json", "w", encoding="utf-8") as f:
    import json
    json.dump({"w": W, "h": h, "data": data, "aspect": round(im.width / im.height, 5)}, f)

print("hitmask", W, h, "chars", len(data))
