# -*- coding: utf-8 -*-
"""把「坐下喝奶茶」的过渡帧统一对齐到站立脚底的地面线。

背景：用户手绘的坐姿脚底在画布 y≈432，站立脚底在 y=443，坐下动画末尾几帧
      （t00/t01→t02）底部还会从 432 跳到 438~440 —— 直接播会显得最后离地飘起。
做法：以站立脚底最低点为地面基线（GROUND），逐帧量出最低可见像素的底部，
      把整帧垂直平移到基线（只平移，不改画）。原图保留在 trans_sit_raw/。
输出：assets/forms/trans_sit/t00..t17.png（409×520，透明底）
      CSS 里 .rig-sit 同步下移同一差值（见 style.css 的 11/520）。
"""
import glob
import os

import numpy as np
from PIL import Image

W, H = 409, 520
ALPHA_MIN = 128
RAW = 'assets/forms/trans_sit_raw'
OUT = 'assets/forms/trans_sit'
STAND_LAYERS = [
    '09_tail', '08_hand_r', '07_arm_r', '01_body', '04_foot_l', '03_foot_r',
    '06_hand_l', '05_arm_l', '10_sash', '02_head', '12_eyes_closed', '13_nose',
]
SIT_LAYERS = [
    '09_tail', '07_arm_r', '08_hand_r', '01_body', '05_arm_l', '04_foot_l',
    '03_foot_r', '02_head', '10_cup', '06_hand_l',
]


def bottom_of(im):
    a = np.array(im.convert('RGBA'))
    ys, xs = np.nonzero(a[:, :, 3] >= ALPHA_MIN)
    return int(ys.max()) + 1     # 最低可见行下面一行的 y


def comp(folder, names):
    cv = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for n in names:
        cv.alpha_composite(Image.open(os.path.join(folder, n + '.png')).convert('RGBA'))
    return cv


def main():
    ground = max(bottom_of(Image.open('assets/forms/stand/%s.png' % n)) for n in STAND_LAYERS)
    sit_b = bottom_of(comp('assets/forms/milktea', SIT_LAYERS))
    print('ground (stand feet) = %d,  sit composite bottom = %d  -> sit shift %+d'
          % (ground, sit_b, ground - sit_b))

    raw = sorted(glob.glob(os.path.join(RAW, '*.PNG')))
    assert len(raw) == 18, len(raw)
    for i, f in enumerate(raw):
        im = Image.open(f).convert('RGBA')
        assert im.size == (W, H)
        b = bottom_of(im)
        dy = ground - b
        cv = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        cv.alpha_composite(im, (0, dy))
        assert bottom_of(cv) == ground, (i, bottom_of(cv))
        cv.save(os.path.join(OUT, 't%02d.png' % i))
        print('t%02d  bottom %3d -> shift %+3d  ->  bottom %d' % (i, b, dy, ground))


if __name__ == '__main__':
    main()
