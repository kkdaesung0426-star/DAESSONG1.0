# -*- coding: utf-8 -*-
"""躺下睡觉（盖被子）序列帧生成器。

思路：头部复用原画分层素材（零色差），被子/枕头按原画描边+平涂风格矢量绘制。
呼吸周期内只做柔和形变：被子上沿起伏、头随呼吸微沉、被子横向微扩。
"""
import math, os, sys
from PIL import Image, ImageDraw

D = os.path.dirname(os.path.abspath(__file__))
S = os.path.join(D, 'assets', 'forms', 'stand')
OUT = os.path.join(D, 'assets', 'forms', 'sleep')
W, H = 520, 400
SS = 4                     # 超采样倍数
PILLOW_ON = False
BUMP_ON = False
QUILT_HI = (223, 235, 248, 255)

INK = (8, 1, 1, 255)
QUILT = (207, 224, 242, 255)      # 浅蓝被子
QUILT_FLAP = (247, 251, 254, 255)  # 翻边
PILLOW = (246, 239, 228, 255)
PILLOW_SH = (231, 220, 204, 255)

# ---- 头部精灵（原素材，只取一次） ----
def head_sprite():
    cv = Image.new('RGBA', (409, 520), (0, 0, 0, 0))
    for n in ('02_head', '12_eyes_closed', '13_nose'):
        cv.alpha_composite(Image.open(os.path.join(S, n + '.png')).convert('RGBA'))
    bb = cv.getbbox()
    return cv.crop((bb[0] - 2, bb[1] - 2, bb[2] + 2, bb[3] + 2))

HEAD = head_sprite()
TAIL = Image.open(os.path.join(S, '09_tail.png')).convert('RGBA')
HAND = Image.open(os.path.join(S, '06_hand_l.png')).convert('RGBA')


def trim(im):
    bb = im.getbbox()
    return im.crop(bb) if bb else im


def paste_center(dst, src, xy, scale=1.0, rot=0.0):
    im = src
    if scale != 1.0:
        im = im.resize((int(round(im.width * scale)), int(round(im.height * scale))),
                       Image.LANCZOS)
    if rot:
        im = im.rotate(rot, resample=Image.BICUBIC, expand=True)
    dst.alpha_composite(im, (int(round(xy[0] - im.width / 2)),
                             int(round(xy[1] - im.height / 2))))


def curve(points, n=14):
    """Catmull-Rom -> 平滑点列"""
    p = [points[0]] + list(points) + [points[-1]]
    out = []
    for i in range(len(p) - 3):
        p0, p1, p2, p3 = p[i], p[i + 1], p[i + 2], p[i + 3]
        for j in range(n):
            t = j / float(n)
            t2, t3 = t * t, t * t * t
            x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t +
                       (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
                       (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3)
            y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t +
                       (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
                       (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
            out.append((x, y))
    out.append(points[-1])
    return out


def draw_frame(phase, breath=1.0):
    """phase 0..1：0=呼气末，0.5=吸气满"""
    s = SS
    cv = Image.new('RGBA', (W * s, H * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(cv)

    b = (1 - math.cos(phase * 2 * math.pi)) / 2.0   # 0..1..0
    lift = b * 6.0 * breath          # 被子上沿起伏(px)
    sink = -b * 1.8 * breath         # 吸气时头随被沿微微抬起(px)

    lw = int(5.5 * s)

    # ---------- 尾巴（先画，会被被子压住大半，只露右下角） ----------
    paste_center(cv, trim(TAIL), (452 * s, (352 + sink) * s), scale=0.72 * s, rot=-26)

    # ---------- 枕头 ----------
    if PILLOW_ON:
        pxc, pyc = 150 * s, (272 - sink * 0.45) * s
        pw, ph = 300 * s, 132 * s
        d.ellipse([pxc - pw / 2, pyc - ph / 2, pxc + pw / 2, pyc + ph / 2],
                  fill=PILLOW, outline=INK, width=lw)

    # ---------- 头（旧素材） ----------
    head_cv = Image.new('RGBA', (W * s, H * s), (0, 0, 0, 0))
    paste_center(head_cv, HEAD, (196 * s, (238 + sink) * s), scale=0.88 * s, rot=-32)
    cv.alpha_composite(head_cv)

    # ---------- 被子 ----------
    TOP = 288
    top_y = TOP + lift * 0.35
    # 上沿波浪控制点（左 -> 右）：每点按呼吸权重起伏，胸腔处最明显
    wv = (0.30, 0.55, 0.25, 1.00, 0.35)
    raw = [(-30, 6), (110, -4), (200, 16), (400, -6), (550, 4)]
    ctrl = [(x, TOP + dy - lift * w) for (x, dy), w in zip(raw, wv)]
    edge = curve(ctrl, 16)
    body_pts = edge + [(W * 1.15, H * 1.15), (-W * 0.15, H * 1.15)]
    body_pts = [(x * s, y * s) for x, y in body_pts]

    # 被子阴影（先画一层偏移深色，做出厚度）
    d.polygon(body_pts, fill=QUILT, outline=INK, width=lw)

    # 翻边：沿上沿下 34px 的带
    flap_edge = [(x, y + 34 + lift * 0.25) for x, y in edge]
    flap_pts = [(x, y) for x, y in edge] + [(x, y) for x, y in reversed(flap_edge)]
    flap_pts_s = [(x * s, y * s) for x, y in flap_pts]
    d.polygon(flap_pts_s, fill=QUILT_FLAP)
    # 翻边上下两条线
    def line(pts, width, col):
        d.line([(x * s, y * s) for x, y in pts], fill=col, width=width, joint='curve')
    line(flap_edge, int(4.5 * s), INK)
    line(edge, lw, INK)

    # 被子下的身体隆起
    if BUMP_ON:
        bump = [(268, H + 40), (272, 372), (312, 330), (378, 318),
                (444, 326), (486, 356), (492, H + 40)]
        bpts = [(x * s, y * s) for x, y in curve(bump, 12)]
        d.polygon(bpts, fill=QUILT_HI)
        line(curve(bump, 12), int(4.5 * s), (150, 172, 198, 255))
        # 膝/腿的褶皱
        line(curve([(300, 372), (330, 356), (356, 368)], 10), int(4 * s), (150, 172, 198, 255))
        line(curve([(396, 358), (424, 342), (450, 356)], 10), int(4 * s), (150, 172, 198, 255))

    # 被面褶皱（浅蓝细弧线，手绘感）
    for ctrl2 in ([(120, top_y + 74), (176, top_y + 64), (232, top_y + 76)],
                  [(300, top_y + 92), (356, top_y + 82), (412, top_y + 94)]):
        line(curve(ctrl2, 10), int(4 * s), (168, 190, 214, 255))

    out = cv.resize((W, H), Image.LANCZOS)

    # ---------- 被子外的爪（搭在翻边上） ----------
    paste_center(out, trim(HAND), (382, 322 + lift * 0.55), scale=0.62, rot=26)
    return out


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    n = 10
    delay = 240  # ms/帧
    frames = []
    for i in range(n):
        im = draw_frame(i / float(n))
        im.save(os.path.join(OUT, 'sleep_%02d.png' % i))
        frames.append(im)

    BG = (246, 246, 248, 255)
    flat = []
    for im in frames:
        b = Image.new('RGBA', im.size, BG)
        b.alpha_composite(im)
        flat.append(b.convert('RGB'))
    flat[0].save(os.path.join(D, '_frames', 'sleep_preview.gif'),
                 save_all=True, append_images=flat[1:], duration=delay,
                 loop=0, disposal=2)

    cols, rows, sc = 5, 2, 0.5
    tw, th = int(W * sc), int(H * sc)
    sheet = Image.new('RGB', (tw * cols, th * rows), (255, 255, 255))
    dr = ImageDraw.Draw(sheet)
    for i, im in enumerate(flat):
        sheet.paste(im.resize((tw, th), Image.LANCZOS),
                    ((i % cols) * tw, (i // cols) * th))
        dr.text(((i % cols) * tw + 8, (i // cols) * th + 6), 'F%d' % i, fill=(120, 120, 120))
    sheet.save(os.path.join(D, '睡觉序列帧_10帧.png'))
    print('frames ->', OUT, n, 'frames', (W, H))
