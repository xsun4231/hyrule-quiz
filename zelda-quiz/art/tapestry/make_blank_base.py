"""从整张挂毯生成「没绣完」的底图：每块图案的位置只剩底布和一圈淡淡的刺绣底稿。

给知识库挂毯用（src/data/tapestry/）。整张挂毯是一次出的图，没有官方那样的空白底图，
所以按 <作品id>.js 里每块的坐标，把图案抹成底布：
  1. 底布颜色：用所有格子以外、边框以内、没有刺绣花纹的像素，平滑插值出一张底色图，
     再按格子周围一圈的布色校正，让补上的布和旁边接得上。
  2. 底布纹理：横向的细针脚噪声 + 一行一行的织纹。
  3. 刺绣底稿：图案和底色差得多的地方算作图案，沿它的外轮廓画一圈虚线（像绣之前画在布上的稿）。
  4. 格子最外 2px 保留原图，往里 8px 渐变，点亮的格子盖上去时接缝看不出来。
start: true 的块不抹（开局就绣好）。

用法（在 zelda-quiz 目录）：
  pip install numpy opencv-python-headless pillow
  python art/tapestry/make_blank_base.py <完整图.png> src/data/tapestry/ww.js <输出底图.png>
然后转成 webp 放到 src/static/tapestry/<作品id>_base.webp。
"""
import re
import sys

import cv2
import numpy as np
from PIL import Image


def read_items(js_path):
    """读 <作品id>.js 里 ITEMS 的 id / x / y / w / h / start（一项一行）。"""
    items = []
    for line in open(js_path, encoding='utf-8'):
        m = re.search(r"id: '([^']*)'", line)
        if not m:
            continue
        it = {'id': m.group(1)}
        for k in ('x', 'y', 'w', 'h'):
            it[k] = float(re.search(rf"\b{k}: ([\d.]+)", line).group(1))
        it['start'] = 'start: true' in line
        items.append(it)
    return items


def main(src, js_path, out_path, thr=45.0):
    im = np.array(Image.open(src).convert('RGB')).astype(np.float32)
    H, W, _ = im.shape
    boxes = []
    for it in read_items(js_path):
        if it['start']:
            continue
        x0, y0 = round(it['x'] / 100 * W), round(it['y'] / 100 * H)
        x1, y1 = round((it['x'] + it['w']) / 100 * W), round((it['y'] + it['h']) / 100 * H)
        boxes.append((x0, y0, x1, y1))

    # 能当底布参考的像素：不在任何格子里、不在边框上、附近没有刺绣花纹
    det = np.sqrt(((cv2.GaussianBlur(im, (0, 0), 1.5) - cv2.GaussianBlur(im, (0, 0), 8)) ** 2).sum(2))
    valid = np.ones((H, W), np.float32)
    for x0, y0, x1, y1 in boxes:
        valid[y0:y1, x0:x1] = 0
    valid[det > 22] = 0
    valid[:, :int(0.085 * W)] = 0
    valid[:, int(0.915 * W):] = 0
    valid[:int(0.035 * H)] = 0
    valid[int(0.965 * H):] = 0

    # 底色图：在 1/4 尺寸上做归一化卷积，由近到远逐级补满
    s = 4
    sm = cv2.resize(im * valid[..., None], (W // s, H // s), interpolation=cv2.INTER_AREA)
    vm = cv2.resize(valid, (W // s, H // s), interpolation=cv2.INTER_AREA)
    ground, prev_den = None, None
    for sig in (3, 6, 12, 24):
        num = cv2.GaussianBlur(sm, (0, 0), sig)
        den = cv2.GaussianBlur(vm, (0, 0), sig)[..., None]
        g = num / np.maximum(den, 1e-4)
        ground = g if ground is None else np.where(prev_den < 0.15, g, ground)
        prev_den = den
    ground = cv2.resize(ground.astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)

    rng = np.random.default_rng(1)
    soft_im = cv2.GaussianBlur(im, (0, 0), 2)
    thread = np.array([245, 236, 212], np.float32)
    base = im.copy()
    for x0, y0, x1, y1 in boxes:
        h, w = y1 - y0, x1 - x0
        reg = im[y0:y1, x0:x1]
        gr = ground[y0:y1, x0:x1].copy()
        rim = np.zeros((H, W), bool)
        rim[max(0, y0 - 6):y1 + 6, max(0, x0 - 6):x1 + 6] = True
        rim[y0:y1, x0:x1] = False
        rim &= det <= 22
        if rim.any():
            gr += np.median(soft_im[rim], 0) - np.median(ground[rim], 0)

        ly, lx = np.mgrid[0:h, 0:w]
        noise = cv2.GaussianBlur(rng.normal(0, 1, (h, w)).astype(np.float32), (0, 0), sigmaX=1.6, sigmaY=0.35) * 20
        rows = np.sin((ly + y0) * 2 * np.pi / 2.6) * 6
        fill = gr + (noise + rows)[..., None]

        diff = np.sqrt(((cv2.GaussianBlur(reg, (0, 0), 3) - gr) ** 2).sum(2))
        mask = cv2.morphologyEx((diff > thr).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
        n, lab, st, _ = cv2.connectedComponentsWithStats(mask)
        for i in range(1, n):
            if st[i, cv2.CC_STAT_AREA] < 120:
                mask[lab == i] = 0
        contours = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]
        outline = np.zeros((h, w), np.float32)
        cv2.drawContours(outline, contours, -1, 1.0, 1)
        dash = ((((lx + ly) // 3) % 2) == 0).astype(np.float32)
        lines = cv2.GaussianBlur(outline * dash, (0, 0), 0.5)[..., None]
        fill = fill * (1 - lines * 0.45) + thread * lines * 0.45

        d = np.minimum.reduce([lx, ly, w - 1 - lx, h - 1 - ly]).astype(np.float32)
        a = np.clip((d - 2) / 8, 0, 1)[..., None]
        base[y0:y1, x0:x1] = reg * (1 - a) + fill * a

    Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)).save(out_path)


if __name__ == '__main__':
    if len(sys.argv) < 4:
        sys.exit(__doc__)
    main(*sys.argv[1:4])
