# -*- coding: utf-8 -*-
"""重建点击热区的并集蒙版 assets/char_union.png。

把所有「可能显示在画面上的图」的 alpha 取并集（逐像素最大值），409×520 画布：
  - 拿话筒版 parts / 站立版 stand / 坐姿 milktea / 睡姿 sleep 三帧（全部 rig）
  - 过渡帧 trans_sit 18 帧、trans_sleep 19 帧、trans_sing 9 帧（过渡时 .sway 藏掉、只显示整帧）
这样不管当前是哪套形态、过渡播到哪一帧，鼠标热区都盖得住。
之后跑 make_hitmask.py 把并集压成 80×102 的 0-9 网格（hitmask.js / hitmask.json）。
"""
import glob
import os

import numpy as np
from PIL import Image

W, H = 409, 520
DIRS = [
    'assets/parts',
    'assets/forms/stand',
    'assets/forms/milktea',
    'assets/forms/sleep',
    'assets/forms/trans_sit',
    'assets/forms/trans_sleep',
    'assets/forms/trans_sing',
]


def main():
    alpha = np.zeros((H, W), dtype=np.uint8)
    files = []
    for d in DIRS:
        files += sorted(glob.glob(os.path.join(d, '*.png')))
    for f in files:
        im = Image.open(f).convert('RGBA')
        assert im.size == (W, H), (f, im.size)
        a = np.array(im)[:, :, 3]
        a = np.where(a >= 8, a, 0).astype(np.uint8)   # 清掉导出残留的 alpha=1~7 不可见噪点
        np.maximum(alpha, a, out=alpha)
    out = np.zeros((H, W, 4), dtype=np.uint8)
    out[:, :, :3] = 255
    out[:, :, 3] = alpha
    img = Image.fromarray(out, 'RGBA')
    img.save('assets/char_union.png')
    ys, xs = np.nonzero(alpha > 0)
    print('char_union.png  <- %d 张图并集  内容 bbox x %d..%d  y %d..%d' % (
        len(files), xs.min(), xs.max(), ys.min(), ys.max()))


if __name__ == '__main__':
    main()
