# -*- coding: utf-8 -*-
"""生成落地修复后的交付物：过渡预览 GIF、18 帧拼图、修复前后对比图。"""
import glob
import os
from PIL import Image, ImageDraw, ImageFont

W, H = 409, 520
GROUND = 443
BG = (252, 252, 253)
FRAMES = [Image.open('assets/forms/trans_sit/t%02d.png' % i).convert('RGBA') for i in range(18)]
RAW0 = Image.open(sorted(glob.glob('assets/forms/trans_sit_raw/*.PNG'))[0]).convert('RGBA')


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


# ---------------- 1) 过渡预览 GIF ----------------
def make_gif():
    def sc(im, s=0.78):
        w, h = int(im.width * s), int(im.height * s)
        return flat(im).resize((w, h), Image.LANCZOS)

    seq, durs = [], []
    hold = sc(FRAMES[-1])
    sit0 = sc(FRAMES[0])
    for _ in range(3):
        seq.append(hold); durs.append(180)          # 站立停 540ms
    for im in reversed(FRAMES):                     # 站 → 坐（倒放）
        seq.append(sc(im)); durs.append(60)
    for _ in range(5):
        seq.append(sit0); durs.append(200)          # 坐停 1s
    for im in FRAMES:                               # 坐 → 站（正放）
        seq.append(sc(im)); durs.append(60)
    for _ in range(2):
        seq.append(hold); durs.append(180)
    q = seq[0].quantize(colors=200, method=Image.MEDIANCUT, dither=Image.NONE)
    out = [im.quantize(palette=q, dither=Image.NONE) for im in seq]
    out[0].save('坐姿喝奶茶_过渡预览.gif', save_all=True, append_images=out[1:],
                duration=durs, loop=0, disposal=1, optimize=False)
    print('gif', len(out), seq[0].size, os.path.getsize('坐姿喝奶茶_过渡预览.gif') // 1024, 'KB')


# ---------------- 2) 18 帧拼图 ----------------
def make_sheet():
    cols, rows, s = 6, 3, 0.42
    w, h = int(W * s), int(H * s)
    pad, top = 14, 44
    sw = cols * w + pad * (cols + 1)
    sh = rows * (h + 18) + top + pad
    sheet = Image.new('RGB', (sw, sh), (255, 255, 255))
    d = ImageDraw.Draw(sheet)
    d.text((pad, 8), '喝奶茶过渡 · 18 帧逐帧（t00 坐姿 → t17 站立原地）· 已对齐脚底地面线', fill=(50, 52, 58), font=font(22))
    for i, im in enumerate(FRAMES):
        x = pad + (i % cols) * (w + pad)
        y = top + (i // cols) * (h + 18)
        sheet.paste(flat(im, (240, 241, 245)).resize((w, h), Image.LANCZOS), (x, y + 18))
        d.rectangle([x, y + 18, x + w - 1, y + 18 + h - 1], outline=(214, 216, 222))
        tag = 't%02d' % i + ('  坐姿' if i == 0 else ('  站立' if i == 17 else ''))
        d.text((x + 2, y + 2), tag, fill=(70, 72, 80), font=font(13))
    sheet.save('喝奶茶过渡_18帧.png')
    print('sheet', sheet.size)


# ---------------- 3) 修复前后对比 ----------------
def make_compare():
    box = (40, 140, 380, 472)      # x0,y0,x1,y1（含头顶到脚底，留出地面线下沿）
    cw, ch = box[2] - box[0], box[3] - box[1]
    s = 1.65
    pw, ph = int(cw * s), int(ch * s)
    panels = [('站立（地面基准）', STAND, (60, 62, 70)),
              ('修复前：坐姿离地 11px', RAW0, (196, 68, 60)),
              ('修复后：坐姿贴地', FRAMES[0], (36, 132, 84))]
    pad, head = 22, 66
    sheet = Image.new('RGB', (pw * 3 + pad * 4, head + ph + 52 + pad), (255, 255, 255))
    d = ImageDraw.Draw(sheet)
    d.text((pad, 16), '坐姿落地修复对比（红线 = 站立脚底 y=443）', fill=(40, 42, 48), font=font(28))
    for i, (label, im, col) in enumerate(panels):
        x = pad + i * (pw + pad)
        y = head
        cp = flat(im.crop(box), (246, 247, 250)).resize((pw, ph), Image.LANCZOS)
        sheet.paste(cp, (x, y))
        gy = y + (GROUND - box[1]) * s
        # 红色地面线（分段虚线，看得清脚底关系）
        for xx in range(x, x + pw, 14):
            d.line([(xx, gy), (min(xx + 8, x + pw - 1), gy)], fill=(220, 60, 50), width=2)
        d.rectangle([x, y, x + pw - 1, y + ph - 1], outline=(222, 224, 230))
        tw = d.textlength(label, font=font(23))
        d.text((x + (pw - tw) / 2, y + ph + 14), label, fill=col, font=font(23))
    sheet.save('坐姿落地修复对比.png')
    print('compare', sheet.size)


if __name__ == '__main__':
    make_gif()
    make_sheet()
    make_compare()
