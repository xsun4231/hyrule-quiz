"""白底角色图 → 透明背景的 512x512 小体积 PNG。

只把“与画面边缘连通的近白色区域”当背景，所以角色身上的白色（衣服、高光）不会被抠掉。
需要 PIL / numpy / scipy，可以直接用 ComfyUI 自带的 Python 运行：

  E:/ComfyUI-installed/local/ComfyUI/.venv/Scripts/python.exe -I art/cutout.py art/out/hero_11.png hero
  → 写到 src/static/chars/hero.png
  ... art/cutout.py art/out/cast/tetra_11.png tetra --cast
  → 写到 src/static/chars/cast/tetra.png（256×256，答题反馈里的小头像）
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
DST_DIR = os.path.join(HERE, '..', 'src', 'static', 'chars')
SIZE = 512
PAD = 0.06  # 四周留白比例


def cutout(src, size=SIZE):
    im = Image.open(src).convert('RGB')
    a = np.asarray(im).astype(np.int16)
    # 近白：三个通道都高且彼此接近
    whiteish = (a.min(axis=2) > 228) & (a.max(axis=2) - a.min(axis=2) < 18)
    lab, _ = ndimage.label(whiteish)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    bg = np.isin(lab, border[border > 0])
    # 收一点边，去掉白色描边残留；再做 1.2px 的羽化
    fg = ndimage.binary_opening(~bg, iterations=1)
    dist = ndimage.distance_transform_edt(fg)
    alpha = np.clip(dist / 1.2, 0, 1)
    rgba = np.dstack([a.astype(np.uint8), (alpha * 255).astype(np.uint8)])
    out = Image.fromarray(rgba, 'RGBA')

    # 裁到角色外接框，再放进带留白的正方形
    ys, xs = np.nonzero(alpha > 0.05)
    box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    out = out.crop(box)
    inner = int(size * (1 - 2 * PAD))
    s = inner / max(out.size)
    out = out.resize((max(1, round(out.width * s)), max(1, round(out.height * s))), Image.LANCZOS)
    canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    canvas.paste(out, ((size - out.width) // 2, (size - out.height) // 2))
    return canvas


def main():
    src, cid = sys.argv[1], sys.argv[2]
    cast = '--cast' in sys.argv[3:]
    img = cutout(src, 256 if cast else SIZE)
    dst_dir = os.path.join(DST_DIR, 'cast') if cast else DST_DIR
    os.makedirs(dst_dir, exist_ok=True)
    dst = os.path.normpath(os.path.join(dst_dir, f'{cid}.png'))
    img.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(dst, optimize=True)
    print(f'{dst}  {os.path.getsize(dst) / 1024:.1f} KiB')


if __name__ == '__main__':
    main()
