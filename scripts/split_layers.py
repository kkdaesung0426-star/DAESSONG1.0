# -*- coding: utf-8 -*-
"""
把 pet.png 拆成「舞台」与「角色」两层，供 CSS 分别驱动动画。

v3 —— 修掉 v2 的两个毛病：

1) v1 用 y<=427 水平硬切，把踩在台面上的脚掌切掉了（角色实际最低到 y=447）。
   v3 完全不用水平切线，改用**颜色**分离：台面是紫系（B 明显大于 G），
   角色是橙肤/白爪/黑描边，色相上互不重叠，所以脚掌、脚底接触阴影、尾巴全保留。

2) v2 用"每行左右最近的紫色像素"给 stage 补洞，因为顶面是**径向渐变**，
   每行取到的参考色亮度不同，补出来是一条条横向色带。v3 改成按归一化半径 r
   统计顶面真实颜色（40 档分箱取中位数），再用 r 查表重建，同一个 r 必然同色，
   不会出现任何条带。

另外把椭圆后缘的黑描边（圆盘厚度带）在两层都统一处理：stage 上按椭圆几何补全，
body 上剔掉，避免角色跳动时台面轮廓缺角 / 黑弧悬空。
"""
import numpy as np
from PIL import Image

SRC = 'assets/pet.png'
im = Image.open(SRC).convert('RGBA')
W, H = im.size
a = np.array(im).astype(np.int32)
al = a[..., 3]
r, g, b = a[..., 0], a[..., 1], a[..., 2]
yy, xx = np.mgrid[0:H, 0:W]

CUT_Y = 447                            # 角色（含脚底接触阴影）最低像素行，实测
CX, CY, RX, RY = 240, 448, 117, 21     # 台面顶面椭圆，实测
LINE = np.array([22, 20, 26], int)
NB = 44                                # 径向颜色分箱数

A = al > 30
purple_all = A & (b - g > 18) & (b > r - 25)        # 图中所有紫系像素
# 只把**台面所在高度**的紫系像素认作台面。角色身上零星的紫色调（阴影/描边混色）
# 若被当成台面留在 stage 上，动画时角色身上会漏出紫点。
purple = purple_all & (yy >= CY - RY - 2)
blk = A & (r < 130) & (np.abs(r - g) < 38) & (np.abs(g - b) < 38)
rr = np.sqrt(((xx - CX) / RX) ** 2 + ((yy - CY) / RY) ** 2)

# 椭圆后缘的描边环（顶面与侧壁的交界线），只取上半个椭圆，下半个是顶面与柱身的交界线，不动
ring = (rr > 0.945) & (rr < 1.055) & (yy < CY + 1)
# 圆盘后缘的"厚度带"：椭圆上方还有一段更靠外的黑弧（圆盘侧壁的背脊），
# 它跟椭圆边界不是同一个半径，必须单独圈出来，否则会被当成角色清成透明，
# 圆盘后缘就只剩一条断续的浅色细线（就是那条"舞台虚线"）。
# 厚度带只存在于椭圆**外侧**，必须加 rr>0.99，否则会把踩在顶面上的脚底接触阴影
# 也圈进来，那段阴影就会留在舞台层上变成一块黑斑。
rear = (yy >= CY - RY - 18) & (yy <= CY) & (rr > 0.99) & (xx > CX - RX - 12) & (xx < CX + RX + 12)

char = A & ~purple & (yy <= CUT_Y)                # 完整角色
# 台面后缘的黑弧正好压在角色脚下，和脚底轮廓是同一笔画，**不能**整段从角色层剔掉，
# 否则抬脚时脚底轮廓会断开一截（看着又像"脚断了"）。
# 折中：只把"离脚掌水平距离很近"的那一段留在角色层（那是脚底接触线），
# 伸到脚两侧的纯台面弧线留给舞台层，跳动时就不会出现两条并行的弧。
skin = (r > g + 25) & (g > b + 10) & (r > 120) & A


def dil_h(m, k):
    out = m.copy()
    for d in range(1, k + 1):
        out[:, d:] |= m[:, :-d]
        out[:, :-d] |= m[:, d:]
    return out


# ⚠ 只剔「椭圆边界环」上的黑弧，**不要**碰 rear 厚度带。
# v4 曾把 rear 里的黑像素也剔给舞台层，结果把角色的尾巴（左下那个黑色尾尖）
# 和脚底接触阴影一起切掉了 —— rear 是一个覆盖整个台面宽度的大矩形，角色的
# 尾巴和脚正好落在里面。舞台虚线在 v4 已经由 CSS 端解决（删掉 stage-hit），
# 分层这边不需要再动 rear。
arc_cut = blk & ring & ~dil_h(skin, 26)
char &= ~arc_cut

# ---------- 顶面径向颜色表 ----------
top = purple & (g > 165) & (yy < CY + RY) & (rr < 0.95)
rs = rr[top]
cs = a[top][:, :3].astype(float)
lut = np.zeros((NB, 3))
binid = np.clip((rs * NB).astype(int), 0, NB - 1)
for i in range(NB):
    sel = binid == i
    lut[i] = np.median(cs[sel], axis=0) if sel.sum() > 12 else np.nan
# 空箱用邻近箱补
for i in range(NB):
    if np.isnan(lut[i, 0]):
        near = [j for j in range(NB) if not np.isnan(lut[j, 0])]
        lut[i] = lut[min(near, key=lambda j: abs(j - i))]
print('顶面径向色带样本:', top.sum(), 'px；首/末档 RGB =',
      lut[0].astype(int), lut[-1].astype(int))

# ---------- 角色层 ----------
body = a.copy()
body[~char, 3] = 0
Image.fromarray(body.astype(np.uint8), 'RGBA').save('assets/body.png')

# ---------- 舞台层 ----------
stage = a.copy()
# 圆盘后缘的"台面自带像素"：椭圆边界环 + 外侧厚度带里的所有非紫像素（黑弧、灰抗锯齿边）。
# 这些必须原样留在舞台层——填紫会吃掉黑弧、清透明又会啃出断续缺口（那条浅色虚线）。
arc_keep = (ring | rear) & ~purple

need = char & (rr <= 1.02) & ~arc_keep          # 角色占住的顶面位置 → 按 r 重建
k = np.clip((rr * NB).astype(int), 0, NB - 1)
stage[..., :3][need] = lut[k[need]].astype(np.uint8)
stage[..., 3][need] = 255

# 椭圆边界外侧那一薄圈：原图这里可能是圆盘后缘黑带，只因被角色压住才成了角色像素。
# 补成描边色，否则清成透明会在后缘黑弧上啃出断续的小白点。
edge = char & (rr > 1.02) & (rr < 1.06) & (yy <= CY) & ~arc_keep
stage[..., :3][edge] = LINE
stage[..., 3][edge] = 255

rest = char & ~need & ~edge & ~arc_keep
stage[..., 3][rest] = 0                           # 其余角色像素 → 透明，不留残影

# 注意：这里**不要**再去清 alpha<=30 的抗锯齿残渣。清掉以后 stage 出现亚像素级的
# 透明缺口，而 body 那边因为 alpha 太低本来就不覆盖，两边都空 → 背景透出来，
# 沿着圆盘后缘就排成一条断续的浅色虚线。留着这些半透明像素，静止时与原图一致，
# 抬脚时最多露出一层几乎看不见的淡影，比一条虚线好得多。

# 注意：圆盘后缘的黑弧（椭圆边界环 + 外侧厚度带）**不要**按几何重绘。环带判定在
# 椭圆左右两端对 x 极敏感，硬补会补出尖角和大黑块。正确做法是让原图的后缘弧原样
# 留在 stage 上（它本来就属于 stage，只因 y<=CUT_Y 才被卷进 char），再用
# char &= ~arc_cut 从角色层剔掉，两层就干净了。
Image.fromarray(stage.astype(np.uint8), 'RGBA').save('assets/stage.png')

# ---------- 校验 ----------
print('角色层紫色像素:', int((char & purple).sum()), '（必须为 0）')
print('角色层 bbox:', Image.fromarray(body.astype(np.uint8)).split()[3].getbbox(),
      '→ 脚底 %.1f%% 高度' % (100 * CUT_Y / H))
print('舞台层 bbox:', Image.fromarray(stage.astype(np.uint8)).split()[3].getbbox())
print('舞台层不透明洞:', int(((stage[..., 3] == 0) & (rr <= 0.92)).sum()), '（椭圆内部应为 0）')

comp = Image.alpha_composite(
    Image.fromarray(stage.astype(np.uint8), 'RGBA'),
    Image.fromarray(body.astype(np.uint8), 'RGBA'))
d = np.abs(np.array(comp).astype(int) - a).max(axis=2)
print('静止合成 vs 原图：实心区最大差异 %d，差异>12 的像素 %.3f%%'
      % (int(d[char & (al > 250)].max()), 100 * (d > 12).sum() / (W * H)))

# 抬脚 16px 时露出的部分：检查有无残影 / 透明洞
up = np.zeros_like(a)
up[:-16] = body[16:]
comp2 = Image.alpha_composite(Image.fromarray(stage.astype(np.uint8), 'RGBA'),
                              Image.fromarray(up.astype(np.uint8), 'RGBA'))
Image.fromarray(np.array(comp2)).save('_lift16.png')
