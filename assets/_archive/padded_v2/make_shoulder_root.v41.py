# -*- coding: utf-8 -*-
"""生成站立版「肩根填充层」assets/forms/stand/00_shoulder_root.png。

问题（v40）：
  v39 把站立版还原成手绘原始层后，肩顶黑线与兜帽下缘黑块之间的「连接处」在实际渲染里
  缺了一块：手绘平帧 IMG_9263 里肩线黑线顶端是一路向上连进兜帽黑块的（x149..155, y288..291
  一带是实心黑），但拆层时 02_head 与 05_arm_l 都从这条共用黑线中间切开，两边各剩半透明
  边缘 —— 静止时那里就是浅色小缺口；手臂一摆（arm-idle 0..3.5° / arm-wave 4..11°）或
  头一转（head-idle / head-dance / head-sing），缺口被拉开，肩和头就「脱节」了。

做法（和拿话筒版尾根填充层 make_tail_root.py 同一思路，不动手绘层）：
  1. 静止缺口 F0 = 手绘平帧里的实心黑线像素中，静止合成 alpha 不足 200 的那些；
  2. 扫描全部动作相位（手臂 θ、头 φ/ty），把「平帧实心黑、但该相位合成为空/半透明」的
     像素按 -θ 逆旋转回静止手臂坐标系（填充层挂在 g-arm-l 组里随手臂转）累加成 F；
  3. F 里只保留与 F0 连通的像素 —— 头部外轮廓随头转动扫过的区域（兜帽左缘）离肩顶远、
     不连通，自动排除，避免「头一转，原位置留下黑残影」。
  4. （v41）F 再与手绘平帧的黑线实心像素 D 取交集：并集条带里靠外的那 1~2px 在静止 /
     手臂归位（arm 0°）时不被头层盖住，会沿兜帽左外缘露出锯齿黑边（"滑动时又冒出黑点"）。
     裁到 D 之后，静止可见的只有 F0 那 18 颗真缺口像素，其余角度由手臂自己转上去补住。
  填充像素值直接取手绘平帧（那一块本来就是黑线）→ 静止补完与平帧一致。

  动作角度取自 style.css：
    arm-idle 0..3.5° / arm-wave 4..11° / pre-sing-arm 0..1°  → θ ∈ [0, 11] 步长 0.5°
    hand-wave -4..3°（手不经过肩部，扫进来只为并集稳妥）
    head-idle -1.4..0 (ty 0..-1) / head-dance -3..3 (ty 0..-2) / head-sing -2.6..0 (ty 0..-2)
      / pre-sing-head 0..1.2 (ty 0..-3.2)  → φ ∈ [-3, 3] 步长 0.5°，ty ∈ [0, -3.2] 步长 0.4
"""
from collections import deque

import numpy as np
from PIL import Image, ImageFilter

W, H = 409, 520
ARM_PIVOT = (170, 296)
HEAD_PIVOT = (235, 279)
HAND_PIVOT = (159, 336)
FLAT = 'assets/forms/sing_raw/IMG_9263(1).PNG'   # 站立手绘平帧（底边 440，与 stand 层同坐标）
OUT = 'assets/forms/stand/00_shoulder_root.png'
REGION = (130, 178, 268, 306)                     # 肩部目标区域 x0,x1,y0,y1（raw 坐标）
DARK_RGB = 110
SOLID_A = 230        # 平帧「实心黑」的 alpha 下限
SURE_A = 200         # 合成 alpha 低于它算「不足 / 有缝」


def L(n):
    return Image.open('assets/forms/stand/%s.png' % n).convert('RGBA')


def rot(im, cx, cy, deg, dy=0.0):
    out = im
    if abs(deg) > 1e-6:
        out = out.rotate(-deg, center=(cx, cy), resample=Image.BICUBIC)
    if abs(dy) > 1e-6:
        out = out.transform(out.size, Image.AFFINE, (1, 0, 0, 0, 1, dy), resample=Image.BICUBIC)
    return out


def al(im):
    return np.array(im)[:, :, 3]


def main():
    flat = np.array(Image.open(FLAT).convert('RGBA')).astype(np.int16)
    assert flat.shape[:2] == (H, W), flat.shape
    reg = np.zeros((H, W), bool)
    x0, x1, y0, y1 = REGION
    reg[y0:y1, x0:x1] = True
    D = (flat[:, :, 3] >= SOLID_A) & (flat[:, :, :3].max(axis=2) <= DARK_RGB) & reg

    # 静态层：填充层在 g-arm-l 组内 arm_l 之下；组整体压着 body、被 sash / head 压着
    base_a = np.zeros((H, W), np.uint8)
    for n in ('09_tail', '07_arm_r', '08_hand_r', '01_body', '04_foot_l', '03_foot_r'):
        base_a = np.maximum(base_a, al(L(n)))
    sash_a = al(L('10_sash'))
    arm_l, hand_l, head = L('05_arm_l'), L('06_hand_l'), L('02_head')
    static_a = np.maximum(base_a, sash_a)

    thetas = np.arange(0.0, 11.001, 0.5)
    phis = np.arange(-3.0, 3.001, 0.5)
    tys = np.arange(0.0, -3.21, -0.4)
    hds = (-4.0, -2.0, 0.0, 3.0)

    arm_a = {}
    for th in thetas:
        m = al(rot(arm_l, *ARM_PIVOT, float(th)))
        for hd in hds:
            m = np.maximum(m, al(rot(rot(hand_l, *HAND_PIVOT, hd), *ARM_PIVOT, float(th))))
        arm_a[float(th)] = m
    head_a = {}
    for ph in phis:
        for ty in tys:
            head_a[(float(ph), float(ty))] = al(rot(head, *HEAD_PIVOT, float(ph), float(ty)))

    rest_a = np.maximum(np.maximum(static_a, arm_a[0.0]), head_a[(0.0, 0.0)])
    F0 = D & (rest_a < SURE_A)

    yy, xx = np.mgrid[0:H, 0:W]
    F = F0.copy()
    n_cases = 0
    for th in thetas:
        th = float(th)
        am = arm_a[th]
        rad = np.deg2rad(th)
        c, s = np.cos(rad), np.sin(rad)
        dx = (xx - ARM_PIVOT[0]).astype(np.float64)
        dy = (yy - ARM_PIVOT[1]).astype(np.float64)
        sx = np.rint(ARM_PIVOT[0] + dx * c + dy * s).astype(np.int32)
        sy = np.rint(ARM_PIVOT[1] - dx * s + dy * c).astype(np.int32)
        inb = (sx >= 0) & (sx < W) & (sy >= 0) & (sy < H)
        pre = np.maximum(static_a, am)
        for hm in head_a.values():
            miss = D & (np.maximum(pre, hm) < SURE_A)
            if not miss.any():
                continue
            n_cases += 1
            my, mx = np.nonzero(miss)
            tx, ty2 = sx[my, mx], sy[my, mx]
            good = (tx >= 0) & (tx < W) & (ty2 >= 0) & (ty2 < H)
            F[ty2[good], tx[good]] = True

    # 只保留与静止缺口 F0 8 连通的像素（排除头部外轮廓扫掠区）
    keep = np.zeros((H, W), bool)
    dq = deque()
    for y, x in zip(*np.nonzero(F0 & F)):
        keep[y, x] = True
        dq.append((y, x))
    while dq:
        y, x = dq.popleft()
        for ddy in (-1, 0, 1):
            for ddx in (-1, 0, 1):
                ny, nx = y + ddy, x + ddx
                if 0 <= ny < H and 0 <= nx < W and F[ny, nx] and not keep[ny, nx]:
                    keep[ny, nx] = True
                    dq.append((ny, nx))
    dropped = int((F & ~keep).sum())
    F = keep
    # v41：填充像素必须落在手绘平帧的黑线实心像素 D 里（按静止手臂坐标取，填充层 θ=0 时
    # 与画布同坐标）。否则同一条带在静止 / 手归位时会被头层盖不住，沿兜帽左外缘露出 1~2px
    # 的锯齿状黑边（就是"滑动时原本位置又冒出黑点"）。裁掉后静止可见的只有真正缺口的
    # 那几颗像素；其余角度由手臂自己转上去补住。
    F &= D

    ys, xs = np.nonzero(F)
    print('cases=%d  F0=%d px  F_all=%d  dropped(扫掠区)=%d  F=%d px  bbox x %d..%d y %d..%d' % (
        n_cases, int(F0.sum()), int(keep.sum()) + dropped, dropped, int(F.sum()),
        xs.min(), xs.max(), ys.min(), ys.max()))

    out = np.zeros((H, W, 4), dtype=np.uint8)
    out[F] = flat[F].astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(OUT)
    print('saved', OUT)
    for y in range(280, 298):
        row = ''
        for x in range(140, 172):
            row += '#' if F[y, x] else ('o' if D[y, x] else '.')
        print('%3d %s' % (y, row))


if __name__ == '__main__':
    main()
