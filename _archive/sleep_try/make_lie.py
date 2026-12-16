# -*- coding: utf-8 -*-
"""躺下睡觉：用 stand 分层素材手动摆出侧躺基础姿态（单帧试摆）。"""
import os
from PIL import Image

D = os.path.dirname(os.path.abspath(__file__))
S = os.path.join(D, 'assets', 'forms', 'stand')
W, H = 409, 520

HEAD_PIVOT = (222.5, 184.0)   # 头组公共旋转轴
BODY_PIVOT = (235.0, 334.0)   # 身体组公共旋转轴


def load(name):
    return Image.open(os.path.join(S, name + '.png')).convert('RGBA')


def center(im):
    bb = im.getbbox()
    return ((bb[0] + bb[2]) / 2.0, (bb[1] + bb[3]) / 2.0)


def xf(im, angle=0.0, pivot=None, offset=(0, 0), scale=1.0):
    """绕 pivot 旋转 + 缩放，再整体平移 offset。"""
    out = im
    piv = pivot or center(im)
    if scale != 1.0:
        out = out.resize((int(round(W * scale)), int(round(H * scale))), Image.LANCZOS)
        piv = (piv[0] * scale, piv[1] * scale)
    if angle:
        out = out.rotate(angle, resample=Image.BICUBIC, center=piv, expand=False)
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sh.alpha_composite(out, (int(round(offset[0])), int(round(offset[1]))))
    return sh


# 头组：统一 rot / offset
HEAD_ROT = -18.0
HEAD_OFF = (-84.0, 110.0)     # 头中心 (222.5,184) -> (138.5, 294)

# 身体组
BODY_ROT = -10.0
BODY_OFF = (38.0, 56.0)       # 身体中心 (235,334) -> (273, 390)


def build():
    cv = Image.new('RGBA', (W, H), (0, 0, 0, 0))

    def put(im):
        cv.alpha_composite(im)

    def head(name, extra=(0, 0), rot_extra=0.0, sc=1.0):
        put(xf(load(name), HEAD_ROT + rot_extra, HEAD_PIVOT,
               (HEAD_OFF[0] + extra[0], HEAD_OFF[1] + extra[1]), sc))

    def body(name, extra=(0, 0), rot_extra=0.0, sc=1.0):
        put(xf(load(name), BODY_ROT + rot_extra, BODY_PIVOT,
               (BODY_OFF[0] + extra[0], BODY_OFF[1] + extra[1]), sc))

    # 1 尾巴（垫在身下、向左伸出）
    put(xf(load('09_tail'), 30.0, None, (34.0, 62.0)))
    # 2 身体
    body('01_body')
    # 3 脚（朝右伸出）
    put(xf(load('03_foot_r'), -66.0, None, (78.0, 22.0)))
    put(xf(load('04_foot_l'), -78.0, None, (66.0, 52.0)))
    # 4 左臂：枕在头下
    put(xf(load('05_arm_l'), 58.0, None, (24.0, 86.0)))
    put(xf(load('06_hand_l'), 58.0, None, (-6.0, 96.0)))
    # 5 右臂：搭在肚皮上
    put(xf(load('07_arm_r'), -28.0, None, (44.0, 60.0)))
    put(xf(load('08_hand_r'), -28.0, None, (10.0, 88.0)))
    # 6 挎带
    body('10_sash')
    # 7 头 + 脸
    head('02_head')
    head('12_eyes_closed')
    head('13_nose')
    head('14_mouth')
    return cv


if __name__ == '__main__':
    im = build()
    bb = im.getbbox()
    print('bbox', bb, 'w/h', bb[2] - bb[0], bb[3] - bb[1])
    bg = Image.new('RGBA', (W, H), (246, 246, 248, 255))
    bg.alpha_composite(im)
    bg.convert('RGB').save(os.path.join(D, '_frames', '_lie_test.png'))
    im.save(os.path.join(D, '_frames', '_lie_test_alpha.png'))
