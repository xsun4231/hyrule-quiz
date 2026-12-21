"""《旷野之息》挂毯：版式 + 每个部分的提示词。

成品 1080×2470（和《时之笛》挂毯同尺寸）。每个部分单独出图，再按 box 贴到底图上。
  box   在成品上的位置和大小，单位是成品宽 / 高的百分比 (x, y, w, h)
  size  出图尺寸 (宽, 高)，比例和 box 接近，贴的时候居中裁切再缩小
  zh    给人看的画面说明
  en    给模型的提示词（前面会自动接上 STYLE 和 GAME）
  neg   这一部分额外的负面词（可省略）
id 和 issue #26 的元素表一一对应；b_ 开头的是底图上一直可见的部分，不是可点亮的块。
"""

# 统一画风：对照《时之笛》挂毯——织物质感、平涂色块、深色勾线、暖旧的土色调、人物小而简化
STYLE = ('masterpiece, best quality, (flat color:1.3), (no shading:1.2), (thick outline:1.2), limited palette, '
         'flat illustration, medieval tapestry, embroidery, textile art, '
         'storybook illustration, bold simple shapes, matte, muted colors, earthy tones, ochre, olive green, '
         'rust red, faded teal, sepia tint, aged cloth, small simplified figures, chibi, full body, wide shot')
GAME = 'the legend of zelda: breath of the wild'

# 备选画风（gen_tapestry.py --style 名字）。flat 就是上面的 STYLE。
#   icon   图标式：要素更少、人物抽象成小图案、纯色背景
#   stitch 直接让模型画成刺绣 / 十字绣的样子
_PALETTE = 'limited palette, muted earthy colors, ochre, olive green, rust red, faded teal, sepia tint'
STYLES = {
    'flat': STYLE,
    'icon': ('masterpiece, best quality, (flat color:1.4), (no shading:1.3), (minimalist:1.3), (simple background:1.2), '
             'solid color background, pictogram, folk art, heraldic emblem, bold simple shapes, thick outline, '
             f'{_PALETTE}, (chibi:1.2), simplified figures, dot eyes, simple face, full body, centered, symmetrical composition'),
    'stitch': ('masterpiece, best quality, (embroidery:1.4), (cross-stitch:1.3), textile, felt, patchwork, visible stitches, '
               'thread, sewn fabric, (flat color:1.2), no shading, simple background, bold simple shapes, '
               f'{_PALETTE}, (chibi:1.2), simplified figures, dot eyes, simple face, full body, centered'),
}
NEG = ('lowres, worst quality, low quality, bad anatomy, bad hands, extra digits, jpeg artifacts, '
       'signature, watermark, text, logo, speech bubble, realistic, 3d, photo, glossy, shiny skin, '
       'lens flare, bloom, depth of field, blurry, gradient background, picture frame, border, '
       'shiny, reflection, wet, painterly, oil painting, volumetric lighting, cinematic lighting, shading, '
       'sticker, white outline, character sheet, reference sheet, isometric, diorama, '
       'shadow, highlights, saturated colors, vivid colors, '
       'multiple views, comic panels, close-up, portrait, cropped, nsfw')

# 给认整句话的模型用（gen_tapestry.py --model sdxl / qwen）：画风和负面词都写成句子，
# 每块的画面写在 nl 字段里，角色用外貌描述，不靠角色名。
NL_STYLE = ('A single panel from an old medieval woven wool tapestry, in the manner of the Bayeux Tapestry and '
            'Byzantine textiles. Flat, stylized, simplified figures with dark outlines, no shading and no perspective. '
            'The coarse weave of the cloth and the individual threads are clearly visible across the whole image. '
            'Faded, muted palette: ochre, olive green, rust red, faded teal and cream on a dark brown ground. '
            'Very few elements, large simple shapes, plain background with a few small decorative motifs.')
NL_NEG = ('photo, realistic, 3d render, glossy, shiny, smooth gradient, anime screenshot, detailed scenery, '
          'perspective, text, letters, watermark, signature, frame, blurry')

# 反复出现的角色，写成固定的一段，保证每块里长得一样
LINK = ('link, 1boy, blonde hair, short low ponytail, pointy ears, blue eyes, light blue champion\'s tunic '
        'with white embroidery, white long sleeves, beige trousers, brown boots, brown leather belts')
ZELDA = ('princess zelda, 1girl, long blonde hair, braided hair over forehead, pointy ears, green eyes, '
         'royal blue blouse with gold trim, white sleeves, tight black trousers, brown knee boots')
ZELDA_W = ('princess zelda, 1girl, long blonde hair, pointy ears, green eyes, white strapless ceremonial dress, '
           'gold belt, gold bracelets, gold necklace, bare shoulders, sandals')
MIPHA = ('mipha, zora, red and white skin, red fish-tail head fin, yellow eyes, silver and blue zora jewelry, '
         'light blue champion sash')
DARUK = ('daruk, goron, huge round rocky body, brown skin, white spiky hair, white bushy beard, '
         'light blue champion sash across chest, iron chains')
REVALI = ('revali, rito, anthropomorphic bird, navy blue feathers, white belly, yellow beak, green eyes, '
          'red cheek marks, braided head feathers with green ties, light blue champion scarf')
URBOSA = ('urbosa, gerudo, 1girl, very tall, dark tan skin, long red hair in high ponytail, green eyes, blue lipstick, '
          'gold tiara and gold armor pieces, black top, light blue champion skirt, high heels')
SWORD = 'master sword, silver blade, purple-blue winged crossguard, green grip'
GUARD = ('guardian \\(breath of the wild\\), ancient pot-shaped machine, six long segmented claw legs, '
         'single glowing eye, carved swirl patterns')

# 四神兽：不写清楚就会被画成真的动物，所以固定写成“石头机械”
BEAST = 'ancient stone machine, sandstone-brown stone plating, carved swirl patterns, glowing light blue lines, mechanical joints'
RUTA = f'(divine beast vah ruta:1.2), (colossal elephant-shaped stone machine:1.3), {BEAST}, long segmented mechanical trunk'
RUDANIA = f'(divine beast vah rudania:1.2), (colossal lizard-shaped stone machine:1.3), {BEAST}, four legs, long tail'
MEDOH = f'(divine beast vah medoh:1.2), (colossal bird-shaped stone machine:1.3), {BEAST}, wide flat wings'
NABORIS = f'(divine beast vah naboris:1.2), (colossal camel-shaped stone machine:1.3), {BEAST}, four long legs, two humps'
NEG_BEAST = 'real animal, living animal, animal skin, fur, wrinkles, scars, animal eyes, indoors, church, window'

PARTS = [
    # ---------- 底图上一直可见的部分 ----------
    dict(id='b_cloth', title='底布', box=(0, 0, 100, 100), size=(1024, 1024),
         zh='整张挂毯的底布：深橄榄棕色的粗羊毛织纹，没有任何图案，平铺俯视。块与块之间露出来的缝、没点亮的块，用的都是它。',
         en='no humans, texture, coarse woven wool cloth, tight horizontal weave, dark olive brown, slightly uneven dye, '
            'flat lay, top-down view, evenly lit, plain, empty',
         neg='pattern, objects, folds, wrinkles, shadow', plain=True),
    dict(id='b_border', title='花纹边框', box=(0, 0, 5.5, 100), size=(512, 1536),
         zh='左右两条竖边（右边镜像使用）：锈红底、金线刺绣，一串希卡之眼和三角纹上下重复，两侧各一道细金线。',
         en='no humans, ornamental border, vertical strip, rust red cloth, gold thread embroidery, repeating pattern of '
            'sheikah eye symbol \\(eye with three lashes and one teardrop\\) alternating with small triangles, '
            'thin gold lines along both edges, symmetrical, seamless vertical pattern',
         neg='scenery, characters', plain=True),
    dict(id='b_frieze', title='顶部横饰带', box=(5.5, 1, 89, 5), size=(1536, 512),
         zh='最上面的横条：浅褐色底、深褐线，一排古代希卡文字的方块字符，中间夹着几个克洛格叶子面具的小图案，左右对称。',
         en='no humans, horizontal frieze, tan cloth, dark brown thread, a single row of square ancient rune glyphs, '
            'small korok leaf mask icons between glyphs, symmetrical, monochrome brown on tan, simple pictograms',
         neg='scenery, characters, colorful', plain=True),
    dict(id='b_temple', title='顶部中央：时光神殿', box=(36, 6.5, 28, 8), size=(1216, 832),
         zh='第一排正中的背景（希卡石板那一块叠在它上面）：清晨的初始台地，残破的时光神殿尖顶立在草坡上，远处是双子山和淡橙色的天。相当于《时之笛》挂毯顶上的德库树。',
         en='no humans, scenery, ruined stone cathedral with a tall pointed spire and broken walls on a grassy plateau, '
            'temple of time ruins, great plateau, distant twin mountain peaks split down the middle, pale orange dawn sky, '
            'scattered broken pillars, symmetrical composition, building centered'),
    dict(id='b_hex', title='中央六边形：希卡之眼与四神兽', box=(30, 37, 40, 15), size=(1152, 1024),
         zh='挂毯正中的核心符号，相当于《时之笛》的六贤者纹章：深青色石板六边形，正中是发橙光的希卡之眼，四角四枚圆徽，分别是象（蓝，瓦·露塔）、蜥蜴（红，瓦·鲁达尼亚）、鸟（绿，瓦·梅德）、骆驼（黄，瓦·娜波力斯），用淡蓝色的古代回路线连到中心。',
         en='no humans, emblem, large hexagonal stone slab, dark teal, center: glowing orange sheikah eye symbol '
            '\\(eye with three lashes and one teardrop\\), four round medallions at the four corners: blue elephant emblem, '
            'red lizard emblem, green bird emblem, yellow camel emblem, thin light blue circuit lines connecting medallions '
            'to the center, concentric rings, mandala, perfectly symmetrical, flat front view',
         neg='scenery, characters, perspective'),

    # ---------- 第 1 排：开局三块 ----------
    dict(id='wake', title='复苏神庙', box=(5.5, 6.5, 30.5, 8), size=(1344, 768),
         zh='昏暗的石室正中是一座盛着发光蓝色液体的石台，林克仰面躺在里面刚睁开眼，只穿一条短裤。天花板和墙上是橙色和蓝色的星座状回路线。侧面视角，人物在画面中央偏小。',
         en='link, 1boy, blonde hair, pointy ears, topless male, brown shorts, lying on back inside a shallow rectangular '
            'stone basin filled with glowing light blue water, eyes half open, waking up, dark cave chamber, '
            'glowing orange and blue constellation line patterns on ceiling and walls, shrine of resurrection, '
            'side view, basin centered, dim blue light'),
    dict(id='slate', title='希卡石板', box=(44, 9, 12, 5), size=(1024, 896),
         zh='叠在时光神殿前的小块：一块竖着的希卡石板悬在石头基座上方，背面的希卡之眼发橙光，四周放出细细的蓝色光线。没有人物，正面对称。',
         en='no humans, sheikah slate, rectangular dark stone tablet with a handle on top, glowing orange sheikah eye symbol, '
            'blue light lines on edges, floating upright above a short stone pedestal, thin blue rays radiating outward, '
            'symmetrical, centered, plain dark background',
         neg='scenery, hands'),
    dict(id='oldman', title='初始台地的老人', box=(64, 6.5, 30.5, 8), size=(1344, 768),
         zh='悬崖边的篝火旁，戴兜帽、白胡子的老人拄着木杖，把一架红褐色的滑翔伞递给背对画面的林克（旧衬衫）。远景是被暗红色烟雾缠住的海拉鲁城堡。',
         en='2boys, old man with long white beard, brown hooded cloak, holding a wooden walking staff, standing beside a campfire '
            'on a cliff edge, handing over a paraglider \\(reddish-brown cloth glider with wooden frame and bird crest\\), '
            'link seen from behind, blonde hair, short ponytail, worn brown shirt, far background: small castle wrapped in '
            'dark crimson smoke, wide plains, sunset sky'),

    # ---------- 第 2 排 ----------
    dict(id='ancient', title='一万年前的传说', box=(5.5, 14.5, 24.5, 7.5), size=(1216, 832),
         zh='画中画：仿英帕家那幅古老壁毯的原始图腾画法，橙褐底色。正中下方是红发持剑的勇者和放出金光的公主，上方是一头黑色野猪形的巨兽，四角四头机械神兽向它射出光束，四周围着一圈蜘蛛形的守护者。全部是扁平的象形图案。',
         en='no humans, ancient mural, primitive pictograph style, orange-brown background, bottom center: tiny stylized '
            'red-haired hero with sword and tiny princess emitting golden rays, top center: huge black boar-shaped beast '
            'with swirling dark smoke, four giant machine animals in the four corners \\(elephant, lizard, bird, camel\\) '
            'firing light blue beams at the beast, ring of small spider-like machines around, symmetrical, flat, cave painting'),
    dict(id='m01', title='回忆「不足为道的仪式」', box=(30, 14.5, 40, 7.5), size=(1536, 640),
         zh='宽幅。圣地的石台上，林克单膝跪地低头，背着大师之剑；塞尔达站在他面前，右手平举在他头顶上方。后面一排从左到右：抱臂的达尔克尔、扭头不看的力巴尔、双手交握的米法、单手叉腰的乌尔波扎。远景是海拉鲁城堡，阴天。',
         en=f'{LINK}, kneeling on one knee, head bowed, {SWORD} on back, center; {ZELDA}, standing in front of him, '
            'right arm extended over his head, solemn; behind them in a row from left to right: daruk \\(huge goron, arms crossed\\), '
            'revali \\(navy blue bird man, looking away\\), mipha \\(small red zora girl, hands clasped\\), '
            'urbosa \\(tall gerudo woman, hand on hip\\), all wearing light blue sashes, round stone platform, '
            'castle in the background, overcast sky, 6+others, group'),
    dict(id='purah', title='普尔亚', box=(70, 14.5, 24.5, 7.5), size=(1216, 832),
         zh='堆满书和零件的研究所里，小孩模样的普尔亚（白发团子头、红框圆眼镜）站在凳子上，单手打响指摆姿势，身后是一座烧着蓝色火焰的古代炉。',
         en='purah, 1girl, child, small, white hair, hair bun with hair stick, red round glasses, red and white sheikah outfit, '
            'standing on a wooden stool, one hand raised snapping fingers, cheerful grin, cluttered laboratory, stacks of books, '
            'stone furnace with bright blue flame behind her, blue glowing pedestal, wooden interior'),

    # ---------- 中央上段：大师之剑和左右两块 ----------
    dict(id='m12', title='回忆「父与女」', box=(30, 22, 15.5, 15), size=(640, 1536),
         zh='竖幅。上半：国王罗姆（高大、白胡子、王冠、蓝袍红披风）站着，伸手指向前方训斥。下半：塞尔达单膝跪在他面前低着头，双手攥紧；林克在她身后更小一点，也跪着。背景是城堡的石桥走廊和旗帜。',
         en=f'tall composition, top half: king rhoam, large old man, white beard, golden crown, blue royal robe, red cape, '
            f'standing, stern, arm outstretched pointing; bottom half: {ZELDA}, kneeling on one knee before him, head down, '
            'fists clenched; link kneeling behind her, smaller, blue tunic; castle stone bridge walkway, blue banners, towers'),
    dict(id='m18', title='回忆「大师之剑」', box=(45.5, 22, 9, 15), size=(576, 1536),
         zh='窄长竖幅，在挂毯正中，相当于《时之笛》挂毯里那把大师之剑。剑尖朝下插在三角形石座上，一束光从上方落下；顶上是长着人脸、开着粉花的德库树，底下是身穿破损白裙、跪着把手放在剑柄上的塞尔达，旁边两只小克洛格。',
         en=f'very tall narrow composition, center: {SWORD}, standing blade-down in a triangular stone pedestal, shaft of pale light '
            'from above, top: great deku tree, huge old tree with a wise face on its trunk and pink blossoms, '
            f'bottom: {ZELDA_W}, torn dirty dress, kneeling, one hand resting on the sword hilt, two tiny koroks beside her, '
            'deep green forest, fireflies, vertical symmetry'),
    dict(id='m13', title='回忆「未觉醒之力」', box=(54.5, 22, 15.5, 15), size=(640, 1536),
         zh='竖幅，夜晚。上方是带翅膀的女神石像；中间是塞尔达穿白色礼裙站在齐腰深的泉水里，双手合十闭眼祈祷；下方岸边是背对她站岗的林克。月亮、萤火虫，石柱环绕。',
         en=f'tall composition, night, top: large winged goddess stone statue, smiling, moss; middle: {ZELDA_W}, standing waist-deep '
            'in a still spring pool, hands clasped in prayer, eyes closed, seen from the side; bottom: link standing guard on the shore '
            'with his back to her, blue tunic, sword on back; full moon, fireflies, broken stone pillars, dark blue and teal palette'),

    # ---------- 左右两列（围着中央） ----------
    dict(id='m03', title='回忆「决意与苦恼」', box=(5.5, 22, 24.5, 7.5), size=(1216, 832),
         zh='塞尔达蹲在一座没有亮起来的古代神庙门前，把希卡石板按在基座上，一脸懊恼；右侧林克骑着棕马刚到。神庙是深色石头、橙色纹路暗着。',
         en=f'{ZELDA}, crouching in front of a sealed ancient shrine entrance \\(dark stone dome with unlit orange swirl patterns\\), '
            'pressing a sheikah slate against a small pedestal, frustrated expression; right side: link arriving on a brown horse, '
            'blue tunic; grassy hill, grey rocks, cloudy sky'),
    dict(id='m05', title='回忆「塞尔达的焦躁」', box=(70, 22, 24.5, 7.5), size=(1216, 832),
         zh='崖顶的古代石柱之间，塞尔达转过身冲着林克发火，身体前倾、一只手握拳；林克隔着几步远站着不动，面无表情。两人之间留出明显的空隙。',
         en=f'{ZELDA}, turned around facing left, leaning forward, shouting, angry, one fist clenched at her side; '
            'link standing still several steps away on the left, blue tunic, expressionless, sword on back; wide empty gap between them, '
            'cliff top, row of tall ancient stone columns, windy grass, pale sky'),
    dict(id='m02', title='回忆「英杰力巴尔」', box=(5.5, 29.5, 24.5, 7.5), size=(1216, 832),
         zh='力巴尔张开双翼，乘着螺旋上升的气流从木制平台上直冲天空，背着大弓；林克小小地站在平台上仰头看。背景是利特村的石柱，远处天上是鸟形的神兽瓦·梅德。',
         en=f'{REVALI}, large bow on back, soaring straight upward with wings spread wide, spiral updraft wind lines beneath him, '
            'smug; link small, standing on a wooden landing platform below looking up, blue tunic; tall rock spire with wooden walkways, '
            f'far in the sky: {MEDOH}, flying, small, cold blue sky',
         neg=NEG_BEAST),
    dict(id='m04', title='回忆「英杰达尔克尔」', box=(70, 29.5, 24.5, 7.5), size=(1216, 832),
         zh='火山上，达尔克尔哈哈大笑着一巴掌拍在林克背上，林克被拍得往前踉跄。两人头顶罩着一层橙红色的半球形护盾，落石砸在上面弹开。脚下是蜥蜴形神兽瓦·鲁达尼亚的背，远处是岩浆。',
         en=f'{DARUK}, laughing with mouth wide open, slapping link on the back with one huge hand; link stumbling forward, '
            'blue tunic, surprised; translucent orange-red dome barrier above them, falling boulders bouncing off the dome, '
            f'they stand on the flat stone back of {RUDANIA}, volcano, lava rivers, red sky',
         neg=NEG_BEAST),
    dict(id='m07', title='回忆「依盖队之凶刃」', box=(5.5, 37, 24.5, 7.5), size=(1216, 832),
         zh='沙漠绿洲边，塞尔达跌坐在地往后退；三个依盖队（红色紧身衣、白面具上倒着的希卡之眼、手持镰刀）扑过来。林克背对画面挡在她身前，大师之剑刚挥出一道弧光，最前面那个刺客向后倒。',
         en=f'{ZELDA}, fallen on the sand, leaning back on her hands, frightened; three yiga clan footsoldiers, red bodysuit, '
            'white mask with upside-down eye symbol, curved sickle, lunging from the right; link between them with his back to the viewer, '
            f'blue tunic, mid-slash, {SWORD}, white sword arc, the nearest attacker falling backward; desert oasis, palm trees, sand dunes'),
    dict(id='m08', title='回忆「预兆」', box=(70, 37, 24.5, 7.5), size=(1216, 832),
         zh='黄昏的原野上，林克累得坐在地上，大师之剑插在身旁；塞尔达跪在他旁边替他包扎手臂，却抬头担忧地望向远处的乌云。四周倒着一地魔物（波克布林、莫力布林）。',
         en=f'link sitting on the ground, exhausted, blue tunic, {SWORD} stuck in the ground beside him; {ZELDA}, kneeling next to him, '
            'bandaging his forearm, looking up worried toward dark clouds on the horizon; many defeated monsters lying around, '
            'bokoblins, moblins, dropped clubs and spears, open field, dusk, orange and grey sky'),
    dict(id='m10', title='回忆「英杰米法」', box=(5.5, 44.5, 24.5, 7.5), size=(1216, 832),
         zh='傍晚，米法和林克并排坐在象形神兽瓦·露塔的鼻子上。米法双手发出淡蓝色的光，按在林克的小臂上为他疗伤，神情温柔；林克侧头看着她。远处是水库和瀑布。',
         en=f'outdoors, background: {RUTA}, towering behind the two figures, standing in a lake; foreground: {MIPHA}, sitting side by side with link on a stone ledge, her hands glowing light blue, '
            'healing his forearm, gentle smile, looking down; link sitting, blue tunic, looking at her; reservoir lake, waterfalls, '
            'curved zora architecture, evening, soft purple and teal',
         simple='2 figures only, mipha \\(small red zora girl, red and white skin, red fish-tail head fin, light blue sash\\) and link '
                '\\(blonde hair, light blue tunic\\) sitting side by side facing the viewer, her two hands glowing light blue over his forearm, '
                'behind them one large simple elephant-shaped emblem in dark teal with light blue swirl lines, a few wavy water lines at the bottom, '
                'plain dark teal background, no scenery',
         neg=NEG_BEAST),
    dict(id='m06', title='回忆「英杰乌尔波扎」', box=(70, 44.5, 24.5, 7.5), size=(1216, 832),
         zh='沙漠的星空下，骆驼形神兽瓦·娜波力斯的平台上，塞尔达靠着乌尔波扎睡着了。乌尔波扎抬手打了个响指，一道闪电从夜空劈下；左侧走来的林克被吓了一跳。',
         en=f'{URBOSA}, sitting on a stone ledge, one arm raised snapping her fingers, sly smile; {ZELDA}, asleep leaning against her; '
            'a bright green-yellow lightning bolt striking down from the night sky nearby; link on the left, blue tunic, startled, '
            f'stepping back; stone platform on top of {NABORIS}, desert night, stars, crescent moon',
         neg=NEG_BEAST),

    # ---------- 中央下方三排 ----------
    dict(id='m09', title='回忆「静谧公主」', box=(5.5, 52, 24.5, 7.5), size=(1216, 832),
         zh='林间草地上，塞尔达趴在地上看一朵花瓣由白渐蓝的静谧公主，接着双手捧着一只小青蛙举到林克面前，眼睛发亮；林克身体往后仰，一脸为难。',
         en=f'{ZELDA}, kneeling in a grassy meadow, holding a small green frog in both cupped hands toward link, excited sparkling eyes, '
            'big smile; link leaning back, blue tunic, reluctant; in the foreground a silent princess flower, star-shaped white petals with blue tips, '
            'glowing softly; forest glade, tall trees, sunlight'),
    dict(id='m11', title='回忆「避雨」', box=(30, 52, 40, 7.5), size=(1536, 640),
         zh='宽幅，大雨。画面中间一棵树冠很大的树，塞尔达抱膝坐在树下的石头上看着林克；左侧林克在雨里练剑，大师之剑正挥到一半，脚下溅起水花。灰绿色调，整幅画都是斜着的雨线。',
         en=f'heavy rain, diagonal rain lines across the whole image, center: large tree with wide canopy, {ZELDA}, sitting on a stone under the tree, '
            f'hugging her knees, watching; left: link practicing sword swings in the rain, blue tunic, {SWORD}, mid-swing, water splashing at his feet; '
            'stone ruins, puddles, grey-green palette'),
    dict(id='m14', title='回忆「前往拉聂尔山」', box=(70, 52, 24.5, 7.5), size=(1216, 832),
         zh='雪山脚下的石门前，四位英杰站成一排等着；塞尔达穿白色礼裙从山路上走下来，低头轻轻摇头，林克跟在她身后。背景是白雪覆盖的拉聂尔山。',
         en=f'{ZELDA_W}, walking down a stone path, head lowered, shaking her head, sad; link following behind her, blue tunic; '
            'four figures waiting in a row at a stone gate in the foreground: huge goron, navy blue bird man, small red zora girl, '
            'tall gerudo woman, all with light blue sashes; huge snowy mountain behind, stone archway, cold blue and white palette, group'),
    dict(id='m15', title='回忆「大灾厄复活」', box=(5.5, 59.5, 30.5, 7.5), size=(1344, 768),
         zh='海拉鲁城堡在画面正中，一头由暗红和紫黑色烟雾组成的巨大野猪形怪物盘绕着城堡尖塔升起，眼睛发黄光。天空红黑。近处山坡上是塞尔达、林克和四位英杰回头望的小剪影。',
         en='castle with tall spires in the center, enormous boar-shaped beast made of dark crimson and purple-black smoke coiling around the spires, '
            'glowing yellow eyes, tusks, swirling magenta malice, red and black sky, pillars of dark smoke rising from the ground, '
            'foreground: tiny dark silhouettes of six figures on a hill looking back at the castle, calamity ganon',
         neg='close-up characters'),
    dict(id='m16', title='回忆「绝望」', box=(36, 59.5, 28, 7.5), size=(1216, 832),
         zh='夜雨里的泥泞森林，塞尔达穿着弄脏的白裙跪倒在地、双手捂脸痛哭，林克单膝跪在她面前扶着她的肩。远处树影后面是红色的火光和守护者亮着红眼的剪影。',
         en=f'night, rain, muddy forest floor, {ZELDA_W}, dirty dress, collapsed on her knees, crying, hands covering her face; '
            'link kneeling on one knee in front of her, blue tunic, hands on her shoulders; dark tree trunks, far background: red fire glow, '
            'silhouettes of spider-like machines with single glowing red eyes, dark blue and red palette'),
    dict(id='m17', title='回忆「塞尔达之觉醒」', box=(64, 59.5, 30.5, 7.5), size=(1344, 768),
         zh='塞尔达穿着破损的白裙挡在林克身前，右手掌心向前伸出，手背上的三角力量纹章发出金光，金色的光向四周炸开。林克在她身后拄着大师之剑半跪、浑身是伤。对面几台守护者的红色瞄准线正指着他们，最近的一台被金光掀翻。',
         en=f'{ZELDA_W}, torn dress, standing protectively in front, right arm thrust forward palm out, glowing golden triforce mark '
            'on the back of her hand, huge burst of golden light radiating outward; behind her link kneeling wounded, leaning on the '
            f'{SWORD}, blue tunic torn; opposite: several {GUARD}, thin red targeting laser lines pointing at them, the nearest one '
            'being blown over by the light; burning field, broken machine wrecks, night',
         simple='princess zelda \\(long blonde hair, white dress\\) standing in the center, right arm thrust forward palm out, a golden triforce '
                'symbol of three triangles above her hand, straight golden rays radiating outward from it, behind her on the left link '
                '\\(blonde hair, light blue tunic\\) kneeling and leaning on a sword, on the right one spider-like machine with a single red eye '
                'and thin legs tipping over, plain dark rust-red background, no scenery'),

    # ---------- DLC「英杰们的诗篇」两排 ----------
    dict(id='d_sword', title='DLC · 一击必杀之剑', box=(5.5, 67, 17.8, 6), size=(1152, 896),
         zh='复苏神庙的石台上方悬着一把造型奇特的短剑：两根平行的叉齿、发淡蓝白色的光，圆环形剑柄。林克伸手去握，剑的光把他整个人照亮。',
         en='link, blue tunic, reaching up with one hand toward a strange short sword floating above a stone pedestal, the sword has '
            'two parallel prongs like a tuning fork, glowing pale blue-white, ring-shaped hilt, rays of light, dark stone chamber, '
            'glowing orange constellation lines on walls, one-hit obliterator'),
    dict(id='d_trial', title='DLC · 英杰的试炼', box=(23.3, 67, 17.8, 6), size=(1152, 896),
         zh='紫黑色的虚空里一圈发光的圆形平台，林克持剑面对水咒·加农：一个瘦高的怨念怪物，红色乱发、蓝色独眼面具，手握一杆发蓝光的长枪。',
         en='link, blue tunic, sword and shield raised, facing a tall thin monster made of dark malice, long red mane, '
            'blue glowing single-eye mask, holding a very long glowing light blue spear, waterblight ganon, round glowing floor platform, '
            'purple-black void background, floating water cubes'),
    dict(id='d_kass', title='DLC · 卡西瓦与师傅的诗', box=(41.1, 67, 17.8, 6), size=(1152, 896),
         zh='夕阳下，利特族吟游诗人卡西瓦（高大的鹦鹉模样，蓝色羽毛带黄、红、白）站在岩石上拉着手风琴，音符飘在空中，脚边摊着一卷写了一半的乐谱。',
         en='kass, rito, large anthropomorphic parrot, blue feathers with yellow, red and white accents, yellow beak, playing a concertina accordion, '
            'eyes closed, standing on a rock, musical notes floating in the air, an unfinished music scroll and a feather quill at his feet, '
            'sunset, rock spire village silhouette',
         neg='human'),
    dict(id='d_monk', title='DLC · 导师米兹·乔西亚', box=(58.9, 67, 17.8, 6), size=(1152, 896),
         zh='蓝光照亮的空中平台上，干瘦的希卡导师米兹·乔西亚（深色皮肤、宽檐斗笠垂着印有希卡之眼的面帘、一身念珠）摆出架势持刀而立，身后是几个半透明的分身。林克持剑与他对峙。',
         en='monk maz koshia, tall emaciated sheikah monk, dark grey skin, wide conical hat with a cloth veil bearing an eye symbol, '
            'prayer beads, loincloth, combat stance holding a glowing blade, several translucent mirror copies of him behind; '
            'link facing him with sword drawn, blue tunic, seen from behind; square arena platform in the sky, light blue glowing lines, clouds'),
    dict(id='d_cycle', title='DLC · 大师摩托零式', box=(76.7, 67, 17.8, 6), size=(1152, 896),
         zh='林克骑着大师摩托零式在原野上飞驰：古代希卡风格的摩托，车头像一只独角马头，车身深色石质，带橙色和青色的发光纹路，两个大轮子，后面拖着一道尘土。',
         en='link, blue tunic, riding a motorcycle at high speed, leaning forward, the motorcycle is ancient stone-like machinery '
            'with a horse-head-shaped front with a single horn, glowing orange and teal line patterns, two large wheels, dust trail behind, '
            'open grassy plain, distant mountains, side view, master cycle zero'),
    dict(id='d_mipha', title='DLC · 回忆「英杰米法之诗」', box=(5.5, 73, 22.25, 6.5), size=(1216, 832),
         zh='瀑布顶上，米法拿着三叉戟低头看：幼年的希多（小小的红色佐拉孩子）正奋力往瀑布上游。一旁的桥上，塞尔达正朝她走来。晴天，佐拉领地。',
         en=f'{MIPHA}, holding a silver trident, standing at the top of a waterfall, looking down encouragingly; a tiny red zora child '
            f'swimming up the waterfall, struggling, splashing; {ZELDA}, walking toward her on a curved bridge at the side; '
            'zora domain, luminous blue stone arches, bright day'),
    dict(id='d_daruk', title='DLC · 回忆「英杰达尔克尔之诗」', box=(27.75, 73, 22.25, 6.5), size=(1216, 832),
         zh='山路上，一只小狗摇着尾巴冲达尔克尔叫；达尔克尔吓得抱头缩成一团，身上罩着橙红色的护盾。旁边的塞尔达捂嘴偷笑，林克一脸平静。带一点喜剧感。',
         en=f'{DARUK}, cowering, curled up covering his head with both arms, terrified, translucent orange-red dome barrier around him; '
            f'a small friendly dog barking and wagging its tail in front of him; {ZELDA}, hand over mouth, giggling; '
            'link standing calmly, blue tunic; rocky mountain trail, comical'),
    dict(id='d_revali', title='DLC · 回忆「英杰力巴尔之诗」', box=(50, 73, 22.25, 6.5), size=(1216, 832),
         zh='黄昏的雪山里，圆形峡谷的飞行训练场上空，力巴尔正在气流里艰难地往上冲，身形歪斜、羽毛四散。下方的木屋平台上，塞尔达仰头看着他。',
         en=f'{REVALI}, in mid-air struggling to fly upward inside a whirling updraft, off balance, loose feathers scattering, determined; '
            f'below: {ZELDA}, small, standing on a wooden lodge platform looking up; circular canyon with archery targets, '
            'snowy mountains, dusk, cold blue and orange'),
    dict(id='d_urbosa', title='DLC · 回忆「英杰乌尔波扎之诗」', box=(72.25, 73, 22.25, 6.5), size=(1216, 832),
         zh='夜晚的格鲁德宫殿露台上，乌尔波扎把手搭在塞尔达肩上和她说话，神情像长辈。两人身后的夜空里，淡淡地浮着一位戴王冠的女性的侧影，那是塞尔达的母亲。暖色灯火。',
         en=f'{URBOSA}, standing, one hand resting on the shoulder of {ZELDA}, talking gently, motherly smile; zelda looking up at her; '
            'palace balcony with lanterns, desert town below, night sky, in the sky a faint pale silhouette of a queen with a crown '
            'and long hair in profile, warm orange lantern light'),

    # ---------- 最终战和底部横条 ----------
    dict(id='ganon', title='灾厄加农', box=(5.5, 79.5, 89, 10.5), size=(1728, 576),
         zh='整幅最宽的一块，相当于《时之笛》挂毯底部的魔王加农。正中是一头由怨念和火焰组成的巨大野猪（魔兽加农），金色的眼睛、獠牙，身上是橙色和品红的火；后面是海拉鲁城堡的剪影。右侧林克骑在马上拉满发金光的弓，左侧塞尔达穿白裙举手放出金色的封印之光。地面是燃烧的原野，天空红黑。',
         en='very wide composition, center: gigantic boar-shaped beast made of dark malice and flames, golden glowing eyes, huge tusks, '
            'orange and magenta fire along its back, dark beast ganon; castle silhouette behind it; right side: link on a galloping horse, '
            f'blue tunic, drawing a glowing golden bow, golden arrow; left side: {ZELDA_W}, one hand raised, radiating golden light, '
            'triforce symbol glowing behind her; burning field, red and black sky, symmetrical layout'),
    dict(id='korok', title='克洛格的种子', box=(5.5, 90.5, 24.5, 7), size=(1216, 832),
         zh='森林里，一块被掀起的石头底下蹦出一只克洛格（木头小身体、叶子面具），高举双手；旁边还有两只躲在树后和花丛里探头。空中飘着一颗金色的种子和几片叶子。',
         en='no humans, korok, three small forest spirits with light brown wooden bodies and green leaf masks, one jumping out from under a lifted rock '
            'with both arms raised, one peeking from behind a tree, one hiding in flowers, a golden seed floating with sparkles, floating leaves, '
            'forest floor, mushrooms',
         neg='human'),
    dict(id='d_photo', title='DLC · 回忆「英杰们的诗篇」', box=(30, 90.5, 40, 7), size=(1536, 640),
         zh='宽幅，挂毯最底下正中，相当于《时之笛》挂毯的片尾。一张挤在一起的合影：达尔克尔从后面张开双臂把所有人一把搂住，中间的塞尔达笑着，林克在她旁边愣住，米法吓了一跳，力巴尔张着嘴一脸不满，乌尔波扎在笑。所有人都被挤得东倒西歪。背景是城堡的庭院。',
         en=f'group photo, 6+others, everyone squeezed together and tilted, back: {DARUK}, grinning, hugging everyone with both huge arms; '
            f'center: {ZELDA}, laughing; next to her link, blue tunic, wide-eyed; mipha \\(small red zora girl\\) surprised; '
            'revali \\(navy blue bird man\\) annoyed with beak open; urbosa \\(tall gerudo woman, red ponytail\\) smiling; '
            'all wearing light blue sashes, castle courtyard, sunny, front view'),
    dict(id='stable', title='马宿', box=(70, 90.5, 24.5, 7), size=(1216, 832),
         zh='草原上的马宿：圆形帐篷屋顶上立着一个巨大的木头马头，旁边是木栅栏围场。林克牵着一匹棕色白鬃的马走向柜台，柜台后的人在挥手，门口有一口锅和一只狗。',
         en='stable building, large round tent with a giant wooden horse head sculpture on the roof, wooden fenced paddock, '
            'link leading a brown horse with white mane by the reins toward the front counter, blue tunic, a man waving behind the counter, '
            'cooking pot over a fire, a dog, grassy plain, blue sky'),
]


# ---------- 整句版画面（--model qwen / sdxl 用）----------
# 每块只留一两个人物加一个标志物，背景留空；角色写外貌，不写名字。
_HERO = 'a young elf-eared hero with short blond hair and a boyish clean-shaven face, wearing a light blue tunic'
_PB = 'a princess with long blond hair and pointed ears, wearing a royal blue blouse and dark trousers'
_PW = 'a princess with long blond hair and pointed ears, wearing a plain white dress'
_FISH = 'a small red fish-woman with a white face and a long red fin hanging from her head like a tail'
_ROCK = 'a huge round rock-man with white spiky hair and a white beard, wearing a light blue sash'
_BIRD = 'a proud navy-blue bird-man with a yellow beak, wearing a light blue scarf'
_DESERT = 'a very tall dark-skinned warrior woman with a long red ponytail and gold jewelry, wearing a light blue skirt'
_GUARD = ('an ancient machine with a round body like an upside-down pot carved with spirals, a single glowing eye, '
          'and six long jointed legs')
_SWORD = 'a sword with a silver blade and a purple winged hilt'


def _beast(animal):
    return (f'a colossal ancient machine built in the shape of {animal}, made of carved stone blocks with visible seams, '
            'spiral carvings and glowing pale blue lines, clearly a machine and not a living animal')


NL = {
    # 底图固定部分：不接 NL_STYLE，这里自己把话说完整
    'b_cloth': 'A flat, evenly lit close-up of plain coarse woven wool cloth in dark olive brown. Only the weave of the threads is visible. No pattern, no objects, no folds.',
    'b_border': 'A tall narrow vertical strip of woven tapestry border. Rust red cloth with gold thread: a repeating column of a stylized eye symbol with three lashes above and one teardrop below, alternating with small triangles, with a thin gold line along each edge. Flat, symmetrical, nothing else.',
    'b_frieze': 'A wide horizontal strip of woven tapestry. Tan cloth with dark brown thread: one row of square ancient rune glyphs, with a small leaf-shaped mask face between every few glyphs. Flat, symmetrical, two colors only.',
    'b_temple': 'Scene: in the center stands a ruined stone cathedral with one tall pointed spire and broken walls, on a grassy hill. Far behind it are two mountain peaks split apart like a cleft, under a pale orange dawn sky. No people.',
    'b_hex': 'A flat emblem seen from the front: a large dark teal hexagon. In its center is an orange stylized eye symbol with three lashes above and one teardrop below. At four corners sit four round medallions: a blue elephant, a red lizard, a green bird and a yellow camel. Thin pale blue lines connect each medallion to the center. Perfectly symmetrical, no people, no scenery.',

    'wake': f'Scene: a young elf-eared hero with blond hair, bare-chested in brown shorts, lies on his back in a shallow stone basin of glowing pale blue water, his eyes just opening. Around him the dark cave wall is marked with thin orange and blue lines and dots like constellations.',
    'slate': 'Scene: a single object in the center: an upright rectangular dark stone tablet with a handle on top, bearing an orange stylized eye symbol with three lashes and one teardrop. Thin pale blue rays spread out from it. No people.',
    'oldman': 'Scene: on the left an old man with a long white beard in a brown hooded cloak, holding a wooden staff, stands beside a small campfire and holds out a folded reddish-brown cloth glider with a wooden frame. On the right a young elf-eared hero with blond hair, seen from behind, reaches for it. Far in the background a tiny castle is wrapped in dark crimson smoke.',
    'ancient': 'Scene drawn like a primitive cave pictograph in orange and brown: at the top a huge black boar-shaped beast wrapped in swirling smoke. At the bottom center a tiny red-haired hero with a sword and a tiny princess giving off golden rays. In the four corners four machine animals (an elephant, a lizard, a bird, a camel) each fire a pale blue beam at the beast. Small spider-like machines form a ring around the scene.',
    'm01': f'Scene: in the center {_HERO} kneels on one knee with his head bowed, a sword on his back. Facing him stands {_PB}, holding her right hand out flat above his head. Behind them stand four small figures in a row, all with light blue sashes: a round rock-man, a navy-blue bird-man, a small red fish-woman and a tall woman with a red ponytail.',
    'purah': 'Scene: a small girl with white hair in a bun and round red glasses stands on a wooden stool, one hand raised with a pointing finger and a cheerful grin. Beside her is a stone furnace holding a bright blue flame, and a pile of books.',
    'm12': f'Tall narrow scene: at the top stands a large stern king with a white beard, a golden crown, a blue robe and a red cape, pointing down with one arm. Below him {_PB} kneels with her head bowed and her fists clenched. A blue banner hangs behind the king.',
    'm18': f'Tall narrow scene: in the center {_SWORD} stands point-down in a triangular stone pedestal, under a pale shaft of light. Above it is a great old tree with a wise face on its trunk and pink blossoms. Below it {_PW}, torn and stained, kneels with one hand on the hilt. Two tiny wooden forest sprites with leaf masks stand beside her.',
    'm13': f'Tall narrow scene at night: at the top a winged stone statue of a smiling goddess. In the middle {_PW} stands waist-deep in a pool with her hands clasped in prayer and her eyes closed. A full moon and a few fireflies. At the bottom {_HERO} stands guard with his back turned.',
    'm03': f'Scene: on the left {_PB} crouches before a small dark stone dome with unlit orange spiral marks, pressing a stone tablet against a pedestal with a frustrated face. On the right {_HERO} arrives riding a brown horse.',
    'm05': f'Scene: on the right {_PB} has turned around and leans forward, shouting angrily with one fist clenched. On the left, several steps away with a wide empty gap between them, {_HERO} stands still and expressionless. Three tall ancient stone columns behind them.',
    'm02': f'Scene: {_BIRD} with a large bow on his back soars straight upward with his wings spread wide, riding a spiral of wind lines. Below, on a small wooden platform, {_HERO} looks up at him. Far in the sky is {_beast("a great bird with wide flat wings")}.',
    'm04': f'Scene: {_ROCK} laughs with his mouth wide open and slaps a young hero on the back with one huge hand. The hero, {_HERO}, stumbles forward. A translucent orange-red dome covers them both and two falling boulders bounce off it. Below them is a line of red lava.',
    'm07': f'Scene: on the left {_PB} has fallen on the sand and leans back in fear. In the middle {_HERO}, seen from behind, swings {_SWORD} in a white arc. On the right two masked assassins in red bodysuits, with white masks showing an upside-down eye symbol and holding curved sickles, are knocked backward. One palm tree.',
    'm08': f'Scene: {_HERO} sits exhausted on the ground with {_SWORD} stuck in the earth beside him. {_PB} kneels next to him, bandaging his forearm, but looks up with a worried face toward a dark cloud. Three small defeated pig-faced monsters lie around them with dropped clubs.',
    'm10': f'Scene: two small figures sit side by side in the lower center, facing the viewer. On the left {_HERO}. On the right {_FISH} wearing silver jewelry; both her hands glow pale blue as she holds his forearm to heal it. Behind them, filling the upper half, stands {_beast("an elephant with a long trunk")}. A few wavy lines of water at the bottom.',
    'm06': f'Scene at night: {_DESERT} sits on a stone ledge with one arm raised, snapping her fingers, with a sly smile. {_PB} sleeps leaning against her. A bright yellow lightning bolt strikes down beside them. On the left {_HERO} jumps back, startled. A crescent moon and stars.',
    'm09': f'Scene: {_PB} kneels in the grass and holds out a small green frog in both cupped hands with an excited smile. {_HERO} leans back, reluctant. In the foreground grows one large star-shaped flower with white petals and blue tips.',
    'm11': f'Wide scene in heavy rain, with diagonal rain lines across the whole panel: in the center one large tree with a wide crown. Under it {_PB} sits on a stone hugging her knees. On the left {_HERO} practices swinging {_SWORD} in the rain.',
    'm14': f'Scene: at the top a huge snowy mountain peak and a stone archway. {_PW} walks down a path with her head lowered. Below, four small figures wait in a row, all with light blue sashes: a round rock-man, a navy-blue bird-man, a small red fish-woman and a tall woman with a red ponytail.',
    'm15': 'Scene: in the center a castle with tall spires. An enormous boar-shaped beast made of dark crimson and black smoke, with glowing yellow eyes and tusks, coils around the spires. The sky is red and black. At the bottom, six tiny dark figures on a hill look up at it.',
    'm16': f'Scene at night in the rain: {_PW}, stained with mud, has collapsed on her knees and weeps with her hands covering her face. {_HERO} kneels in front of her with his hands on her shoulders. Behind them are dark tree trunks and a distant red glow of fire.',
    'm17': f'Scene: in the center stands {_PW}, torn, her right arm thrust forward with the palm out. On the back of her raised hand glows a small golden emblem of three triangles arranged as one larger triangle, and straight golden rays spread from her hand across the panel. Behind her on the left {_HERO}, wounded, kneels leaning on {_SWORD}. On the right {_GUARD}, its eye red, is thrown backward by the light.',
    'd_sword': f'Scene: {_HERO} reaches up with one hand toward a strange short sword floating above a stone pedestal. The sword has two parallel prongs like a tuning fork and a ring-shaped hilt, and glows pale blue-white with rays of light.',
    'd_trial': f'Scene: on the left {_HERO} raises a sword and shield. On the right stands a tall thin monster made of dark smoke with a long red mane and a blue one-eyed mask, holding a very long glowing pale blue spear. They stand on a round glowing platform against a purple-black ground.',
    'd_kass': 'Scene: a large parrot-like bird-man with blue feathers and yellow, red and white markings plays a small accordion with his eyes closed, standing on a rock. Musical notes float in the air. At his feet lie an unrolled scroll of music and a feather quill. A low orange sun behind him.',
    'd_monk': f'Scene: on the right a tall, very thin monk with dark grey skin, wearing a wide cone-shaped hat with a cloth veil that bears an eye symbol, and strings of prayer beads, stands in a fighting stance holding a glowing blade. Two pale translucent copies of him stand behind. On the left {_HERO}, seen from behind, faces him with a sword. Pale blue lines on the floor.',
    'd_cycle': f'Scene, side view: {_HERO} rides a motorcycle at speed, leaning forward. The motorcycle is an ancient stone machine whose front is shaped like a horse head with a single horn, with glowing orange and teal lines and two large wheels. A trail of dust behind it.',
    'd_mipha': f'Scene: at the top of a waterfall stands {_FISH}, holding a silver trident and looking down kindly. In the falling water below her a tiny red fish-child swims upward with great effort, splashing. On the right {_PB} walks toward her across a small curved bridge.',
    'd_daruk': f'Comical scene: {_ROCK} cowers on the ground, curled up with both arms over his head, inside a translucent orange-red dome. In front of him a small friendly dog barks and wags its tail. On the right {_PB} giggles with a hand over her mouth.',
    'd_revali': f'Scene: {_BIRD} struggles in mid-air inside a whirling column of wind, off balance, with loose feathers scattering around him. Below on a small wooden platform {_PB} looks up at him. Round archery targets and a snowy peak in the background.',
    'd_urbosa': f'Scene at night: {_DESERT} stands with one hand resting gently on the shoulder of {_PB}, who looks up at her. Two hanging lanterns. In the sky above them, drawn only as a pale outline, is the profile of a queen with a crown and long hair.',
    'ganon': f'Very wide scene: in the center a gigantic boar-shaped beast made of dark smoke and flame, with glowing golden eyes, huge tusks, and orange and magenta fire along its back. Behind it the silhouette of a castle. On the right {_HERO} on a galloping horse draws a glowing golden bow. On the left {_PW} raises one hand, giving off golden light, with a golden emblem of three triangles behind her. The sky is red and black.',
    'korok': 'Scene: three tiny forest sprites with light brown wooden bodies and green leaf masks for faces. One jumps out from under a lifted rock with both arms raised, one peeks from behind a tree, one hides among flowers. A golden seed floats above them with a few drifting leaves. No humans.',
    'd_photo': f'Wide scene, a crowded group portrait facing the viewer, everyone squeezed together and tilted: at the back {_ROCK} grins and hugs everyone with both huge arms. In the middle {_PB} laughs. Beside her {_HERO} looks wide-eyed. Also squeezed in: a surprised small red fish-woman, an annoyed navy-blue bird-man with his beak open, and a smiling tall woman with a red ponytail.',
    'stable': f'Scene: a large round tent with a giant wooden horse head on its roof, beside a wooden fence. {_HERO} leads a brown horse with a white mane toward the tent. A man waves from behind a counter. A cooking pot over a small fire and a dog.',
}
