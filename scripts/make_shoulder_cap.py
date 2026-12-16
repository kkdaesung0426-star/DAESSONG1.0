# -*- coding: utf-8 -*-
"""生成站立版「肩部补缝层」assets/forms/stand/00_shoulder_cap.png（v44）。

问题（v40~v43）：
  站立版手绘原始层在拆层时把「兜帽下巴黑线」和「大臂肩顶」共用的那段黑线从中间切开，
  两层各剩半透明边缘，静止时接缝处缺 19px 实心黑线（F0）。之前靠「手臂绕肩转
  0..11° + 随手臂转的补缝黑块 00_shoulder_root.png」去补，但手臂/头顶一动，补缝块
  自己的直边就在兜帽下缘露出来，成了用户反复看到的「多余黑点」。

v44 做法（按用户要求把画面左大臂肩膀与头连接处钉住）：
  1. 站立版画面左臂锁死：style.css `.rig-stand .g-arm-l { animation: none !important }`，
     不再绕肩转（跳舞只保留手绕腕的 hand-wave），肩顶位置固定；
  2. 站立版头部的摆动/点拍也钉在「兜帽下巴 + 大臂肩顶」的接缝点 (157,288)：
     `.rig-stand .p-head { transform-origin: 38.39% 55.38% }`，并改用不带 translateY 的
     stand 专用关键帧（head-idle-stand / head-sing-stand / head-dance-stand /
     pre-sing-head-stand，只有 ±1.4°/±2.6°/±3°/1.2° 的纯转动）。头绕接缝点转，兜帽下巴
     与肩顶始终贴合，不再抬起头把接缝拉开；
  3. 剩下的只有拆层本身切掉的 19px 共用黑线（F0：手绘平帧黑线实心、但静止合成 alpha<230
     的像素）。把 F0 原样（取手绘平帧颜色/alpha）做成一张**静态**补缝层，挂在手臂组内、
     大臂之上、头之下；位置就在接缝点旁（bbox x149..155 y288..292），头绕接缝点转时
     它几乎不动，静止与平帧逐像素一致，不会再露出多余黑块。
"""
import numpy as np
from PIL import Image

W, H = 409, 520
FLAT = 'assets/forms/sing_raw/IMG_9263(1).PNG'   # 站立手绘平帧（底边 440，与 stand 层同坐标）
OUT = 'assets/forms/stand/00_shoulder_cap.png'
LAYERS = ['09_tail', '01_body', '07_arm_r', '08_hand_r', '03_foot_r', '04_foot_l',
          '10_sash', '05_arm_l', '06_hand_l', '02_head']   # 站立版从底到顶的可见层
ZONE = (130, 178, 268, 306)                      # 肩部接缝区 x0,x1,y0,y1
DARK_RGB = 110
SOLID_A = 230        # 平帧「实心黑」的 alpha 下限
SURE_A = 200         # 合成 alpha 低于它算「不足 / 有缝」


def main():
    flat = np.array(Image.open(FLAT).convert('RGBA'))
    assert flat.shape[:2] == (H, W), flat.shape
    D = (flat[:, :, 3] >= SOLID_A) & (flat[:, :, :3].max(axis=2) <= DARK_RGB)

    comp = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for n in LAYERS:
        comp.alpha_composite(Image.open('assets/forms/stand/%s.png' % n).convert('RGBA'))
    rest_a = np.array(comp)[:, :, 3]

    zone = np.zeros((H, W), bool)
    x0, x1, y0, y1 = ZONE
    zone[y0:y1, x0:x1] = True

    F0 = D & (rest_a < SOLID_A) & zone
    ys, xs = np.nonzero(F0)
    print('cap(F0) = %d px  bbox x %d..%d  y %d..%d  (alpha<SURE_A: %d, alpha<128: %d)' % (
        int(F0.sum()), xs.min(), xs.max(), ys.min(), ys.max(),
        int((D & (rest_a < SURE_A) & zone).sum()),
        int((D & (rest_a < 128) & zone).sum())))

    out = np.zeros((H, W, 4), dtype=np.uint8)
    out[F0] = flat[F0]
    Image.fromarray(out, 'RGBA').save(OUT)
    print('saved', OUT)


if __name__ == '__main__':
    main()
