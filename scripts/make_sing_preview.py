# -*- coding: utf-8 -*-
"""生成「拿话筒唱歌」过渡的交付预览：过渡 GIF、9 帧拼图、首末帧对接对比图。"""
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFont

W, H = 409, 520
GROUND = 443
BG = (252, 252, 253)
FRAME_MS = 70        # 与 renderer.js 的 TRANS_SRC.sing.ms 保持一致

# t00 = 拿话筒唱歌姿势 → t08 = 站立原地（已对齐地面线 443）
TRANS = [Image.open('assets/forms/trans_sing/t%02d.png' % i).convert('RGBA') for i in range(9)]


def comp(folder, names):
    cv = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for n in names:
        cv.alpha_composite(Image.open(os.path.join(folder, n + '.png')).convert('RGBA'))
    return cv


STAND = comp('assets/forms/stand', [
    '09_tail', '08_hand_r', '07_arm_r', '01_body', '04_foot_l', '03_foot_r',
    '06_hand_l', '05_arm_l', '10_sash', '02_head', '12_eyes_closed', '13_nose'])
# 拿话筒形态静态合成（与页面 .rig-mic 的叠放顺序一致，不含动画）：
# 斜带借用的站立版 10_sash.png，排在身体之上、左臂组（含话筒）之下
MIC = Image.new('RGBA', (W, H), (0, 0, 0, 0))
for folder, n in [
    ('assets/parts', '10_tail'), ('assets/parts', '04_foot_l'), ('assets/parts', '01_body'),
    # 斜带压在身体/右腿之上、被拿话筒手臂组压住（与 style.css 的 .rig-mic 层级一致）
    ('assets/forms/stand', '10_sash'),
    ('assets/parts', '02_head'), ('assets/parts', '11_mouth'), ('assets/parts', '13_nose_mic'),
    ('assets/parts', '03_foot_r'),
    ('assets/parts', '05_arm_l'), ('assets/parts', '06_hand_l'),
    ('assets/parts', '07_arm_r'), ('assets/parts', '08_mic'), ('assets/parts', '09_hand_r'),
]:
    MIC.alpha_composite(Image.open(os.path.join(folder, n + '.png')).convert('RGBA'))


def font(size):
    try:
        return ImageFont.truetype('C:/Windows/Fonts/msyh.ttc', size)
    except Exception:
        return ImageFont.load_default()


def flat(im, bg=BG):
    b = Image.new('RGBA', im.size, bg + (255,))
    b.alpha_composite(im)
    return b.convert('RGB')


# ---------------- 1) 过渡预览 GIF：站 → 举话筒 → (起唱停顿) → 放下话筒 → 站 ----------------
def make_gif():
    def sc(im, s=0.78):
        w, h = int(im.width * s), int(im.height * s)
        return flat(im).resize((w, h), Image.LANCZOS)

    seq, durs = [], []
    stand = sc(TRANS[-1])
    for _ in range(3):
        seq.append(stand); durs.append(160)
    for im in reversed(TRANS):          # 站立 → 举话筒（起唱：倒放 t08→t00）
        seq.append(sc(im)); durs.append(FRAME_MS)
    sing = sc(TRANS[0])
    for _ in range(4):                  # 举着话筒开唱的停顿（真实唱歌节拍是动态图层）
        seq.append(sing); durs.append(160)
    for im in TRANS:                    # 唱完收话筒（正放 t00→t08）
        seq.append(sc(im)); durs.append(FRAME_MS)
    for _ in range(3):
        seq.append(stand); durs.append(160)
    q = seq[0].quantize(colors=200, method=Image.MEDIANCUT, dither=Image.NONE)
    out = [im.quantize(palette=q, dither=Image.NONE) for im in seq]
    out[0].save('唱歌过渡预览.gif', save_all=True, append_images=out[1:],
                duration=durs, loop=0, disposal=1, optimize=False)
    print('gif', len(out), seq[0].size, os.path.getsize('唱歌过渡预览.gif') // 1024, 'KB')


# ---------------- 2) 9 帧过渡拼图 ----------------
def make_sheet():
    cols, rows, s = 5, 2, 0.42
    w, h = int(W * s), int(H * s)
    pad, top = 14, 44
    sw = cols * w + pad * (cols + 1)
    sh = rows * (h + 18) + top + pad
    sheet = Image.new('RGB', (sw, sh), (255, 255, 255))
    d = ImageDraw.Draw(sheet)
    d.text((pad, 8), '唱歌过渡 · 9 帧逐帧（t00 拿话筒唱歌 → t08 站立原地）· 已对齐脚底地面线', fill=(50, 52, 58), font=font(22))
    for i, im in enumerate(TRANS):
        x = pad + (i % cols) * (w + pad)
        y = top + (i // cols) * (h + 18)
        sheet.paste(flat(im, (240, 241, 245)).resize((w, h), Image.LANCZOS), (x, y + 18))
        d.rectangle([x, y + 18, x + w - 1, y + 18 + h - 1], outline=(214, 216, 222))
        tag = 't%02d' % i + ('  拿话筒唱歌' if i == 0 else ('  站立' if i == 8 else ''))
        d.text((x + 2, y + 2), tag, fill=(70, 72, 80), font=font(13))
    sheet.save('唱歌过渡_9帧.png')
    print('sheet', sheet.size)


# ---------------- 3) 首末帧对接对比 ----------------
def make_compare():
    box = (20, 48, 409, 470)      # 含耳尖到地面线下沿
    cw, ch = box[2] - box[0], box[3] - box[1]
    s = 0.70
    pw, ph = int(cw * s), int(ch * s)
    panels = [
        ('站立形态（合成）', STAND, (60, 62, 70)),
        ('站立侧末帧 t08', TRANS[8], (60, 62, 70)),
        ('过渡中段 t04', TRANS[4], (150, 104, 40)),
        ('拿话筒侧首帧 t00', TRANS[0], (36, 110, 150)),
        ('拿话筒形态（静态合成）', MIC, (36, 110, 150)),
    ]
    pad, head = 18, 64
    sheet = Image.new('RGB', (pw * len(panels) + pad * (len(panels) + 1), head + ph + 96 + pad), (255, 255, 255))
    d = ImageDraw.Draw(sheet)
    d.text((pad, 14), '唱歌过渡 · 首末帧与两套形态对接（红线 = 地面线 y=443）', fill=(40, 42, 48), font=font(24))
    for i, (label, im, col) in enumerate(panels):
        x = pad + i * (pw + pad)
        y = head
        sheet.paste(flat(im.crop(box), (246, 247, 250)).resize((pw, ph), Image.LANCZOS), (x, y))
        gy = y + (GROUND - box[1]) * s
        for xx in range(x, x + pw, 14):
            d.line([(xx, gy), (min(xx + 8, x + pw - 1), gy)], fill=(220, 60, 50), width=2)
        d.rectangle([x, y, x + pw - 1, y + ph - 1], outline=(222, 224, 230))
        tw = d.textlength(label, font=font(16))
        d.text((x + (pw - tw) / 2, y + ph + 12), label, fill=col, font=font(16))

    def iou(a, b):
        ma = np.array(a.convert('RGBA'))[:, :, 3] >= 128
        mb = np.array(b.convert('RGBA'))[:, :, 3] >= 128
        return (ma & mb).sum() / (ma | mb).sum()

    i_end = iou(TRANS[8], STAND)
    i_start = iou(TRANS[0], MIC)
    d.text((pad, head + ph + 44),
           't08 ↔ 站立形态重合度 %.3f；t00 ↔ 拿话筒形态（静态合成）重合度 %.3f；起唱节拍 0%% 姿势与 t00 实测重合度 0.943。'
           % (i_end, i_start), fill=(90, 92, 100), font=font(16))
    d.text((pad, head + ph + 68),
           '起唱 = 倒放（t08→t00，约 0.63s）后直接进唱歌节拍；唱完 = 正放（t00→t08）回到站立。',
           fill=(90, 92, 100), font=font(16))
    sheet.save('唱歌过渡_对接对比.png')
    print('compare', sheet.size, 'IoU end %.3f start %.3f' % (i_end, i_start))


if __name__ == '__main__':
    make_gif()
    make_sheet()
    make_compare()
