# -*- coding: utf-8 -*-
"""躺下睡觉 v4：横向排列（头在左、身在右），正面朝上 = 仰躺。"""
import os, sys
from PIL import Image

D = os.path.dirname(os.path.abspath(__file__))
S = os.path.join(D, 'assets', 'forms', 'stand')
W, H = 409, 520

HEAD_PIVOT = (222.5, 184.0)
BODY_PIVOT = (235.0, 334.0)


def load(n):
    return Image.open(os.path.join(S, n + '.png')).convert('RGBA')


def center(im):
    bb = im.getbbox()
    return ((bb[0] + bb[2]) / 2.0, (bb[1] + bb[3]) / 2.0)


def xf(im, angle=0.0, pivot=None, offset=(0, 0), scale=1.0):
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


def build(p):
    cv = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    hx, hy = p['head']
    ho = (hx - HEAD_PIVOT[0], hy - HEAD_PIVOT[1])
    bx, by = p['body']
    bo = (bx - BODY_PIVOT[0], by - BODY_PIVOT[1])

    def head(n, rot_extra=0.0, sc=1.0):
        cv.alpha_composite(xf(load(n), p['hrot'] + rot_extra, HEAD_PIVOT, ho, sc))

    def body(n, sc=1.0):
        cv.alpha_composite(xf(load(n), p['brot'], BODY_PIVOT, bo, sc))

    # 尾巴（身下向左）
    cv.alpha_composite(xf(load('09_tail'), p['tail_rot'],
                          None, (p['tail'][0] - 139.0, p['tail'][1] - 376.0)))
    body('01_body', p.get('body_sc', 1.0))
    # 脚（朝右伸展）
    cv.alpha_composite(xf(load('03_foot_r'), p['foot_r_rot'],
                          None, (p['foot_r'][0] - 285.5, p['foot_r'][1] - 400.5)))
    cv.alpha_composite(xf(load('04_foot_l'), p['foot_l_rot'],
                          None, (p['foot_l'][0] - 186.5, p['foot_l'][1] - 407.5)))
    # 左臂枕在头下
    cv.alpha_composite(xf(load('05_arm_l'), p['arm_l_rot'],
                          None, (p['arm_l'][0] - 159.5, p['arm_l'][1] - 324.0)))
    cv.alpha_composite(xf(load('06_hand_l'), p['arm_l_rot'],
                          None, (p['arm_l'][0] + 8 - 154.5, p['arm_l'][1] + 40 - 351.0)))
    # 右臂搭在肚皮上
    cv.alpha_composite(xf(load('07_arm_r'), p['arm_r_rot'],
                          None, (p['arm_r'][0] - 300.0, p['arm_r'][1] - 310.0)))
    cv.alpha_composite(xf(load('08_hand_r'), p['arm_r_rot'],
                          None, (p['arm_r'][0] + 10 - 314.5, p['arm_r'][1] + 36 - 338.0)))
    # 挎带
    body('10_sash', p.get('body_sc', 1.0))
    # 头 + 脸
    head('02_head')
    head('12_eyes_closed')
    head('13_nose')
    return cv


BASE = {
    'head': (150, 330), 'hrot': -16,
    'body': (288, 352), 'brot': -8, 'body_sc': 1.08,
    'tail': (108, 400), 'tail_rot': 34,
    'foot_r': (372, 336), 'foot_r_rot': -74,
    'foot_l': (378, 384), 'foot_l_rot': -92,
    'arm_l': (196, 402), 'arm_l_rot': 66,
    'arm_r': (302, 400), 'arm_r_rot': -40,
}

if __name__ == '__main__':
    p = dict(BASE)
    for kv in sys.argv[1:]:
        k, v = kv.split('=')
        if k in ('head', 'body', 'tail', 'foot_r', 'foot_l', 'arm_l', 'arm_r'):
            p[k] = tuple(int(x) for x in v.split(','))
        else:
            p[k] = float(v) if '.' in v else int(v)
    im = build(p)
    bb = im.getbbox()
    print('bbox', bb, 'w/h', bb[2] - bb[0], bb[3] - bb[1])
    bg = Image.new('RGBA', (W, H), (246, 246, 248, 255))
    bg.alpha_composite(im)
    bg.convert('RGB').save(os.path.join(D, '_frames', '_lie_v4.png'))
