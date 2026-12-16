# -*- coding: utf-8 -*-
"""把拿话筒版（assets/parts）的拆分图层还原成用户手绘的原图，去掉上次裁边后残留的膨胀环。

背景：
  v37 的 fix_outline.py 用整只角色的平帧轮廓 S 约束外扩：
      new_alpha = min(padded, max(raw, S))
  「在 S 之内」被当成了「压在别的部件下面」，但 S 是整只角色的轮廓：
  手臂下方是身体/尾巴（S 也是不透明的），于是手臂层外扩出来的那圈「外推黑边」被留了下来。
  静止时这圈黑边叠在手臂轮廓上只是让线变粗一点；手臂一摆动，它跟着转出来，
  就成了手臂下方的「残线条」；头层被话筒/手压住的位置同样留了一圈外推色，
  话筒一摆动就从后面露出「遗留的突起」。

做法：
  直接把 01~09 图层还原成 assets/parts_raw 的原始 alpha + 原始 RGB，
  10_tail 用新尾巴原图 stand_raw/IMG_9188.PNG（和站立版同一张源图）。
  11_mouth / 13_nose_mic / 10_sash 不动（本来就没膨胀过）。
  原始图层合成的整只角色与手绘平帧 char.png 逐像素一致（除嘴/鼻两层），
  所以静止画面与手绘完全一致，旋转时也不会再带出多余像素。

备份：assets/_archive/padded_v2/parts/（首次运行时写入，可回滚到 v37 的成品层）。
"""
import os
import shutil

import numpy as np
from PIL import Image

W, H = 409, 520
ARCHIVE = 'assets/_archive/padded_v2'
PARTS_RAW = 'assets/parts_raw'
TAIL_RAW = 'assets/forms/stand_raw/IMG_9188.PNG'

RESET_MAP = {
    '01_body.png':   os.path.join(PARTS_RAW, '01_body.png'),
    '02_head.png':   os.path.join(PARTS_RAW, '02_head.png'),
    '03_foot_r.png': os.path.join(PARTS_RAW, '03_foot_r.png'),
    '04_foot_l.png': os.path.join(PARTS_RAW, '04_foot_l.png'),
    '05_arm_l.png':  os.path.join(PARTS_RAW, '05_arm_l.png'),
    '06_hand_l.png': os.path.join(PARTS_RAW, '06_hand_l.png'),
    '07_arm_r.png':  os.path.join(PARTS_RAW, '07_arm_r.png'),
    '08_mic.png':    os.path.join(PARTS_RAW, '08_mic.png'),
    '09_hand_r.png': os.path.join(PARTS_RAW, '09_hand_r.png'),
    '10_tail.png':   TAIL_RAW,
}


def backup_once():
    if os.path.isdir(ARCHIVE):
        print('backup exists:', ARCHIVE)
        return
    os.makedirs(ARCHIVE, exist_ok=True)
    shutil.copytree('assets/parts', os.path.join(ARCHIVE, 'parts'))
    print('backup ->', ARCHIVE)


def main():
    backup_once()
    for name, src in RESET_MAP.items():
        dst = os.path.join('assets/parts', name)
        raw = Image.open(src).convert('RGBA')
        assert raw.size == (W, H), (src, raw.size)
        # 与原成品对比一下变化量，便于日志核对
        cur = np.array(Image.open(dst).convert('RGBA')).astype(np.int16)
        new = np.array(raw).astype(np.int16)
        trimmed = int(((cur[:, :, 3] > 0) & (new[:, :, 3] == 0)).sum())
        restored = int(((cur[:, :, 3] != new[:, :, 3])).sum())
        if not os.access(dst, os.W_OK):
            os.chmod(dst, 0o666)
        raw.save(dst)
        print('  %-14s <- %-38s alpha_changed=%5d trimmed=%5d opaque %5d -> %5d' % (
            name, os.path.relpath(src), restored, trimmed,
            int((cur[:, :, 3] >= 128).sum()), int((new[:, :, 3] >= 128).sum())))


if __name__ == '__main__':
    main()
