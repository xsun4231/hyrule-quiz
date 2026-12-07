"""把一张图处理成 App 用的正方形透明 PNG（由数据管理子系统调用）。

  python -I admin/py/fit.py <输入> <输出.png> <边长> <模式>

模式：
  fit     已经是透明底：裁到角色外接框，留 6% 边距放进正方形，缩放到边长
  cutout  白底图：先用 art/cutout.py 的算法去掉与边缘连通的白底，再同上
  pad     不裁切，只按比例缩放后居中放进正方形（适合构图已经调好的图）

输出统一做 256 色量化 + optimize，体积小，适合离线包。
只需要 Pillow；cutout 模式额外需要 numpy、scipy。
"""
import os
import sys

from PIL import Image

PAD = 0.06


def square(im, size, crop=True):
    im = im.convert('RGBA')
    if crop:
        box = im.getchannel('A').point(lambda a: 255 if a > 12 else 0).getbbox()
        if box:
            im = im.crop(box)
    inner = int(size * (1 - 2 * PAD)) if crop else size
    s = inner / max(im.size)
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    canvas.paste(im, ((size - im.width) // 2, (size - im.height) // 2))
    return canvas


def main():
    src, dst, size, mode = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
    if mode == 'cutout':
        sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art'))
        from cutout import cutout  # noqa: E402
        out = cutout(src, size)
    elif mode == 'fit':
        out = square(Image.open(src), size, crop=True)
    elif mode == 'pad':
        out = square(Image.open(src), size, crop=False)
    else:
        raise SystemExit(f'unknown mode {mode}')
    out.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(dst, optimize=True)
    print(os.path.getsize(dst))


if __name__ == '__main__':
    main()
