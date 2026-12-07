# 塞尔达 Q 版角色形象 · 生成提示词

用于让 Codex（或其他生图工具）批量生成「海拉鲁知识检定」评价系统里的 12 个角色头像。
每个角色对应一个评价结果，文件名就是 `src/utils/persona.js` 里的 `id`。

## 使用方法

1. 把下面的 **「给 Codex 的总指令」** 整段发给 Codex。
2. 生成好的图片放到 `zelda-quiz/src/static/chars/<id>.png`，例如 `hero.png`。
3. 重新运行 `npm run pack:minitool`。构建时会自动发现新图片：有图的角色显示形象，没图的继续显示文字徽章，不用改代码。

## 版权提醒（请先读）

这些都是任天堂的角色，生成的是**粉丝二创**形象。

- 个人分享、非商业的粉丝项目通常问题不大，但仍有被权利方要求下架的风险。
- 不要用于收费、广告或商品，也不要把官方 Logo 和三角力量标志画进图里。
- 平台审核也可能因为知识产权问题拒绝。
- 应用里已经写明「粉丝自制，与任天堂官方无关」，请保留这句。
- 如果想彻底规避，可以把每个角色改成“受启发”的原创形象：保留配色和气质，换掉标志性的外形。可以让 Codex 按这个方向重写提示词。

---

## 给 Codex 的总指令

```text
请为一个塞尔达传说粉丝问答小工具生成 12 张 Q 版角色头像（粉丝二创，非商业）。

统一规格（所有图片必须一致）：
- 尺寸 512x512 PNG，透明背景，角色居中，头顶和脚底各留约 6% 空白
- 二头身 chibi 比例：大头小身体，头约占身高一半，圆润简洁
- 画风：柔和的扁平插画 + 轻微水彩质感，干净的深棕色描边（约 6px），少量柔和高光，不要写实
- 表情：大而亮的圆眼睛，脸颊淡淡腮红，表情生动，带一点动作
- 配色：以角色标志色为主，饱和度中等偏暖，和米黄色羊皮纸背景 #efe3c4 以及深森林绿背景 #10261f 都要搭
- 不要文字、水印、签名、官方 Logo、三角力量标志
- 每张只画一个角色，全身或半身都行，但 12 张要统一
- 文件体积尽量小于 80KB（可以用 pngquant 压缩），12 张合计不超过 1MB
- 文件名严格使用下面列表里的 id：<id>.png

逐个角色的描述见下面列表，按顺序生成：
（把下面 12 段角色提示词附在后面）
```

---

## 12 个角色提示词

> 每段都可以单独使用。统一风格前缀已经写在总指令里；如果单独生成某一张，把总指令的「统一规格」放到前面即可。

### 1. `hero.png` — 林克（时之勇者）
评价：全对而且答得快

```text
Chibi Link from Ocarina of Time (adult form). Green tunic and long green pointed cap, brown leather belt, blond hair, pointed elf ears. He holds a blue-hilted sword triumphantly raised above his head, with a wooden-rimmed round shield on his back. Confident grin, one eye winking, small sparkles around the sword tip. Heroic and cute.
```

### 2. `zelda.png` — 塞尔达公主（智慧的公主）
评价：全对，但想得比较久

```text
Chibi Princess Zelda. Long golden-blond hair with a slim tiara, white and soft-pink royal dress with a gold-trimmed sash. She holds an open old book in one hand and raises the other index finger as if she just figured something out, a small glowing lightbulb-shaped sparkle beside her head. Gentle smart smile.
```

### 3. `ganon.png` — 加农多夫（加农本农）
评价：一半以上选了邪恶或离谱的选项

```text
Chibi Ganondorf, the desert king villain, made cute instead of scary. Dark skin, fiery red hair swept back, heavy dark armor with gold accents, a big dark cape. Arms crossed with a smug, cheeky evil grin and one raised eyebrow, a small cartoon purple aura puffing around him. Mischievous, funny, not frightening.
```

### 4. `korok.png` — 克洛格（呀哈哈）
评价：一题都没答对

```text
Chibi Korok forest spirit: a tiny round wooden body, a single big green leaf as a mask on its face with simple dot eyes and a little round mouth, twig arms and legs. It jumps happily with arms up, one arm holding a small acorn-like seed. A couple of small leaves floating around. Pure joy, very round and tiny.
```

### 5. `revali.png` — 力巴尔（风之英杰）
评价：答对 8 题以上而且很快

```text
Chibi Revali, the proud Rito champion: a slim blue-feathered bird warrior with a white chest, yellow beak, a blue scarf, holding a large bow. He strikes a show-off pose, one wing flicking the scarf, small wind swirl lines around him. Smug confident smirk.
```

### 6. `purah.png` — 普尔亚（希卡博士）
评价：答对 8 题以上，答得比较稳

```text
Chibi Purah, the Sheikah scientist (young-looking version): white hair in two buns held by large hairpins, round red-framed glasses pushed up on her head, an oversized white lab coat over a red Sheikah outfit. She makes a playful sideways peace sign next to her eye, tongue slightly out, holding a small glowing blue tablet. Energetic and nerdy.
```

### 7. `awake.png` — 复苏的林克（记忆复苏中）
评价：前半场答得差，后半场明显变好

```text
Chibi Link from Breath of the Wild just waking up: messy blond hair, wearing a simple old shirt and plain trousers, rubbing one eye sleepily while the other hand holds a glowing blue slate. A small bedhead tuft and a tiny yawn, little "Zzz" puff fading into sparkles to show he is waking up.
```

### 8. `daruk.png` — 达尔克尔（鼓隆冲撞）
评价：答对一半以上，但答得很冲很快

```text
Chibi Daruk, the big rocky Goron champion: very round sturdy body with rock-textured back, white bushy hair and beard, a blue sash, rolling forward or charging with a huge open-mouth laugh. A big friendly thumbs up. Small dust cloud behind him. Hearty and lovable.
```

### 9. `mipha.png` — 米法（温柔的英杰）
评价：答对一半以上，节奏平稳

```text
Chibi Mipha, the Zora princess champion: sleek red-and-white fish-like body, a tail-shaped head fin, golden jewelry and a silver trident held gently. She smiles warmly with eyes closed, a small glowing healing light and water droplets floating around her hands. Kind and graceful.
```

### 10. `bokoblin.png` — 波克布林（冲就完事了）
评价：答对不到一半，而且点得飞快

```text
Chibi Bokoblin monster made adorable: red skin, big pig-like snout, one small horn, a pointed ear, wearing a simple loincloth and waving a wooden club. Charging pose with a wide toothy derpy grin and tongue out, motion lines behind. Silly, not scary.
```

### 11. `paya.png` — 帕雅（害羞的思考者）
评价：答对不到一半，而且想得很久

```text
Chibi Paya from Kakariko Village: shy Sheikah girl with white hair in a bun with a hairpin, a simple dark-red and black Sheikah outfit. She hides half her face behind her hands, peeking out with a deep blush, a small sweat drop and a thought bubble with a question mark. Shy and sweet.
```

### 12. `beedle.png` — 贝德勒（旅行商人）
评价：其他答对不到一半的情况

```text
Chibi Beedle, the traveling merchant: thin man with dark hair tied up, a huge comically oversized backpack stacked with goods (a beetle-shaped decoration on top), simple brown travel clothes. Bowing with a big merchant smile and hands rubbed together, a small coin sparkle nearby. Friendly salesman energy.
```

---

## 小建议

- **先出 1–2 张定风格。**比如先出 `hero.png` 和 `korok.png`，满意后再让 Codex 用同样的风格出剩下的，这样 12 张更统一。
- **透明背景很重要。**成绩单有三种底色（羊皮纸、希卡蓝黑、森林绿），透明 PNG 放在哪种底色上都好看。
- **体积超了怎么办。**如果打包时提示体积超限，把图缩到 384x384，或者用 pngquant 压到 64 色左右。
