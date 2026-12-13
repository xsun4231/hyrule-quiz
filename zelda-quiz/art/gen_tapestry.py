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


# 可选的模型（--model）。ill 是默认的 oneObsession（认 danbooru 标签）；sdxl 和 qwen 认整句话，用 nl 字段。
MODELS = {
    'ill': dict(steps=28, cfg=5.5, sampler='euler_ancestral', scheduler='normal'),
    'sdxl': dict(ckpt='sd_xl_base_1.0.safetensors', steps=30, cfg=7.0, sampler='dpmpp_2m', scheduler='karras'),
    'qwen': dict(unet='qwen_image_2.1_int8_convrot.safetensors', clip='qwen3vl_8b_int8_convrot.safetensors',
                 vae='qwen_image_2.1_vae_bf16.safetensors', shift=3.1, steps=20, cfg=2.5,
                 sampler='euler', scheduler='simple'),
    'zimage': dict(unet='z_image_bf16.safetensors', clip='qwen_3_4b.safetensors', clip_type='lumina2',
                   vae='ae.safetensors', shift=3.0, steps=30, cfg=4.0, sampler='euler', scheduler='simple'),
    'klein': dict(unet='flux-2-klein-4b.safetensors', clip='qwen_3_4b.safetensors', clip_type='flux2',
                  vae='flux2-vae.safetensors', latent='EmptyFlux2LatentImage', steps=4, cfg=1.0,
                  sampler='euler', scheduler='simple'),
}


def texts(mod, p, model, style, simple):
    if model == 'ill':
        return prompt_of(mod, p, style, simple), neg_of(mod, p)
    body = mod.NL[p['id']]
    return (body if p.get('plain') else f"{mod.NL_STYLE} {body}"), mod.NL_NEG


def build(mod, parts, seeds, steps, cfg, game, style='flat', simple=False, model='ill'):
    m = MODELS[model]
    steps = steps or m['steps']
    cfg = cfg or m['cfg']
    tag = '' if (style == 'flat' and not simple) else f"-{style}{'-s' if simple else ''}"
    if model != 'ill':
        tag = f'-{model}'
    if 'unet' in m:
        g = {'unet': {'class_type': 'UNETLoader', 'inputs': {'unet_name': m['unet'], 'weight_dtype': 'default'}},
             'clip': {'class_type': 'CLIPLoader', 'inputs': {'clip_name': m['clip'], 'type': m.get('clip_type', 'qwen_image'), 'device': 'default'}},
             'vae': {'class_type': 'VAELoader', 'inputs': {'vae_name': m['vae']}}}
        model_ref = ['unet', 0]
        if m.get('shift'):
            g['ms'] = {'class_type': 'ModelSamplingAuraFlow', 'inputs': {'model': ['unet', 0], 'shift': m['shift']}}
            model_ref = ['ms', 0]
        clip_ref, vae_ref, latent_cls = ['clip', 0], ['vae', 0], m.get('latent', 'EmptySD3LatentImage')
    else:
        g = {'ckpt': {'class_type': 'CheckpointLoaderSimple', 'inputs': {'ckpt_name': m.get('ckpt', CKPT)}}}
        model_ref, clip_ref, vae_ref, latent_cls = ['ckpt', 0], ['ckpt', 1], ['ckpt', 2], 'EmptyLatentImage'
    for p in parts:
        pid = p['id']
        w, h = p['size']
        pos, neg = texts(mod, p, model, style, simple)
        g[f'pos_{pid}'] = {'class_type': 'CLIPTextEncode', 'inputs': {'clip': clip_ref, 'text': pos}}
        g[f'neg_{pid}'] = {'class_type': 'CLIPTextEncode', 'inputs': {'clip': clip_ref, 'text': neg}}
        g[f'lat_{pid}'] = {'class_type': latent_cls, 'inputs': {'width': w, 'height': h, 'batch_size': 1}}
        for s in seeds:
            k = f'{pid}{tag}_{s}'
            g[f'ks_{k}'] = {'class_type': 'KSampler', 'inputs': {
                'model': model_ref, 'positive': [f'pos_{pid}', 0], 'negative': [f'neg_{pid}', 0],
                'latent_image': [f'lat_{pid}', 0], 'seed': s, 'steps': steps, 'cfg': cfg,
                'sampler_name': m['sampler'], 'scheduler': m['scheduler'], 'denoise': 1.0}}
            g[f'vae_{k}'] = {'class_type': 'VAEDecode', 'inputs': {'samples': [f'ks_{k}', 0], 'vae': vae_ref}}
            g[f'save_{k}'] = {'class_type': 'SaveImage',
                              'inputs': {'images': [f'vae_{k}', 0], 'filename_prefix': f'zelda_tapestry/{game}/{k}'}}
    return g


def write_md(mod, game):
    lines = [f'# 《{game}》挂毯提示词', '',
             '由 `python art/gen_tapestry.py %s --md` 生成，改提示词请改 `art/tapestry/%s.py`。' % (game, game), '',
             '## 统一画风（每块前面都会接上）', '', '```', mod.STYLE + ', ' + mod.GAME, '```', '',
             '## 统一负面词', '', '```', mod.NEG, '```', '',
             '## 整句版的统一画风（--model qwen / sdxl）', '', '```', mod.NL_STYLE, '```', '']
    for p in mod.PARTS:
        x, y, w, h = p['box']
        lines += [f"## `{p['id']}` {p['title']}", '',
                  f"- 位置：x {x}% · y {y}% · 宽 {w}% · 高 {h}%（成品上约 {round(w * 10.8)}×{round(h * 24.7)} 像素），出图 {p['size'][0]}×{p['size'][1]}",
                  f"- 画面：{p['zh']}", '', '整句版（Qwen 等认句子的模型）：', '', '```', mod.NL[p['id']], '```', '',
                  '标签版（oneObsession）：', '', '```', p['en'], '```', '']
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
    ap.add_argument('--steps', type=int, default=0, help='不填就用所选模型的默认值')
    ap.add_argument('--cfg', type=float, default=0)
    ap.add_argument('--model', default='ill', choices=list(MODELS), help='ill=oneObsession，sdxl=SDXL 原版，qwen=Qwen Image 2.1，zimage=Z-Image，klein=FLUX.2 Klein 4B')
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
    graph = build(mod, [by[i] for i in ids], a.seeds, a.steps, a.cfg, a.game, a.style, a.simple, a.model)
    with open(os.path.join(HERE, 'last_workflow.json'), 'w', encoding='utf-8') as f:
        json.dump(graph, f, ensure_ascii=False, indent=1)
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
