"""用本机 ComfyUI（http://127.0.0.1:8188）批量生成 Q 版角色。

一次提交一个工作流：共享同一个 checkpoint 加载器，每个角色 × 每个种子一条分支，
ComfyUI 会在同一个任务里依次跑完。结果下载到 art/out/<id>_<seed>.png。

用法：
  python art/gen.py hero korok            # 只生成这两个角色
  python art/gen.py --all                 # 全部 12 个
  python art/gen.py hero --seeds 1 2 3    # 指定种子
"""
import argparse
import json
import os
import sys
import time
import urllib.parse
import urllib.request

HOST = 'http://127.0.0.1:8188'
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')

CKPT = 'oneObsession\\oneObsession_v18.safetensors'

# 统一画风（Illustrious 系模型认 danbooru 标签）
STYLE = ('masterpiece, best quality, amazing quality, chibi, super deformed, full body, standing, '
         'centered, cute, big head, small body, big shiny eyes, blush stickers, '
         'flat color, thick outlines, soft shading, white background, simple background')
NEG = ('lowres, worst quality, low quality, bad anatomy, bad hands, extra digits, jpeg artifacts, '
       'signature, watermark, text, logo, realistic, 3d, photo, multiple views, cropped, '
       'out of frame, nsfw, scenery, detailed background')

# 每个角色的描述（对应 src/utils/persona.js 的 id）
CHARS = {
    'hero': 'link, the legend of zelda: ocarina of time, 1boy, blonde hair, pointy ears, green tunic, '
            'long green headwear, brown belt, holding sword, sword raised overhead, shield on back, '
            'confident grin, one eye closed, sparkle',
    'zelda': 'princess zelda, the legend of zelda, 1girl, long blonde hair, tiara, pointy ears, '
             'white and pink royal dress, holding book, index finger raised, gentle smile, sparkle',
    'ganon': 'ganondorf, the legend of zelda: ocarina of time, 1boy, solo, adult man, mature male, muscular, dark olive skin, short swept-back red hair, thick red eyebrows, large hooked nose, yellow eyes, forehead jewel, black armor, brown leather, long dark red cape, crossed arms, evil grin, purple aura, comical',
    'korok': 'korok, the legend of zelda: breath of the wild, no humans, solo, tiny forest spirit, small smooth round body, light brown wood, stubby arms and legs, green leaf mask covering face, hole eyes and mouth on leaf, holding leaf twig propeller, jumping, happy, floating leaves',
    'revali': 'revali, the legend of zelda: breath of the wild, rito, bird, blue feathers, white chest, '
              'yellow beak, blue scarf, holding bow, smug, smirk, wind',
    'purah': 'purah, the legend of zelda: tears of the kingdom, 1girl, white hair, hair bun, hair stick, '
             'glasses on head, red glasses, white lab coat, oversized clothes, v over eye, tongue out, '
             'holding tablet',
    'awake': 'link, the legend of zelda: breath of the wild, 1boy, messy blonde hair, pointy ears, '
             'old shirt, rubbing eye, sleepy, yawning, holding sheikah slate, ahoge',
    'daruk': 'daruk, the legend of zelda: breath of the wild, goron, 1boy, solo, huge round body, brown skin, tan skin, rocky back, white spiky hair, white bushy beard, blue champion sash, chain across chest, laughing, open mouth, thumbs up',
    'mipha': 'mipha, the legend of zelda: breath of the wild, zora, fish girl, red skin, white skin, '
             'head fin, gold jewelry, holding trident, closed eyes, warm smile, glowing hands, water drops',
    'bokoblin': 'bokoblin, the legend of zelda: breath of the wild, monster, no humans, red skin, '
                'pig nose, single horn, pointy ears, loincloth, holding club, running, tongue out, derp',
    'paya': 'paya, the legend of zelda: breath of the wild, 1girl, white hair, hair bun, hairpin, '
            'sheikah, covering face, peeking, embarrassed, heavy blush, sweatdrop',
    'beedle': 'beedle, the legend of zelda: breath of the wild, 1boy, solo, big round nose, brown hair, short hair, single hair tuft on top of head, half-closed eyes, wide grin, blue sleeveless shirt, red neckerchief, shorts, huge beetle-shaped backpack, giant bug backpack on back, traveling merchant, waving',
}


# 非人形角色（光球、精灵）不套“大头小身体大眼睛”的 Q 版词，否则会被画出人形身体
STYLE_PLAIN = ('masterpiece, best quality, amazing quality, cute, centered, '
               'flat color, thick outlines, soft shading, white background, simple background')
PLAIN = set()   # 用 STYLE_PLAIN 的角色 id
NEG_EXTRA = {}  # id: 这个角色额外的负面词


def build(ids, seeds, steps, cfg, size):
    g = {'ckpt': {'class_type': 'CheckpointLoaderSimple', 'inputs': {'ckpt_name': CKPT}},
         'neg': {'class_type': 'CLIPTextEncode', 'inputs': {'clip': ['ckpt', 1], 'text': NEG}},
         'lat': {'class_type': 'EmptyLatentImage', 'inputs': {'width': size, 'height': size, 'batch_size': 1}}}
    for cid in ids:
        style = STYLE_PLAIN if cid in PLAIN else STYLE
        g[f'pos_{cid}'] = {'class_type': 'CLIPTextEncode',
                           'inputs': {'clip': ['ckpt', 1], 'text': f'{style}, {CHARS[cid]}'}}
        neg = 'neg'
        if cid in NEG_EXTRA:
            neg = f'neg_{cid}'
            g[neg] = {'class_type': 'CLIPTextEncode',
                      'inputs': {'clip': ['ckpt', 1], 'text': f'{NEG}, {NEG_EXTRA[cid]}'}}
        for s in seeds:
            k = f'{cid}_{s}'
            g[f'ks_{k}'] = {'class_type': 'KSampler', 'inputs': {
                'model': ['ckpt', 0], 'positive': [f'pos_{cid}', 0], 'negative': [neg, 0],
                'latent_image': ['lat', 0], 'seed': s, 'steps': steps, 'cfg': cfg,
                'sampler_name': 'euler_ancestral', 'scheduler': 'normal', 'denoise': 1.0}}
            g[f'vae_{k}'] = {'class_type': 'VAEDecode', 'inputs': {'samples': [f'ks_{k}', 0], 'vae': ['ckpt', 2]}}
            g[f'save_{k}'] = {'class_type': 'SaveImage',
                              'inputs': {'images': [f'vae_{k}', 0], 'filename_prefix': f'zelda_chibi/{k}'}}
    return g


def post(path, data):
    req = urllib.request.Request(HOST + path, json.dumps(data).encode(), {'Content-Type': 'application/json'})
    return json.load(urllib.request.urlopen(req))


def get(path):
    return urllib.request.urlopen(HOST + path).read()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('ids', nargs='*')
    ap.add_argument('--all', action='store_true')
    ap.add_argument('--seeds', nargs='+', type=int, default=[11, 22])
    ap.add_argument('--steps', type=int, default=28)
    ap.add_argument('--cfg', type=float, default=5.5)
    ap.add_argument('--size', type=int, default=1024)
    a = ap.parse_args()
    ids = list(CHARS) if a.all else a.ids
    bad = [i for i in ids if i not in CHARS]
    if not ids or bad:
        sys.exit(f'unknown ids: {bad}; choose from {list(CHARS)}')

    graph = build(ids, a.seeds, a.steps, a.cfg, a.size)
    os.makedirs(OUT, exist_ok=True)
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
    entry = h[pid]
    st = entry.get('status', {})
    if st.get('status_str') != 'success':
        sys.exit('job failed: ' + json.dumps(st, ensure_ascii=False)[:2000])

    for node, out in entry['outputs'].items():
        for im in out.get('images', []):
            q = urllib.parse.urlencode({'filename': im['filename'], 'subfolder': im['subfolder'], 'type': im['type']})
            dst = os.path.join(OUT, node.replace('save_', '') + '.png')
            with open(dst, 'wb') as f:
                f.write(get('/view?' + q))
            print('saved', os.path.relpath(dst, os.path.dirname(HERE)))
    print(f'done in {time.time() - t0:.0f}s')


if __name__ == '__main__':
    main()
