# -*- coding: utf-8 -*-
"""躺下睡觉 v3：整身放倒 90°（仰躺），头组反向回旋让脸更朝前。"""
import os
from PIL import Image

D = os.path.dirname(os.path.abspath(__file__))
S = os.path.join(D, 'assets', 'forms', 'stand')
W, H = 409, 520
NECK = (235.0, 279.0)
PAD = 200  # 旋转时的保护边


def load(n):
    return Image.open(os.path.join(S, n + '.png')).convert('RGBA')


def stack(names, pad=0, size=(W, H)):
    cv = Image.new('RGBA', (size[0] + pad * 2, size[1] + pad * 2), (0, 0, 0, 0))
    for n in names:
        cv.alpha_composite(load(n), (pad, pad))
    return cv


def lay(head_back=38.0):
    body = stack(['09_tail', '01_body', '03_foot_r', '04_foot_l',
                  '05_arm_l', '06_hand_l', '07_arm_r', '08_hand_r', '10_sash'])
    head = stack(['02_head', '12_eyes_closed', '13_nose'], pad=PAD)

    body_l = body.rotate(90, expand=True)                       # 520 x 409
    head_r = head.rotate(90 - head_back, resample=Image.BICUBIC,
                         center=(NECK[0] + PAD, NECK[1] + PAD), expand=False)
    head_l = head_r.crop((PAD, PAD, PAD + 520, PAD + 409))

    out = Image.new('RGBA', (520, 409), (0, 0, 0, 0))
    out.alpha_composite(body_l, (0, 0))
    out.alpha_composite(head_l, (0, 0))
    return out


if __name__ == '__main__':
    for hb in (0, 25, 38, 50):
        im = lay(hb)
        bb = im.getbbox()
        bg = Image.new('RGBA', (520, 409), (246, 246, 248, 255))
        bg.alpha_composite(im)
        bg.convert('RGB').save(os.path.join(D, '_frames', '_lie_v3_%d.png' % hb))
        print(hb, 'bbox', bb, 'w/h', bb[2] - bb[0], bb[3] - bb[1])
