# -*- coding: utf-8 -*-
"""把站立版（assets/forms/stand）的拆分图层还原成用户手绘的原始层，去掉残留的膨胀环。

背景（同 restore_parts_raw.py 的 v38 记录）：
  v37 的 fix_outline.py 用整只角色的平帧轮廓 S 约束外扩：
      new_alpha = min(padded_alpha, max(raw_alpha, S))
  「在 S 之内」被当成了「压在别的部件下面」，但 S 是整只角色的轮廓：
  身体右缘压在左臂（g-arm-r，z=2，沉在 body z=3 后面）上，身体层外扩出来的那圈
  「外推黑边」因为落在 S 内而被保留了下来 → 画面右侧的身体与腿部轮廓线又粗又毛，
  和右侧手臂细而平滑的手绘线完全不均匀。

做法：
  直接把 01_body / 03_foot_r / 04_foot_l / 05_arm_l / 06_hand_l / 07_arm_r / 08_hand_r /
  09_tail 还原成 assets/forms/stand_raw 的原始 alpha + 原始 RGB。
  10_sash 是 thin_sash.py 的产物、02_head 本来就是原始层、11~14 是五官层，都不动。
  原始图层合成的整只角色与手绘平帧 IMG_9263 轮廓逐像素一致。

备份：assets/_archive/padded_v2/stand/（首次运行时写入，可回滚到 v37 的成品层）。
"""
import os
import shutil

import numpy as np
from PIL import Image

W, H = 409, 520
ARCHIVE = 'assets/_archive/padded_v2'
STAND_RAW = 'assets/forms/stand_raw'

RESET_MAP = {
    '01_body.png':   'IMG_9185.PNG',
    '03_foot_r.png': 'IMG_9184.PNG',
    '04_foot_l.png': 'IMG_9183.PNG',
    '05_arm_l.png':  'IMG_9182.PNG',
    '06_hand_l.png': 'IMG_9181.PNG',
    '07_arm_r.png':  'IMG_9187.PNG',
    '08_hand_r.png': 'IMG_9186.PNG',
    '09_tail.png':   'IMG_9188.PNG',
}


def backup_once():
    dst = os.path.join(ARCHIVE, 'stand')
    if os.path.isdir(dst):
        print('backup exists:', dst)
        return
    os.makedirs(ARCHIVE, exist_ok=True)
    shutil.copytree('assets/forms/stand', dst)
    print('backup ->', dst)


def main():
    backup_once()
    for name, srcname in RESET_MAP.items():
        src = os.path.join(STAND_RAW, srcname)
        dst = os.path.join('assets/forms/stand', name)
        raw = Image.open(src).convert('RGBA')
        assert raw.size == (W, H), (src, raw.size)
        cur = np.array(Image.open(dst).convert('RGBA')).astype(np.int16)
        new = np.array(raw).astype(np.int16)
        trimmed = int(((cur[:, :, 3] > 0) & (new[:, :, 3] == 0)).sum())
        restored = int((cur[:, :, 3] != new[:, :, 3]).sum())
        if not os.access(dst, os.W_OK):
            os.chmod(dst, 0o666)
        raw.save(dst)
        print('  %-14s <- %-38s alpha_changed=%5d trimmed=%5d opaque %5d -> %5d' % (
            name, os.path.relpath(src), restored, trimmed,
            int((cur[:, :, 3] >= 128).sum()), int((new[:, :, 3] >= 128).sum())))


if __name__ == '__main__':
    main()
