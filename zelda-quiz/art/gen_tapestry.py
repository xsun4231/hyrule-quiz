"""用本机 ComfyUI 给挂毯的每个部分出图。版式和提示词在 art/tapestry/<作品id>.py。

  python art/gen_tapestry.py botw --list            # 列出所有部分
  python art/gen_tapestry.py botw --md              # 把提示词导出成 art/tapestry/botw.md，方便通读
  python art/gen_tapestry.py botw wake slate        # 只出这两块
  python art/gen_tapestry.py botw --all             # 全部
  python art/gen_tapestry.py botw m01 --seeds 1 2 3 # 指定种子

结果在 art/out/tapestry/<作品id>/<部分id>_<种子>.png。
"""
import argparse
import importlib
import json
import os
import sys
import time
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, 'tapestry'))
from gen import CKPT, post, get  # noqa: E402

# 底布、边框这类纯图案不需要“小人物、全景”这些词
STYLE_PLAIN = ('masterpiece, best quality, tapestry, embroidery, textile art, woven wool texture, '
               'visible thread stitches, flat color, limited palette, muted colors, aged cloth, no gradient')


def prompt_of(mod, p, style='flat', simple=False):
    if p.get('plain'):
        return f"{STYLE_PLAIN}, {p['en']}"
    body = p.get('simple', p['en']) if simple else p['en']
    return f"{mod.STYLES[style]}, {mod.GAME}, {body}"


def neg_of(mod, p):
    return f"{mod.NEG}, {p['neg']}" if p.get('neg') else mod.NEG


def build(mod, parts, seeds, steps, cfg, game, style='flat', simple=False):
    tag = '' if (style == 'flat' and not simple) else f"-{style}{'-s' if simple else ''}"
    g = {'ckpt': {'class_type': 'CheckpointLoaderSimple', 'inputs': {'ckpt_name': CKPT}}}
    for p in parts:
        pid = p['id']
        w, h = p['size']
        g[f'pos_{pid}'] = {'class_type': 'CLIPTextEncode', 'inputs': {'clip': ['ckpt', 1], 'text': prompt_of(mod, p, style, simple)}}
        g[f'neg_{pid}'] = {'class_type': 'CLIPTextEncode', 'inputs': {'clip': ['ckpt', 1], 'text': neg_of(mod, p)}}
        g[f'lat_{pid}'] = {'class_type': 'EmptyLatentImage', 'inputs': {'width': w, 'height': h, 'batch_size': 1}}
        for s in seeds:
            k = f'{pid}{tag}_{s}'
            g[f'ks_{k}'] = {'class_type': 'KSampler', 'inputs': {
                'model': ['ckpt', 0], 'positive': [f'pos_{pid}', 0], 'negative': [f'neg_{pid}', 0],
                'latent_image': [f'lat_{pid}', 0], 'seed': s, 'steps': steps, 'cfg': cfg,
                'sampler_name': 'euler_ancestral', 'scheduler': 'normal', 'denoise': 1.0}}
            g[f'vae_{k}'] = {'class_type': 'VAEDecode', 'inputs': {'samples': [f'ks_{k}', 0], 'vae': ['ckpt', 2]}}
            g[f'save_{k}'] = {'class_type': 'SaveImage',
                              'inputs': {'images': [f'vae_{k}', 0], 'filename_prefix': f'zelda_tapestry/{game}/{k}'}}
    return g


def write_md(mod, game):
    lines = [f'# 《{game}》挂毯提示词', '',
             '由 `python art/gen_tapestry.py %s --md` 生成，改提示词请改 `art/tapestry/%s.py`。' % (game, game), '',
             '## 统一画风（每块前面都会接上）', '', '```', mod.STYLE + ', ' + mod.GAME, '```', '',
             '## 统一负面词', '', '```', mod.NEG, '```', '']
    for p in mod.PARTS:
        x, y, w, h = p['box']
        lines += [f"## `{p['id']}` {p['title']}", '',
                  f"- 位置：x {x}% · y {y}% · 宽 {w}% · 高 {h}%（成品上约 {round(w * 10.8)}×{round(h * 24.7)} 像素），出图 {p['size'][0]}×{p['size'][1]}",
                  f"- 画面：{p['zh']}", '', '```', p['en'], '```', '']
        if p.get('neg'):
            lines += [f"额外负面词：`{p['neg']}`", '']
    dst = os.path.join(HERE, 'tapestry', f'{game}.md')
    with open(dst, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines))
    print('wrote', os.path.relpath(dst, os.path.dirname(HERE)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('game')
    ap.add_argument('ids', nargs='*')
    ap.add_argument('--all', action='store_true')
    ap.add_argument('--list', action='store_true')
    ap.add_argument('--md', action='store_true')
    ap.add_argument('--seeds', nargs='+', type=int, default=[11, 22, 33])
    ap.add_argument('--steps', type=int, default=28)
    ap.add_argument('--cfg', type=float, default=5.5)
    ap.add_argument('--style', default='flat', help='botw.py 里 STYLES 的名字')
    ap.add_argument('--simple', action='store_true', help='用简化版画面（部分块有 simple 字段）')
    a = ap.parse_args()
    mod = importlib.import_module(a.game)
    by = {p['id']: p for p in mod.PARTS}
    if a.list:
        for p in mod.PARTS:
            print(f"{p['id']:10s} {p['size'][0]}x{p['size'][1]}  {p['title']}")
        return
    if a.md:
        return write_md(mod, a.game)
    ids = list(by) if a.all else a.ids
    bad = [i for i in ids if i not in by]
    if not ids or bad:
        sys.exit(f'unknown ids: {bad}; run with --list')

    out = os.path.join(HERE, 'out', 'tapestry', a.game)
    os.makedirs(out, exist_ok=True)
    graph = build(mod, [by[i] for i in ids], a.seeds, a.steps, a.cfg, a.game, a.style, a.simple)
    r = post('/prompt', {'prompt': graph})
    if r.get('node_errors'):
        sys.exit(json.dumps(r['node_errors'], ensure_ascii=False, indent=1))
    pid = r['prompt_id']
    print('submitted', pid, f'({len(ids) * len(a.seeds)} images)', flush=True)
    t0 = time.time()
    while True:
        h = json.loads(get(f'/history/{pid}'))
        if pid in h:
            break
        time.sleep(2)
    st = h[pid].get('status', {})
    if st.get('status_str') != 'success':
        sys.exit('job failed: ' + json.dumps(st, ensure_ascii=False)[:2000])
    for node, o in h[pid]['outputs'].items():
        for im in o.get('images', []):
            q = urllib.parse.urlencode({'filename': im['filename'], 'subfolder': im['subfolder'], 'type': im['type']})
            dst = os.path.join(out, node.replace('save_', '') + '.png')
            with open(dst, 'wb') as f:
                f.write(get('/view?' + q))
            print('saved', os.path.relpath(dst, os.path.dirname(HERE)))
    print(f'done in {time.time() - t0:.0f}s')


if __name__ == '__main__':
    main()
