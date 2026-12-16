# -*- coding: utf-8 -*-
"""从 body.png 生成只含角色的透明图 char.png（去掉圆盘舞台的一切痕迹）。

body.png 里剩下的台面残余只有「圆盘后缘的那几条细黑弧」：它们横在角色脚底两侧，
rr（归一化椭圆半径）落在 1.0~1.2 之间；而脚底轮廓 rr<0.98、尾巴 rr≈3.0，
三者的 rr 区间不重叠，可以用 rr 一刀切开。
"""
import numpy as np
from PIL import Image

CX, CY, RX, RY = 240, 448, 117, 21          # 圆盘顶面椭圆，实测
src = Image.open('assets/body.png').convert('RGBA')
a = np.array(src).astype(np.int32)
H, W = a.shape[:2]
r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
yy, xx = np.mgrid[0:H, 0:W]

rr = np.sqrt(((xx - CX) / RX) ** 2 + ((yy - CY) / RY) ** 2)
dark = (al > 80) & (r < 120) & (g < 120) & (b < 120)
# 圆盘后缘细黑弧：紧贴椭圆边界外、且只在脚底这一高度带里
rim = dark & (rr > 1.02) & (rr < 1.30) & (yy > 396) & (yy < 452)

# 台面顶面的淡紫高光与抗锯齿边，落在脚底这一带里。两条判据：
#   ① 紫系（蓝通道明显高于绿）—— 角色只有橙肤/白爪/黑描边/黄话筒，都不满足；
#   ② 半透明的中性浅灰 —— 台面边缘的抗锯齿残渣，角色的实心像素 alpha 都是 255。
pale = (al > 0) & (
    ((yy >= 418) & (b > g + 8) & (b > 90))
    | ((yy >= 418) & (al < 230) & (np.abs(r - g) < 14) & (np.abs(g - b) < 14) & ((r + g + b) / 3 > 140))
    # 再往下 428 行以后只剩脚：这一带的中性浅灰一定不是角色（角色的脚是橙+黑），
    # 全是圆盘后缘的描边残渣，alpha 常常还是 255，必须按颜色而不是透明度清掉。
    | ((yy >= 428) & (np.abs(r - g) < 18) & (np.abs(g - b) < 18) & ((r + g + b) / 3 > 150))
)

a[..., 3][rim | pale] = 0
print('剔除圆盘后缘细弧:', int(rim.sum()), 'px；淡紫/抗锯齿残渣:', int(pale.sum()), 'px')

# 收尾：y≥428 之后角色只剩脚（x 195~310），两侧那些暖黄色半透明残渣
# （台面暖光反光，r>g>b 但 r-g 很小，既不是紫也不是中性灰，前面两条都抓不到）
# 按位置清掉。角色的橙色皮肤 r-g≈50、黑色描边很暗，都不受影响；
# 尾巴在 y≤410，碰不到。
side = (yy >= 428) & ((xx < 195) | (xx > 320))
warm = (r > g + 35) & (g > b + 5)
a[..., 3][side & ~warm & ~dark] = 0
print('剔除脚底两侧残渣:', int((side & ~warm & ~dark & (al > 0)).sum()), 'px')

# 画布尺寸保持原样 409×520（不裁剪）。这样角色的显示大小、--pet-h 以及
# 所有以 --pet-h 为基准的动画位移/气泡/音符位置都完全不用重算，
# 只是原本被圆盘占住的下半部分变成透明而已。
out = Image.fromarray(a.astype(np.uint8), 'RGBA')
out.save('assets/char.png')

bb = out.split()[3].getbbox()
print('char.png 尺寸', out.size, 'aspect %.4f' % (out.width / out.height), '内容 bbox', bb)
print('脚底在图片  %.2f%%  高度处（--foot 用这个值）' % (100 * bb[3] / out.height))
