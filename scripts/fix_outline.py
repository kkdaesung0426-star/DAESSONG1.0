# -*- coding: utf-8 -*-
"""把「站立版 (assets/forms/stand)」里被外扩的描边收回来。

注意（v38 后续）：拿话筒版 assets/parts 后来发现「在平帧轮廓 S 之内就保留外扩」这条规则
会把外扩出来的外推黑边留在手臂下方/头被话筒遮住的位置，手一动就露出残线和突起；
现在 assets/parts 已由 restore_parts_raw.py 完全还原成原始手绘图层（不再走本脚本）。
本脚本对 parts、stand 都已无实际作用（原始层跑一遍结果不变），保留向下兼容。
（v39 起 assets/forms/stand 也已由 restore_stand_raw.py 还原为手绘原始层：
  站立版身体右缘压在沉在 body 后面的左臂上，S 内保留的外扩环会让右侧身体与腿部线条又粗又毛。）

背景：
  早先为了消除分部旋转时的亚像素接缝，给每个拆分部件的 alpha 做了 3px 膨胀 + 边缘色外推
  （MaxFilter(7) + 8 邻域填色）。接缝确实没了，但膨胀是「四周都长」：落在角色外轮廓上的
  那 3px 把黑描边也一起加粗了（手绘平帧 / 过渡帧 t00..t08 / 坐姿 milktea 没有外扩），
  于是唱歌形态与站立形态的描边比过渡动画粗了一大截（实测暗线中位数 9px vs 6px）。

做法（只裁外圈，不动接缝保护）：
  对每个被外扩过的图层，用「整只角色的平帧轮廓」S（alpha 0~255）来约束 alpha：
      new_alpha = min( padded_alpha, max( raw_alpha, S ) )
    - raw 像素（raw_alpha>0）：轮廓边缘恢复成手绘原始 alpha（外轮廓与平帧逐像素一致），
      被其他部件压住的内部半透明边仍保留膨胀（接缝保护不丢）；
    - 外扩环（raw_alpha==0）：在 S 之外的直接裁成透明（这就是变粗的那圈），
      S 之内（压在别的部件下面的部分）原样保留。
  RGB 不动，仍用成品图层里的颜色（外推色 / 纯色尾巴）。

  平帧轮廓来源：
    mic   —— assets/char.png（与 sing_raw/IMG_9255(1).PNG 逐像素一致，t00 的原始平帧）
    stand —— assets/forms/sing_raw/IMG_9263(1).PNG（t08 的原始平帧，底边 440 与源图层同坐标）
    parts/10_tail 的原始层用 stand_raw/IMG_9188.PNG（用户补发的新尾巴，与站立版同一张源图）

不改动：stand/02_head（本来就是原始层，没膨胀过）、10_sash（thin_sash.py 的产物）、
        11~14 五官层、parts/11_mouth、parts/13_nose_mic。
备份：assets/_archive/outline_v1/{parts,stand}/（首次运行时写入，可随时回滚）。
"""
import os
import shutil

import numpy as np
from PIL import Image

W, H = 409, 520
ARCHIVE = 'assets/_archive/outline_v1'

PARTS_RAW = 'assets/parts_raw'
STAND_RAW = 'assets/forms/stand_raw'

# 拿话筒版：成品层 -> 原始层
PARTS_MAP = {
    '01_body.png':   os.path.join(PARTS_RAW, '01_body.png'),
    '02_head.png':   os.path.join(PARTS_RAW, '02_head.png'),
    '03_foot_r.png': os.path.join(PARTS_RAW, '03_foot_r.png'),
    '04_foot_l.png': os.path.join(PARTS_RAW, '04_foot_l.png'),
    '05_arm_l.png':  os.path.join(PARTS_RAW, '05_arm_l.png'),
    '06_hand_l.png': os.path.join(PARTS_RAW, '06_hand_l.png'),
    '07_arm_r.png':  os.path.join(PARTS_RAW, '07_arm_r.png'),
    '08_mic.png':    os.path.join(PARTS_RAW, '08_mic.png'),
    '09_hand_r.png': os.path.join(PARTS_RAW, '09_hand_r.png'),
    '10_tail.png':   os.path.join(STAND_RAW, 'IMG_9188.PNG'),   # 新尾巴源图（parts_raw 里是旧尾巴）
}

# 站立版：成品层 -> 原始层（stand_raw 的文件名按包围盒一一对应）
STAND_MAP = {
    '01_body.png':   os.path.join(STAND_RAW, 'IMG_9185.PNG'),
    '03_foot_r.png': os.path.join(STAND_RAW, 'IMG_9184.PNG'),
    '04_foot_l.png': os.path.join(STAND_RAW, 'IMG_9183.PNG'),
    '05_arm_l.png':  os.path.join(STAND_RAW, 'IMG_9182.PNG'),
    '06_hand_l.png': os.path.join(STAND_RAW, 'IMG_9181.PNG'),
    '07_arm_r.png':  os.path.join(STAND_RAW, 'IMG_9187.PNG'),
    '08_hand_r.png': os.path.join(STAND_RAW, 'IMG_9186.PNG'),
    '09_tail.png':   os.path.join(STAND_RAW, 'IMG_9188.PNG'),
}

SIL_MIC = 'assets/char.png'
SIL_STAND = 'assets/forms/sing_raw/IMG_9263(1).PNG'


def alpha_of(path):
    a = np.array(Image.open(path).convert('RGBA'))
    assert a.shape[:2] == (H, W), (path, a.shape)
    return a[:, :, 3].astype(np.int16)


def backup_once():
    if os.path.isdir(ARCHIVE):
        print('backup exists:', ARCHIVE)
        return
    os.makedirs(os.path.join(ARCHIVE), exist_ok=True)
    for name, folder in (('parts', 'assets/parts'), ('stand', 'assets/forms/stand')):
        dst = os.path.join(ARCHIVE, name)
        shutil.copytree(folder, dst)
    print('backup ->', ARCHIVE)


def process(folder, mapping, sil_alpha, header):
    print('\n== %s ==   silhouette=%s  (opaque px=%d)' % (header, sil_alpha, int((sil_alpha >= 128).sum())))
    for name, raw_path in mapping.items():
        dst = os.path.join(folder, name)
        raw_path = os.path.abspath(raw_path) if os.path.exists(raw_path) else raw_path
        a_raw = alpha_of(raw_path)
        im = Image.open(dst).convert('RGBA')
        a = np.array(im).astype(np.int16)
        a_pad = a[:, :, 3]
        # 只处理确实被外扩过的层（外扩环存在才动手；幂等：第二遍跑不会再变）
        ring = (a_pad > 0) & (a_raw == 0)
        out_alpha = np.minimum(a_pad, np.maximum(a_raw, sil_alpha))
        out_alpha = np.clip(out_alpha, 0, 255).astype(np.uint8)
        changed = int((out_alpha != a_pad).sum())
        trimmed = int(((a_pad > 0) & (out_alpha == 0)).sum())
        # 外轮廓恢复为 raw 的像素数（raw>0 且被外扩抬高的）
        restored = int(((a_raw > 0) & (out_alpha < a_pad)).sum())
        a[:, :, 3] = out_alpha
        out = Image.fromarray(a.astype(np.uint8), 'RGBA')
        if not os.access(dst, os.W_OK):
            os.chmod(dst, 0o666)
        out.save(dst)
        print('  %-14s ring=%5d  changed=%5d  trimmed=%5d  restore_edge=%4d  opaque %5d -> %5d' % (
            name, int(ring.sum()), changed, trimmed, restored,
            int((a_pad >= 128).sum()), int((out_alpha >= 128).sum())))


def main():
    backup_once()
    process('assets/parts', PARTS_MAP, alpha_of(SIL_MIC), 'mic  assets/parts')
    process('assets/forms/stand', STAND_MAP, alpha_of(SIL_STAND), 'stand  assets/forms/stand')


if __name__ == '__main__':
    main()
