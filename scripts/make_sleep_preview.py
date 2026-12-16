# -*- coding: utf-8 -*-
"""生成睡觉形态的交付预览：过渡 GIF、19 帧拼图、睡姿三态/泡泡循环对比图。"""
import os

from PIL import Image, ImageDraw, ImageFont

W, H = 409, 520
GROUND = 443
BG = (252, 252, 253)

# 过渡：t00 = 刚醒趴睡 → t18 = 站立原地（已对齐地面线）
TRANS = [Image.open('assets/forms/trans_sleep/t%02d.png' % i).convert('RGBA') for i in range(19)]
# 睡眠循环：s00=大泡泡(A) s01=中(B) s02=小(C)；播放顺序 C→B→A→B
S_A = Image.open('assets/forms/sleep/s00.png').convert('RGBA')
S_B = Image.open('assets/forms/sleep/s01.png').convert('RGBA')
S_C = Image.open('assets/forms/sleep/s02.png').convert('RGBA')
LOOP = [(S_C, 400), (S_B, 400), (S_A, 400), (S_B, 400)]


def comp(folder, names):
    cv = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for n in names:
        cv.alpha_composite(Image.open(os.path.join(folder, n + '.png')).convert('RGBA'))
    return cv


STAND = comp('assets/forms/stand', [
    '09_tail', '08_hand_r', '07_arm_r', '01_body', '04_foot_l', '03_foot_r',
    '06_hand_l', '05_arm_l', '10_sash', '02_head', '12_eyes_closed', '13_nose'])


def font(size):
    try:
        return ImageFont.truetype('C:/Windows/Fonts/msyh.ttc', size)
    except Exception:
        return ImageFont.load_default()


def flat(im, bg=BG):
    b = Image.new('RGBA', im.size, bg + (255,))
    b.alpha_composite(im)
    return b.convert('RGB')


# ---------------- 1) 过渡预览 GIF：站 → 躺下 → 泡泡循环 → 醒来站起 ----------------
def make_gif():
    def sc(im, s=0.78):
        w, h = int(im.width * s), int(im.height * s)
        return flat(im).resize((w, h), Image.LANCZOS)

    seq, durs = [], []
    stand = sc(TRANS[-1])
    for _ in range(3):
        seq.append(stand); durs.append(180)          # 站立停 540ms
    for im in reversed(TRANS):                       # 站 → 躺下（倒放 t18→t00）
        seq.append(sc(im)); durs.append(60)
    for _ in range(2):                               # 睡眠泡泡循环两轮（C→B→A→B）
        for im, d in LOOP:
            seq.append(sc(im)); durs.append(d)
    for im in TRANS:                                 # 醒 → 站起（正放 t00→t18）
        seq.append(sc(im)); durs.append(60)
    for _ in range(2):
        seq.append(stand); durs.append(180)
    q = seq[0].quantize(colors=200, method=Image.MEDIANCUT, dither=Image.NONE)
    out = [im.quantize(palette=q, dither=Image.NONE) for im in seq]
    out[0].save('睡觉过渡预览.gif', save_all=True, append_images=out[1:],
                duration=durs, loop=0, disposal=1, optimize=False)
    print('gif', len(out), seq[0].size, os.path.getsize('睡觉过渡预览.gif') // 1024, 'KB')


# ---------------- 2) 19 帧过渡拼图 ----------------
def make_sheet():
    cols, rows, s = 5, 4, 0.42
    w, h = int(W * s), int(H * s)
    pad, top = 14, 44
    sw = cols * w + pad * (cols + 1)
    sh = rows * (h + 18) + top + pad
    sheet = Image.new('RGB', (sw, sh), (255, 255, 255))
    d = ImageDraw.Draw(sheet)
    d.text((pad, 8), '睡觉过渡 · 19 帧逐帧（t00 刚醒趴睡 → t18 站立原地）· 已对齐脚底地面线', fill=(50, 52, 58), font=font(22))
    for i, im in enumerate(TRANS):
        x = pad + (i % cols) * (w + pad)
        y = top + (i // cols) * (h + 18)
        sheet.paste(flat(im, (240, 241, 245)).resize((w, h), Image.LANCZOS), (x, y + 18))
        d.rectangle([x, y + 18, x + w - 1, y + 18 + h - 1], outline=(214, 216, 222))
        tag = 't%02d' % i + ('  躺下' if i == 0 else ('  站立' if i == 18 else ''))
        d.text((x + 2, y + 2), tag, fill=(70, 72, 80), font=font(13))
    sheet.save('睡觉过渡_19帧.png')
    print('sheet', sheet.size)


# ---------------- 3) 三态 + 泡泡循环对比 ----------------
def make_compare():
    box = (0, 48, 409, 470)       # 含站立耳尖到地面线下沿
    cw, ch = box[2] - box[0], box[3] - box[1]
    s = 0.92
    pw, ph = int(cw * s), int(ch * s)
    panels = [
        ('站立', STAND, (60, 62, 70)),
        ('过渡 t08：坐起', TRANS[8], (150, 104, 40)),
        ('睡姿：刚躺下 C 小泡泡', S_C, (36, 132, 84)),
        ('睡姿：B 中泡泡', S_B, (36, 132, 84)),
        ('睡姿：A 大泡泡', S_A, (36, 132, 84)),
    ]
    pad, head = 18, 64
    sheet = Image.new('RGB', (pw * len(panels) + pad * (len(panels) + 1), head + ph + 70 + pad), (255, 255, 255))
    d = ImageDraw.Draw(sheet)
    d.text((pad, 14), '睡姿·躺下睡觉（整帧循环 C→B→A→B，泡泡一胀一缩；红线 = 地面线 y=443）', fill=(40, 42, 48), font=font(24))
    for i, (label, im, col) in enumerate(panels):
        x = pad + i * (pw + pad)
        y = head
        sheet.paste(flat(im.crop(box), (246, 247, 250)).resize((pw, ph), Image.LANCZOS), (x, y))
        gy = y + (GROUND - box[1]) * s
        for xx in range(x, x + pw, 14):
            d.line([(xx, gy), (min(xx + 8, x + pw - 1), gy)], fill=(220, 60, 50), width=2)
        d.rectangle([x, y, x + pw - 1, y + ph - 1], outline=(222, 224, 230))
        tw = d.textlength(label, font=font(17))
        d.text((x + (pw - tw) / 2, y + ph + 12), label, fill=col, font=font(17))
    d.text((pad, head + ph + 44), '底边均已对齐到 443（站立脚底基线），躺下不会飘在半空。', fill=(90, 92, 100), font=font(16))
    sheet.save('睡姿睡觉_对比预览.png')
    print('compare', sheet.size)


if __name__ == '__main__':
    make_gif()
    make_sheet()
    make_compare()
