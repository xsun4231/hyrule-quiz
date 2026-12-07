"""按作品生成各作主要角色的 Q 版形象（答题反馈里“出自《X》”旁边的小头像）。

画风、负面词、工作流都沿用 gen.py，只是角色表换成下面的 CAST。
结果写到 art/out/cast/<id>_<seed>.png，挑好后用 cutout.py --cast 抠图。

  python art/gen_cast.py --all
  python art/gen_cast.py tetra midna --seeds 33 44
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # 用 python -I 运行时也能找到 gen.py
import gen  # noqa: E402

# id: (作品, 中文名, 提示词)。id 与 src/data/cast.js 一致
CAST = {
    # 塞尔达传说（1986）
    'link_loz': ('loz', '林克', 'link, the legend of zelda (nes), 1boy, brown hair, pointy ears, green tunic, green pointed hat, '
                 'holding wooden sword, small round shield, retro, determined smile'),
    'ganon_loz': ('loz', '加农', 'ganon, the legend of zelda, pig demon, boar head, tusks, blue skin, red cape, holding trident, '
                  'monster, no humans, comical, angry'),
    # 林克的冒险
    'dark_link': ('aol', '黑暗林克', 'dark link, the legend of zelda, 1boy, black tunic, black hat, grey skin, red eyes, '
                  'pointy ears, holding sword, smirk, dark aura'),
    # 众神的三角力量
    'bunny_link': ('alttp', '兔子林克', 'link, a link to the past, bunny, pink rabbit, rabbit ears, green hat, no humans, '
                   'confused, sweatdrop, hopping'),
    'agahnim': ('alttp', '阿格尼姆', 'agahnim, the legend of zelda, wizard, 1boy, red robe, hood, green skin, long beard, '
                'casting spell, magic orb, sinister smile'),
    # 织梦岛
    'marin': ('la', '玛琳', "marin (zelda), link's awakening, 1girl, long red hair, hibiscus flower in hair, red dress, "
              'white collar, singing, eyes closed, music notes, holding seashell'),
    'link_la': ('la', '林克', "link, link's awakening, 1boy, blonde hair, green tunic, green hat, toy-like, plastic figure style, "
                'holding shield, big round eyes'),
    # 时之笛
    'saria': ('oot', '萨莉亚', 'saria, ocarina of time, 1girl, kokiri, short green hair, green headband, green outfit, '
              'playing ocarina, music notes, smile'),
    'sheik': ('oot', '希克', 'sheik, ocarina of time, 1girl, sheikah, blonde hair, face covered, blue bodysuit, white wrappings, '
              'sheikah eye symbol, holding harp, mysterious'),
    'ruto': ('oot', '露托', 'princess ruto, ocarina of time, 1girl, zora, blue skin, fish tail head, fins, pout, '
             'hands on hips, bubbles'),
    'navi': ('oot', '纳维', 'navi, the legend of zelda, fairy, glowing blue orb, insect wings, no humans, sparkle, '
             'speech bubble, exclamation mark'),
    # 姆吉拉的假面
    'skull_kid': ('mm', '骷髅小子', "skull kid, majora's mask, wearing majora's mask, heart-shaped mask, straw hat, red cape, "
                  'puppet-like body, crouching, mischievous'),
    'deku_link': ('mm', '德库林克', "deku link, majora's mask, deku scrub, wooden body, leaf hat, pinwheel mouth, "
                  'round orange eyes, no humans, spinning'),
    'mask_salesman': ('mm', '幸福面具店老板', "happy mask salesman, 1boy, solo, red hair, squinting, closed eyes, wide toothy smile, "
                      'face visible, purple shirt, hands clasped, big backpack, many masks hanging on backpack'),
    # 不可思议的果实
    'din': ('oos', '丁', 'din (zelda), oracle of seasons, 1girl, dancer, red hair, dark skin, bandeau, harem pants, '
            'dancing, fire swirl, cheerful'),
    'nayru': ('ooa', '奈尔', 'nayru (zelda), oracle of ages, 1girl, singer, long blue hair, white dress, blue scarf, '
              'singing, holding harp, gentle'),
    # 四支剑 / 四支剑+
    'vaati': ('fs', '瓦提', 'vaati, the legend of zelda, 1boy, purple skin, lavender hair, red eye, purple robe, '
              'cape, floating, smug, wind'),
    'four_links': ('fsa', '四个林克', '4boys, link, four swords, quadruplets, same face, blonde hair, pointy ears, '
                   'green tunic and green hat, red tunic and red hat, blue tunic and blue hat, purple tunic and purple hat, '
                   'standing in a row, holding swords, cheering'),
    # 风之杖
    'toon_link': ('ww', '林克', 'toon link, the wind waker, 1boy, cat eyes, blonde hair, green tunic, green hat, '
                  'holding conductor baton, waving baton, wind'),
    'tetra': ('ww', '泰特拉', 'tetra, the wind waker, 1girl, pirate, blonde hair, ponytail, tan skin, blue shirt, '
              'red scarf, hand on hip, smirk, dagger'),
    'aryll': ('ww', '亚莉尔', 'aryll, the wind waker, 1girl, blonde hair, twintails, blue dress, holding telescope, '
              'looking through telescope, happy'),
    # 缩小帽
    'ezlo': ('mc', '埃泽罗', 'ezlo, the minish cap, talking hat, bird beak, green hat, no humans, angry eyebrows, '
             'yellow eyes, floating'),
    # 黄昏公主
    'midna': ('tp', '米多娜', 'midna, twilight princess, imp, black and white skin, orange hair, helmet, one eye covered, '
              'grin, floating, mischievous'),
    'wolf_link': ('tp', '狼林克', 'wolf link, twilight princess, wolf, grey fur, blue eyes, shackle on leg, earring, '
                  'no humans, sitting, head tilt'),
    # 梦幻沙漏
    'linebeck': ('ph', '林贝克船长', 'linebeck, phantom hourglass, 1boy, sea captain, brown hair, mustache, red coat, '
                 'nervous, sweatdrop, hugging treasure chest'),
    # 大地的汽笛
    'zelda_st': ('st', '塞尔达（灵魂）', 'princess zelda, spirit tracks, 1girl, ghost, transparent body, blonde hair, '
                 'pink dress, floating, worried, pink glow'),
    # 天空之剑
    'fi': ('ss', '菲', 'fi (zelda), skyward sword, 1girl, sword spirit, blue skin, purple and blue, cape-like arms, '
           'expressionless, floating, sparkle'),
    'ghirahim': ('ss', '吉拉希姆', 'ghirahim, skyward sword, 1boy, white hair, grey skin, red cape, diamond pattern, '
                 'licking lips, finger snap, dramatic pose'),
    'zelda_ss': ('ss', '塞尔达', 'princess zelda, skyward sword, 1girl, blonde hair, pink dress, hairband, '
                 'riding loftwing, bird, sky, waving'),
    # 众神的三角力量2
    'ravio': ('albw', '拉维奥', 'ravio, a link between worlds, 1boy, purple rabbit hood, purple robe, bracelet, '
              'merchant, holding item, cheerful'),
    'hilda': ('albw', '希尔达', 'princess hilda, a link between worlds, 1girl, long dark hair, red eyes, black and purple dress, '
              'crown, serious, holding scepter'),
    # 三角力量三剑客
    'totem_links': ('tfh', '图腾林克', '3boys, link, tri force heroes, blonde hair, pointy ears, standing on shoulders, human tower, '
                    'bottom boy green tunic, middle boy red tunic, top boy blue tunic, arms up, wobbling, sweatdrop'),
    # 旷野之息
    'urbosa': ('botw', '乌尔波扎', 'urbosa, breath of the wild, 1girl, gerudo, dark skin, red hair, gold jewelry, '
               'holding scimitar and shield, snapping fingers, lightning, confident'),
    'sidon': ('botw', '希多', 'sidon, breath of the wild, 1boy, zora, red skin, shark head, white teeth, '
              'thumbs up, sparkling smile, water'),
    'zelda_botw': ('botw', '塞尔达', 'princess zelda, breath of the wild, 1girl, blonde hair, braids, blue shirt, '
                   'brown pants, holding sheikah slate, taking photo, curious'),
    # 王国之泪
    'rauru': ('totk', '劳鲁', 'rauru, tears of the kingdom, zonai, goat ears, white fur, horns, blue robe, gold ornaments, '
              'glowing right arm, gentle smile'),
    'riju': ('totk', '露珠', 'riju, tears of the kingdom, 1girl, gerudo, red hair, dark skin, gold crown, '
             'holding sword and shield, lightning, determined'),
    'tulin': ('totk', '谭林', 'tulin, tears of the kingdom, rito, child, bird boy, blue and green feathers, scarf, '
              'flying, gust of wind, excited'),
    # 智慧的再现
    'zelda_eow': ('eow', '塞尔达', 'princess zelda, echoes of wisdom, 1girl, blonde hair, hooded cloak, green cloak, '
                  'holding staff, toy-like, round eyes, determined smile'),
    'tri': ('eow', '托力', 'tri (zelda), echoes of wisdom, fairy, glowing yellow, triangle, star-shaped body, no humans, '
            'cute face, sparkle'),
}

gen.CHARS = {k: v[2] for k, v in CAST.items()}
gen.OUT = os.path.join(gen.HERE, 'out', 'cast')

if __name__ == '__main__':
    gen.main()
