# -*- coding: utf-8 -*-
"""把站立版斜带图层（assets/forms/stand/10_sash.png）的带子收细到与手绘过渡帧一致。

背景：
  站立/拿话筒「状态」的斜带来自拆分图层 10_sash.png（带子垂直厚度 21~29px），
  而三组手绘过渡帧（trans_sit / trans_sleep / trans_sing t02..t08）以及坐姿形态
  里的带子都是细带（垂直厚度 11~15px）。状态与过渡切换时带子会忽粗忽细。
  统一到细带：只改 10_sash.png 一张图（stand / mic 形态和 trans_sing t00/t01 的
  斜带补丁都用它）。

做法（幂等：始终从备份的粗带原版生成）：
  1. 备份原图到 _archive/10_sash_thick.png（不存在时）。
  2. 用「圆盘腐蚀」把整个斜带形状（粗带 + 徽章一起）向内收 THIN px（等距瘦身）：
     细带 = 粗带形状 ⊖ 圆盘(4px)，形状光滑、中线不变；垂直厚度 21~29 → 11~19px，
     与手绘站立端（trans_sit/t17：x=230..300 处 11~18px）吻合。
     腐蚀在超采样(2x)上做，缩回原尺寸后边缘自然带抗锯齿。
  3. 徽章（亮色白底/爪印像素圆盘膨胀 BADGE_R px 覆盖黑描边）原样保留粗带原版像素；
     保留区和细带同为黑色，轮廓圆滑看不出接缝。
  颜色沿用原带纯黑 (9,1,4)。
"""
import os
import shutil

import numpy as np
from PIL import Image

SRC = 'assets/forms/stand/10_sash.png'
BACKUP = '_archive/10_sash_thick.png'
THIN = 4.0          # 圆盘腐蚀半径（像素，每侧收窄量）→ 垂直厚度约减 2*THIN/cos(38°)≈10px
BADGE_R = 7.0       # 徽章白底外扩半径（覆盖黑描边厚度）
BAND_RGB = (9, 1, 4)
SS = 4              # 超采样倍数（腐蚀/缩边抗锯齿）


def _disk(r):
    k = int(np.floor(r))
    offs = [(dx, dy) for dy in range(-k, k + 1) for dx in range(-k, k + 1)
            if dx * dx + dy * dy <= r * r + 0.01]
    return offs


def _shift_logic(mask, dx, dy, pad_val):
    """返回把 mask 平移 (dx,dy) 后的布尔图（空白处填 pad_val）：即 out[y,x] = mask[y-dy, x-dx]"""
    H, W = mask.shape
    out = np.full((H, W), pad_val, dtype=bool)
    xs0, xs1 = max(0, dx), min(W, W + dx)
    ys0, ys1 = max(0, dy), min(H, H + dy)
    if xs0 >= xs1 or ys0 >= ys1:
        return out
    out[ys0:ys1, xs0:xs1] = mask[ys0 - dy:ys1 - dy, xs0 - dx:xs1 - dx]
    return out


def erode(mask, r):
    """圆盘腐蚀：mask 中离边界（mask 外）距离都 > r 的像素保留。
    等价于：对圆盘内每个偏移，mask 平移后仍在 mask 内。"""
    out = mask.copy()
    for dx, dy in _disk(r):
        if dx == 0 and dy == 0:
            continue
        out &= _shift_logic(mask, dx, dy, False)
    return out


def dilate(mask, r):
    out = mask.copy()
    for dx, dy in _disk(r):
        if dx == 0 and dy == 0:
            continue
        out |= _shift_logic(mask, dx, dy, False)
    return out


def main():
    if not os.path.exists(BACKUP):
        os.makedirs(os.path.dirname(BACKUP), exist_ok=True)
        shutil.copyfile(SRC, BACKUP)
    S = np.array(Image.open(BACKUP).convert('RGBA')).astype(np.float32)
    al = S[:, :, 3]
    rgb = S[:, :, :3]
    H, W = al.shape

    # ---- 徽章保留区（原图像素）：亮色像素（白底/爪印）圆盘膨胀 BADGE_R ----
    bright = (al >= 128) & (rgb.min(axis=2) > 170)
    badge = dilate(bright, BADGE_R) & (al > 0)

    # ---- 细带：粗带形状（alpha>0，原带内部有半透明高光纹理要算前景）超采样圆盘腐蚀 THIN ----
    fg = Image.fromarray(((al > 0) * 255).astype(np.uint8), 'L')
    big = fg.resize((W * SS, H * SS), Image.NEAREST)
    m = np.array(big) > 127
    m = erode(m, THIN * SS)
    small = Image.fromarray((m * 255).astype(np.uint8), 'L').resize((W, H), Image.BOX)
    band_a = np.array(small).astype(np.float32)      # 0~255，带抗锯齿软边

    out = np.zeros((H, W, 4), np.float32)
    out[:, :, 0], out[:, :, 1], out[:, :, 2] = BAND_RGB
    out[:, :, 3] = band_a
    out[badge] = S[badge]                            # 徽章（含黑描边）原样覆盖

    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGBA').save(SRC)
    print('10_sash thinned: erode disk %.1f @%dx, badge r=%.1f, band px=%d badge px=%d'
          % (THIN, SS, BADGE_R, int((band_a > 0).sum()), int(badge.sum())))


if __name__ == '__main__':
    main()
