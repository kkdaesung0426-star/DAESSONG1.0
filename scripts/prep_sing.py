# -*- coding: utf-8 -*-
"""把「拿话筒唱歌 ↔ 站立」逐帧素材整理进项目。

源：原始素材/过渡动画—唱歌/（项目自带副本，原素材在 assets/forms/*_raw）IMG_9255~9263(1).PNG（409×520 RGBA，9 张）
  9255..9263 顺序 = 拿话筒唱歌 → 手放下 → 话筒滑到身侧 → 站立原地
  （与 trans_sit / trans_sleep 一样是「非站立 → 站立」，反过来倒放就是
    站立 → 举话筒起唱）。
  原图最低可见行在 438/439（底边 439/440），比站立脚底（443）高 3~4px，
  逐帧整帧垂直平移到 GROUND=443（只平移不改画）。

产出：
  assets/forms/sing_raw/            原图留档（IMG_9255(1).PNG … IMG_9263(1).PNG）
  assets/forms/trans_sing/t00..t08  过渡帧（t00=拿话筒唱歌姿势 → t08=站立）

斜带补全：
  手绘帧里靠「拿话筒」这一端的 t00 / t01 没画斜带（当时旧拿话筒形态没有斜带层），
  从 t02 起才有。现在拿话筒形态（.rig-mic）补上了站立版拆出来的斜带层
  assets/forms/stand/10_sash.png；为了两端衔接不断带，这里把同一张斜带按同样的
  遮挡关系（被左大臂 07_arm_r、话筒 08_mic、左小臂 09_hand_r 压住）叠到缺斜带的帧上。
  只改缺带的那几帧（按斜带可见区里的深色像素占比自动判断），已有斜带的帧不动。
"""
import glob
import os
import shutil

import numpy as np
from PIL import Image

W, H = 409, 520
ALPHA_MIN = 128
GROUND = 443            # 站立脚底最低可见行下面一行（与 trans_sit / trans_sleep 对齐后的地面线一致）
SRC_DIR = os.path.join('原始素材', '过渡动画—唱歌')
RAW = 'assets/forms/sing_raw'
OUT_TRANS = 'assets/forms/trans_sing'
N_EXPECT = 9

# 斜带图与压住它的三张图层（与 index.html 里 .rig-mic 的 g-arm-r 组一致）
SASH = 'assets/forms/stand/10_sash.png'
OCCLUDERS = [
    'assets/parts/07_arm_r.png',   # 左大臂（画面右）
    'assets/parts/08_mic.png',     # 话筒
    'assets/parts/09_hand_r.png',  # 左小臂/手（画面右）
]
SASH_DARK_FRAC = 0.20   # 斜带可见区里深色像素占比低于此值 → 认为这帧没画斜带


def bottom_edge(im):
    a = np.array(im.convert('RGBA'))
    ys, xs = np.nonzero(a[:, :, 3] >= ALPHA_MIN)
    return int(ys.max()) + 1      # 最低可见行下面一行的 y


def shifted(im, dy):
    cv = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cv.alpha_composite(im.convert('RGBA'), (0, dy))
    return cv


def _alpha(path):
    return np.array(Image.open(path).convert('RGBA'))[:, :, 3].astype(np.float32)


def sash_ctx():
    """返回 (斜带 RGBA float, 可见区 mask, 遮挡 alpha 0~255)。
    可见区 = 斜带 alpha 足够高、且不在三张遮挡图层下面的像素，用来判断某帧是否已画了斜带。"""
    sash = np.array(Image.open(SASH).convert('RGBA')).astype(np.float32)
    cov = np.maximum.reduce([_alpha(p) for p in OCCLUDERS])
    visible = (sash[:, :, 3] >= 200) & (cov < 40)
    return sash, visible, cov


def has_sash(im, visible):
    a = np.array(im.convert('RGBA')).astype(np.float32)
    px = a[visible]
    dark = ((px[:, :3].max(axis=1) < 90) & (px[:, 3] > 200)).mean()
    return dark >= SASH_DARK_FRAC


def with_sash(im, sash, cov):
    """把斜带叠到帧上；斜带 alpha 按遮挡层的 alpha 衰减，被左臂/话筒压住的部分不透出来。"""
    F = np.array(im.convert('RGBA')).astype(np.float32)
    a = sash[:, :, 3] * (1.0 - cov / 255.0)
    sa = (a / 255.0)[:, :, None]
    out = F.copy()
    out[:, :, :3] = sash[:, :, :3] * sa + F[:, :, :3] * (1.0 - sa)
    out[:, :, 3] = np.maximum(F[:, :, 3], a)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGBA')


def main():
    files = sorted(glob.glob(os.path.join(SRC_DIR, '*.PNG')))
    assert len(files) == N_EXPECT, (len(files), files)

    os.makedirs(RAW, exist_ok=True)
    os.makedirs(OUT_TRANS, exist_ok=True)
    for f in files:
        shutil.copyfile(f, os.path.join(RAW, os.path.basename(f)))

    raws = sorted(glob.glob(os.path.join(RAW, '*.PNG')))
    assert len(raws) == N_EXPECT
    sash, visible, cov = sash_ctx()
    for i, f in enumerate(raws):
        im = Image.open(f).convert('RGBA')
        assert im.size == (W, H), (f, im.size)
        b = bottom_edge(im)
        dy = GROUND - b
        cv = shifted(im, dy) if dy else im.copy()
        assert bottom_edge(cv) == GROUND, (i, bottom_edge(cv))
        fixed = False
        if not has_sash(cv, visible):
            cv = with_sash(cv, sash, cov)
            fixed = True
        cv.save(os.path.join(OUT_TRANS, 't%02d.png' % i))
        print('trans t%02d  <- %s  bottom %d  shift %+d -> %d%s' % (
            i, os.path.basename(f), b, dy, GROUND, '  + sash' if fixed else ''))


if __name__ == '__main__':
    main()
