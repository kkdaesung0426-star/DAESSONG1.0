# -*- coding: utf-8 -*-
"""把「躺下睡觉」逐帧素材整理进项目。

源：原始素材/过渡动画—睡觉/（项目自带副本，原素材在 assets/forms/*_raw）IMG_9225~9254.PNG（409×520 RGBA，30 张）
  idx 0~10  ：睡觉呼吸循环，4 帧一轮 [A,B,C,B] 重复（A=9225 大泡泡, B=9226 中, C=9227 小）
              —— 鼻尖的睡泡泡一胀一缩，其余只有极小起伏
  idx 11~29 ：醒来 → 坐起 → 站起（9225..9254 顺序 = 睡 → 站；倒放就是站 → 躺下睡）
              9225..9236 为原样趴睡（其中 idx11=9236 泡泡已破、是睡眠循环与醒来帧的接缝）

产出：
  assets/forms/sleep_raw/       原图留档（IMG_9225(1).PNG … IMG_9254(1).PNG）
  assets/forms/sleep/s00..s02   A/B/C 三张睡眠循环帧（409×520，透明底）
  assets/forms/trans_sleep/t00..t18  醒来的 19 帧过渡（t00=刚醒趴睡 → t18=站立）
      地面基线统一到站立脚底 GROUND=443：逐帧量最低可见行，整帧垂直平移对齐；
      只平移不改画（做法与 align_ground.py 对 trans_sit 的处理一致）。
"""
import glob
import os
import shutil

import numpy as np
from PIL import Image

W, H = 409, 520
ALPHA_MIN = 128
GROUND = 443            # 站立脚底最低可见行下面一行（与 trans_sit 对齐后的地面线一致）
SRC_DIR = os.path.join('原始素材', '过渡动画—睡觉')
RAW = 'assets/forms/sleep_raw'
OUT_SLEEP = 'assets/forms/sleep'
OUT_TRANS = 'assets/forms/trans_sleep'
FRAMES_DIR = 'assets/forms/trans_sleep_raw'   # 平移到基线前的过渡帧（原始 9225 之后直接留档在 RAW）

SLEEP_LOOP = [0, 1, 2]        # A B C（循环播放顺序做成 C B A B，见 style.css）
TRANS_IDX = list(range(11, 30))  # 9236 .. 9254 共 19 帧


def bottom_edge(im):
    a = np.array(im.convert('RGBA'))
    ys, xs = np.nonzero(a[:, :, 3] >= ALPHA_MIN)
    return int(ys.max()) + 1      # 最低可见行下面一行的 y


def shifted(im, dy):
    cv = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cv.alpha_composite(im.convert('RGBA'), (0, dy))
    return cv


def main():
    files = sorted(glob.glob(os.path.join(SRC_DIR, '*.PNG')))
    assert len(files) == 30, len(files)

    os.makedirs(RAW, exist_ok=True)
    os.makedirs(OUT_SLEEP, exist_ok=True)
    os.makedirs(OUT_TRANS, exist_ok=True)
    for f in files:
        shutil.copyfile(f, os.path.join(RAW, os.path.basename(f)))

    raws = sorted(glob.glob(os.path.join(RAW, '*.PNG')))
    assert len(raws) == 30

    # 1) 睡眠循环帧 A/B/C：底边本来就是 443，不用平移
    for k, idx in enumerate(SLEEP_LOOP):
        im = Image.open(raws[idx]).convert('RGBA')
        assert im.size == (W, H)
        b = bottom_edge(im)
        dy = GROUND - b
        if dy:
            im = shifted(im, dy)
        assert bottom_edge(im) == GROUND
        im.save(os.path.join(OUT_SLEEP, 's%02d.png' % k))
        print('sleep s%02d  <- idx %2d %s  bottom %d  shift %+d' % (
            k, idx, os.path.basename(raws[idx]), b, dy))

    # 2) 醒来过渡 t00..t18：逐帧对齐地面线
    for i, idx in enumerate(TRANS_IDX):
        im = Image.open(raws[idx]).convert('RGBA')
        assert im.size == (W, H)
        b = bottom_edge(im)
        dy = GROUND - b
        cv = shifted(im, dy) if dy else im.copy()
        assert bottom_edge(cv) == GROUND, (i, bottom_edge(cv))
        cv.save(os.path.join(OUT_TRANS, 't%02d.png' % i))
        print('trans t%02d  <- idx %2d %s  bottom %d  shift %+d -> %d' % (
            i, idx, os.path.basename(raws[idx]), b, dy, GROUND))


if __name__ == '__main__':
    main()
